import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  Languages,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
  Eye,
  Edit3,
  Phone,
  Mail,
  Users,
  FileText,
  Award,
  Activity,
  RotateCcw,
  Upload,
  Image as ImageIcon,
  LayoutGrid,
  List,
  ShieldAlert,
  Check,
  UserCheck,
  MessageCircle,
  ArrowUpRight,
  Calendar,
  Briefcase
} from 'lucide-react';
import { useData } from '../services/dataService';
import { MedicalTranslator, DiagnosticReport, Patient, Instructor } from '../types';
import { getInitialsAvatar } from '../constants';
import { DeletionAuditModal, DeletionAuditTarget } from '../components/DeletionAuditModal';

const toTelHref = (raw?: string): string | null => {
  const cleaned = (raw || '').trim().replace(/[^\d+]/g, '');
  const digitsOnly = cleaned.replace(/[^\d]/g, '');
  if (digitsOnly.length < 6) return null;
  return `tel:${cleaned}`;
};

const toWhatsappHref = (raw?: string): string | null => {
  const digits = (raw || '').replace(/[^\d]/g, '').replace(/^00/, '');
  if (digits.length < 6) return null;
  return `https://wa.me/${digits}`;
};

const getTransName = (t: MedicalTranslator) =>
  t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter';

const getPatName = (p: Patient) =>
  p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Patient';

const getTransCert = (t: MedicalTranslator) =>
  t.certificationNumber || t.certificationLevel || 'CMI-CERT';

const getReportTranslated = (r?: DiagnosticReport | null) =>
  r?.translatedSummarySo || r?.translatedSummary || '';

const getStatusStyle = (status: MedicalTranslator['status']) => {
  switch (status) {
    case 'Available':
      return {
        dot: 'bg-emerald-500',
        text: 'text-emerald-700 dark:text-emerald-400',
        badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
      };
    case 'In Live Consult':
    case 'In Consultation':
      return {
        dot: 'bg-blue-500',
        text: 'text-blue-700 dark:text-blue-400',
        badge: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20'
      };
    case 'Translating Dossier':
      return {
        dot: 'bg-purple-500',
        text: 'text-purple-700 dark:text-purple-400',
        badge: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20'
      };
    case 'On Leave':
    default:
      return {
        dot: 'bg-amber-500',
        text: 'text-amber-700 dark:text-amber-400',
        badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
      };
  }
};

export const DoctorsTranslators: React.FC = () => {
  const {
    patients,
    translators,
    instructors,
    appointments,
    diagnosticReports,
    addTranslator,
    updateTranslator,
    deletionRequests,
    canAccessTab,
    getTabPermissions,
    theme,
    addNotification
  } = useData();

  const lang = theme.language || 'en';
  const isSo = lang === 'so';
  const isAr = lang === 'ar';
  const isAm = lang === 'am';

  const tr = (en: string, so: string, ar: string, am: string) => {
    if (isSo) return so;
    if (isAr) return ar;
    if (isAm) return am;
    return en;
  };

  const hasInterpretersAccess = canAccessTab('doctors-translators', 'Medical Translators');
  const perms = getTabPermissions('doctors-translators', 'Medical Translators');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Available' | 'In Live Consult' | 'Translating Dossier' | 'On Leave'>('all');
  const [languagePairFilter, setLanguagePairFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [deleteAuditTarget, setDeleteAuditTarget] = useState<DeletionAuditTarget | null>(null);

  const pendingTranslatorDeleteIds = useMemo(() => {
    const ids = new Set<string>();
    (deletionRequests || []).forEach(req => {
      if (req.status === 'Pending' && req.entityType === 'Translator') {
        ids.add(req.entityId);
      }
    });
    return ids;
  }, [deletionRequests]);

  const openTranslatorDeletionAudit = (trItem: MedicalTranslator) => {
    setDeleteAuditTarget({
      entityType: 'Translator',
      entityId: trItem.id,
      entityName: getTransName(trItem),
      subtitle: `${trItem.translatorCode} · ${getTransCert(trItem)}${trItem.languagePairs?.length ? ` · ${trItem.languagePairs.join(', ')}` : ''}`
    });
  };

  // Modal states for Interpreter (Add / Edit / View)
  const [showTranslatorFormModal, setShowTranslatorFormModal] = useState(false);
  const [editingTranslator, setEditingTranslator] = useState<MedicalTranslator | null>(null);
  const [viewingTranslator, setViewingTranslator] = useState<MedicalTranslator | null>(null);

  // Add / Edit Interpreter Form State
  const [selectedHrEmployeeId, setSelectedHrEmployeeId] = useState<string>('');
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [transForm, setTransForm] = useState({
    fullName: '',
    avatarUrl: '',
    certificationNumber: 'CMI-SO-2025-88',
    certificationLevel: 'Certified Medical Interpreter (CMI)',
    languagePairs: 'Somali <-> Turkish, Somali <-> English',
    email: '',
    phone: '+252 61 ',
    completedTranslations: 18,
    status: 'Available' as MedicalTranslator['status']
  });

  const sortedHrEmployees = useMemo(() => {
    const isLangStaff = (emp: Instructor) => {
      const hay = `${emp.subject || ''} ${emp.faculty || ''} ${emp.program || ''}`.toLowerCase();
      return hay.includes('interpret') || hay.includes('translat') || hay.includes('language');
    };
    return [...(instructors || [])].sort((a, b) => {
      const aActive = a.status === 'Active' ? 0 : 1;
      const bActive = b.status === 'Active' ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      const aLang = isLangStaff(a) ? 0 : 1;
      const bLang = isLangStaff(b) ? 0 : 1;
      if (aLang !== bLang) return aLang - bLang;
      return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
    });
  }, [instructors]);

  const selectedHrEmployee = useMemo(
    () => sortedHrEmployees.find(emp => emp.id === selectedHrEmployeeId) || null,
    [sortedHrEmployees, selectedHrEmployeeId]
  );

  const isEmployeeAlreadyRegistered = (emp: Instructor) => {
    const empName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim().toLowerCase();
    const empEmail = (emp.email || '').trim().toLowerCase();
    return translators.some(t =>
      (editingTranslator ? t.id !== editingTranslator.id : true) &&
      (
        t.hrEmployeeId === emp.id ||
        (empEmail && (t.email || '').trim().toLowerCase() === empEmail) ||
        (empName && getTransName(t).trim().toLowerCase() === empName)
      )
    );
  };

  const handleSelectHrEmployee = (empId: string) => {
    setSelectedHrEmployeeId(empId);
    if (!empId) return;
    const emp = sortedHrEmployees.find(item => item.id === empId);
    if (!emp) return;

    const empFullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
    const subj = emp.subject || '';

    // Infer language pairs if mentioned like "(Somali/Turkish)" or "Somali/English"
    let inferredLanguagePairs = transForm.languagePairs;
    const parenMatch = subj.match(/\(([^)]+\/[^)]+)\)/);
    if (parenMatch && parenMatch[1]) {
      const parts = parenMatch[1].split('/').map(s => s.trim()).filter(Boolean);
      if (parts.length >= 2) {
        inferredLanguagePairs = `${parts[0]} <-> ${parts[1]}`;
      }
    }

    // Infer certification level if subject specifies a known title
    let inferredCertLevel = transForm.certificationLevel;
    if (/senior clinical translator/i.test(subj)) {
      inferredCertLevel = 'Senior Clinical Translator';
    } else if (/sworn/i.test(subj)) {
      inferredCertLevel = 'Sworn Medical Translator';
    } else if (/interpreter|translator/i.test(subj)) {
      inferredCertLevel = 'Certified Medical Interpreter (CMI)';
    }

    setAvatarUploadError(null);
    setTransForm(prev => ({
      ...prev,
      fullName: empFullName || prev.fullName,
      avatarUrl: emp.avatarUrl || prev.avatarUrl,
      email: emp.email || prev.email,
      phone: emp.phone || prev.phone,
      certificationNumber: emp.licenseNumber?.trim() || prev.certificationNumber,
      certificationLevel: inferredCertLevel,
      languagePairs: inferredLanguagePairs,
      status: emp.status === 'On Leave' ? 'On Leave' : 'Available'
    }));
  };

  useEffect(() => {
    if (!showTranslatorFormModal && !viewingTranslator) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showTranslatorFormModal) {
          setShowTranslatorFormModal(false);
          setEditingTranslator(null);
          setAvatarUploadError(null);
        } else if (viewingTranslator) {
          setViewingTranslator(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTranslatorFormModal, viewingTranslator]);

  const processAvatarFile = (file: File) => {
    setAvatarUploadError(null);
    if (!file.type.startsWith('image/')) {
      setAvatarUploadError(
        tr(
          'Please select a valid image file (PNG, JPG, SVG, or WEBP).',
          'Fadlan dooro fayl sawir ah (PNG, JPG, SVG, WEBP).',
          'يرجى اختيار ملف صورة صالح (PNG أو JPG أو SVG أو WEBP).',
          'እባክዎ ትክክለኛ የምስል ፋይል ይምረጡ (PNG, JPG, SVG, WEBP)።'
        )
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarUploadError(
        tr(
          'Image exceeds 5MB limit. Please choose a smaller photo.',
          'Cabirka sawirku wuxuu ka weyn yahay 5MB. Fadlan dooro mid yar.',
          'يتجاوز حجم الصورة 5 ميجابايت. يرجى اختيار صورة أصغر.',
          'የምስሉ መጠን ከ5MB ይበልጣል። እባክዎ አነስተኛ ፎቶ ይምረጡ።'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type === 'image/svg+xml' && result.length < 180000) {
        setTransForm(prev => ({ ...prev, avatarUrl: result }));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const width = Math.max(1, Math.round((img.width || maxDim) * scale));
        const height = Math.max(1, Math.round((img.height || maxDim) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setTransForm(prev => ({ ...prev, avatarUrl: result }));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        setTransForm(prev => ({ ...prev, avatarUrl: canvas.toDataURL('image/jpeg', 0.88) }));
      };
      img.onerror = () => {
        setTransForm(prev => ({ ...prev, avatarUrl: result }));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processAvatarFile(file);
    e.target.value = '';
  };

  const closeTranslatorFormModal = () => {
    setShowTranslatorFormModal(false);
    setEditingTranslator(null);
    setSelectedHrEmployeeId('');
    setAvatarUploadError(null);
  };

  const openNewTranslatorModal = () => {
    setEditingTranslator(null);
    setSelectedHrEmployeeId('');
    setAvatarUploadError(null);
    setTransForm({
      fullName: '',
      avatarUrl: '',
      certificationNumber: `CMI-SO-${new Date().getFullYear()}-${translators.length + 88}`,
      certificationLevel: 'Certified Medical Interpreter (CMI)',
      languagePairs: 'Somali <-> Turkish, Somali <-> English',
      email: '',
      phone: '+252 61 ',
      completedTranslations: 0,
      status: 'Available'
    });
    setShowTranslatorFormModal(true);
  };

  const openEditTranslatorModal = (trItem: MedicalTranslator) => {
    setEditingTranslator(trItem);
    const matchedHr = sortedHrEmployees.find(emp =>
      (trItem.hrEmployeeId && emp.id === trItem.hrEmployeeId) ||
      (trItem.email && emp.email && emp.email.trim().toLowerCase() === trItem.email.trim().toLowerCase()) ||
      (`${emp.firstName} ${emp.lastName}`.trim().toLowerCase() === getTransName(trItem).trim().toLowerCase())
    );
    setSelectedHrEmployeeId(matchedHr?.id || '');
    setAvatarUploadError(null);
    setTransForm({
      fullName: getTransName(trItem),
      avatarUrl: trItem.avatarUrl || '',
      certificationNumber: getTransCert(trItem),
      certificationLevel: trItem.certificationLevel || 'Certified Medical Interpreter (CMI)',
      languagePairs: (trItem.languagePairs || []).join(', '),
      email: trItem.email || '',
      phone: trItem.phone || '',
      completedTranslations: trItem.completedTranslations ?? trItem.completedCases ?? 18,
      status: trItem.status || 'Available'
    });
    setShowTranslatorFormModal(true);
  };

  const handleSaveTranslator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transForm.fullName.trim()) return;

    const cleanName = transForm.fullName.trim();
    const resolvedAvatar = transForm.avatarUrl.trim() || getInitialsAvatar(cleanName);

    if (editingTranslator) {
      const updatedTr: MedicalTranslator = {
        ...editingTranslator,
        fullName: cleanName,
        avatarUrl: resolvedAvatar,
        certificationNumber: transForm.certificationNumber.trim(),
        certificationLevel: transForm.certificationLevel.trim(),
        languagePairs: transForm.languagePairs.split(',').map(s => s.trim()).filter(Boolean),
        email: transForm.email.trim(),
        phone: transForm.phone.trim(),
        ratePerWord: editingTranslator.ratePerWord ?? 0,
        consultationRate: editingTranslator.consultationRate ?? editingTranslator.ratePerConsult ?? 0,
        completedTranslations: Number(transForm.completedTranslations) || 0,
        status: transForm.status,
        ...(selectedHrEmployeeId ? { hrEmployeeId: selectedHrEmployeeId } : {})
      };
      updateTranslator(updatedTr);
      if (viewingTranslator?.id === updatedTr.id) {
        setViewingTranslator(updatedTr);
      }
      closeTranslatorFormModal();
      addNotification({
        title: tr(
          'Medical Interpreter Updated',
          'Xogta Turjubaanka Waa La Cusboonaysiiyay',
          'تم تحديث ملف المترجم الطبي',
          'የህክምና ተርጓሚ መረጃ ታድሷል'
        ),
        message: `${updatedTr.fullName} (${updatedTr.certificationNumber})`,
        type: 'success'
      });
    } else {
      const nextNum = translators.length + 305;
      const newTr: MedicalTranslator = {
        id: `TRN-${Date.now()}`,
        translatorCode: `MB-TRN-${nextNum}`,
        fullName: cleanName,
        certificationNumber: transForm.certificationNumber.trim(),
        certificationLevel: transForm.certificationLevel.trim(),
        languagePairs: transForm.languagePairs.split(',').map(s => s.trim()).filter(Boolean),
        email: transForm.email.trim(),
        phone: transForm.phone.trim(),
        ratePerWord: 0,
        consultationRate: 0,
        completedTranslations: Number(transForm.completedTranslations) || 0,
        status: transForm.status,
        avatarUrl: resolvedAvatar,
        ...(selectedHrEmployeeId ? { hrEmployeeId: selectedHrEmployeeId } : {})
      };
      addTranslator(newTr);
      closeTranslatorFormModal();
      addNotification({
        title: tr(
          'Medical Interpreter Added',
          'Turjubaan Caafimaad Waa Lagu Daray',
          'تمت إضافة مترجم طبي جديد',
          'አዲስ የህክምና ተርጓሚ ተመዝግቧል'
        ),
        message: `${newTr.fullName} (${newTr.certificationNumber})`,
        type: 'success'
      });
    }
  };

  const handleQuickStatusChange = (trItem: MedicalTranslator, nextStatus: MedicalTranslator['status']) => {
    if (!perms.update || trItem.status === nextStatus) return;
    const updated: MedicalTranslator = { ...trItem, status: nextStatus };
    updateTranslator(updated);
    if (viewingTranslator?.id === trItem.id) {
      setViewingTranslator(updated);
    }
    addNotification({
      title: tr('Availability Updated', 'Xaaladda Waa La Beddelay', 'تم تحديث الحالة', 'ሁኔታ ታድሷል'),
      message: `${getTransName(trItem)} → ${nextStatus}`,
      type: 'info'
    });
  };

  // Helper to get translator's linked patients, appointments, and reports
  const getTranslatorRecords = (trItem: MedicalTranslator) => {
    const trName = getTransName(trItem);
    const trPatients = (patients || []).filter(p => p.assignedTranslatorId === trItem.id);
    const trAppointments = (appointments || []).filter(
      a => a.translatorId === trItem.id || a.translatorName === trName
    );
    const trReports = (diagnosticReports || []).filter(
      r => r.translatorId === trItem.id || r.translatorName === trName
    );
    const resolvedCases =
      trPatients.filter(p => p.caseStatus === 'Completed').length +
      trReports.filter(r => r.status === 'Translated & Verified' || r.status === 'Completed').length;
    return { trPatients, trAppointments, trReports, resolvedCases };
  };

  const availableLanguagePairs = useMemo(() => {
    const set = new Set<string>();
    translators.forEach(t => (t.languagePairs || []).forEach(lp => set.add(lp)));
    return Array.from(set).sort();
  }, [translators]);

  const kpiStats = useMemo(() => {
    const total = translators.length;
    const available = translators.filter(t => t.status === 'Available').length;
    const activeBusy = translators.filter(
      t => t.status === 'In Live Consult' || t.status === 'Translating Dossier' || t.status === 'In Consultation'
    ).length;
    const totalCompleted = translators.reduce(
      (sum, t) => sum + (t.completedTranslations ?? t.completedCases ?? 0),
      0
    );
    return { total, available, activeBusy, totalCompleted };
  }, [translators]);

  const filteredTranslators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return translators.filter(t => {
      if (statusFilter !== 'all') {
        if (statusFilter === 'In Live Consult') {
          if (t.status !== 'In Live Consult' && t.status !== 'In Consultation') return false;
        } else if (t.status !== statusFilter) {
          return false;
        }
      }
      if (languagePairFilter !== 'all') {
        if (!(t.languagePairs || []).includes(languagePairFilter)) return false;
      }
      if (!q) return true;
      const domains = (t.medicalDomains || []).join(' ').toLowerCase();
      return (
        getTransName(t).toLowerCase().includes(q) ||
        (t.translatorCode || '').toLowerCase().includes(q) ||
        (t.languagePairs || []).join(' ').toLowerCase().includes(q) ||
        getTransCert(t).toLowerCase().includes(q) ||
        domains.includes(q) ||
        (t.email || '').toLowerCase().includes(q)
      );
    });
  }, [translators, searchQuery, statusFilter, languagePairFilter]);

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'all' || languagePairFilter !== 'all';

  const resetAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setLanguagePairFilter('all');
  };

  const formatStatusLabel = (status: MedicalTranslator['status'] | 'all') => {
    switch (status) {
      case 'all':
        return tr('All', 'Dhammaan', 'الكل', 'ሁሉም');
      case 'Available':
        return tr('Available', 'Diyaar Ah', 'متاح', 'ዝግጁ');
      case 'In Live Consult':
      case 'In Consultation':
        return tr('In Live Consult', 'Wada-tashi Toos Ah', 'في استشارة مباشرة', 'በቀጥታ ምክክር');
      case 'Translating Dossier':
        return tr('Translating Dossier', 'Turjumaya Fayl', 'ترجمة ملف طبي', 'ሰነድ በመተርጎም ላይ');
      case 'On Leave':
        return tr('On Leave', 'Fasax Ku Jira', 'في إجازة', 'በእረፍት ላይ');
      default:
        return status;
    }
  };

  if (!hasInterpretersAccess) {
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
          <ShieldAlert size={24} />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {tr('Interpreter Registry Access Restricted', 'Ogolaanshaha Turjubaannada Waa Xaddidan Yahay', 'الوصول إلى سجل المترجمين مقيد', 'የተርጓሚዎች መዝገብ መዳረሻ የተገደበ ነው')}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {tr(
            'Your current role does not have permission to view the Medical Interpreters directory.',
            'Doorkaaga hadda ma laha ogolaansho uu ku eego diiwaanka turjubaannada caafimaadka.',
            'لا يمتلك دورك الحالي صلاحية عرض سجل المترجمين الطبيين.',
            'የአሁኑ ሚናዎ የህክምና ተርጓሚዎችን መዝገብ የማየት ፈቃድ የለውም።'
          )}
        </p>
      </div>
    );
  }

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-5 sm:space-y-6">
      {/* Executive Header Banner */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
            <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-purple-600/10 text-purple-600 dark:text-purple-400 shrink-0 border border-purple-500/15 mt-0.5 sm:mt-0">
              <Languages size={24} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-1">
                <ShieldCheck size={13} className="shrink-0" />
                <span className="truncate">
                  {tr(
                    'Certified Medical Language Operations · CMI Network',
                    'Adeegga Luuqadaha Caafimaadka · Diiwaanka CMI',
                    'عمليات الترجمة الطبية المعتمدة · شبكة CMI',
                    'የተረጋገጡ የህክምና ቋንቋ አገልግሎቶች · CMI መዝገብ'
                  )}
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug">
                {tr(
                  'Medical Interpreters',
                  'Turjubaannada Caafimaadka',
                  'المترجمون الطبيون',
                  'የህክምና ተርጓሚዎች'
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-1 max-w-3xl">
                {tr(
                  'Certified bilingual medical interpreters supporting live specialist consultations, patient triage intake, and verified diagnostic dossier interpretation.',
                  'Turjubaanno caafimaad oo shahaado leh oo taageera wada-tashiyada dhakhaatiirta tooska ah, qaabilaadda bukaanka, iyo turjumidda warbixinada caafimaad ee labada luuqadood.',
                  'مترجمون طبيون معتمدون لدعم الاستشارات السريرية المباشرة، وفرز المرضى، وتفسير التقارير الطبية والتشخيصية بدقة.',
                  'ለቀጥታ የህክምና ምክክር፣ ለታካሚ ልየታ እና ለምርመራ ሰነዶች ትርጉም ድጋፍ የሚሰጡ የተረጋገጡ የህክምና ተርጓሚዎች።'
                )}
              </p>
            </div>
          </div>

          <HeaderBannerImage
            badgeText={tr('CMI Interpreters', 'Turjubaannada CMI', 'المترجمون الطبيون', 'CMI ተርጓሚዎች')}
          />
        </div>
      </div>

      {/* Single-Elevation 4-Metric KPI Summary Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr('Registered Interpreters', 'Wadarta Turjubaannada', 'إجمالي المترجمين', 'ጠቅላላ ተርጓሚዎች')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {kpiStats.total}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {availableLanguagePairs.length} {tr('pairs', 'lammaane', 'أزواج', 'ጥንዶች')}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr('Available Now', 'Diyaar Hadda', 'متاحون الآن', 'አሁን ዝግጁ')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                {kpiStats.available}
              </span>
              <span className="text-[11px] font-medium text-emerald-600/80 dark:text-emerald-400/80">
                {tr('Ready for consult', 'Diyaar u ah ballan', 'جاهز للاستشارة', 'ለምክክር ዝግጁ')}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr('Active Sessions', 'Hawl Ku Jira', 'في جلسات نشطة', 'በስራ ላይ ያሉ')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums">
                {kpiStats.activeBusy}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {tr('Consults & dossiers', 'Ballamo & faylal', 'استشارات وملفات', 'ምክክር እና ሰነዶች')}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {tr('Completed Cases', 'Kiisaska La Turjumay', 'الحالات المكتملة', 'የተጠናቀቁ ጉዳዮች')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-purple-600 dark:text-purple-400 tabular-nums">
                {kpiStats.totalCompleted}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {tr('Verified cumulative', 'Isugeyn rasmi ah', 'إجمالي معتمد', 'ጠቅላላ የተረጋገጠ')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Search, Filter & Action Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-200 dark:divide-slate-800">
        {/* Top Row: Search, Language Filter, View Switcher & Add CTA */}
        <div className="p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search size={16} className={`absolute ${isAr ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={tr(
                  'Search interpreter by name, CMI license, domain, or language pair...',
                  'Raadi turjubaan: magaca, lambarka CMI, qaybta, ama lammaanaha luuqadaha...',
                  'ابحث باسم المترجم أو الرخصة أو التخصص أو زوج اللغات...',
                  'በስም፣ በCMI ፈቃድ፣ በዘርፍ ወይም በቋንቋ ጥንድ ይፈልጉ...'
                )}
                className={`w-full min-h-[42px] ${isAr ? 'pr-10 pl-9' : 'pl-10 pr-9'} py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={tr('Clear search', 'Nadiifi raadinta', 'مسح البحث', 'ፍለጋ አጽዳ')}
                  className={`absolute ${isAr ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer`}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={languagePairFilter}
              onChange={e => setLanguagePairFilter(e.target.value)}
              aria-label={tr('Filter by language pair', 'Ku shaandhee luuqadda', 'تصفية حسب اللغات', 'በቋንቋ አጣራ')}
              className="min-h-[42px] sm:w-56 px-3.5 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">{tr('All Language Pairs', 'Dhammaan Luuqadaha', 'جميع أزواج اللغات', 'ሁሉም የቋንቋ ጥንዶች')}</option>
              {availableLanguagePairs.map(pair => (
                <option key={pair} value={pair}>{pair}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
            {/* Grid / Table Toggle */}
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title={tr('Card View', 'Muuqaalka Kaarka', 'عرض البطاقات', 'የካርድ እይታ')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid size={14} />
                <span className="hidden sm:inline">{tr('Cards', 'Kaarar', 'بطاقات', 'ካርዶች')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title={tr('Table View', 'Muuqaalka Shaxda', 'عرض الجدول', 'የሰንጠረዥ እይታ')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List size={14} />
                <span className="hidden sm:inline">{tr('Table', 'Shax', 'جدول', 'ሰንጠረዥ')}</span>
              </button>
            </div>

            {perms.write && (
              <button
                type="button"
                onClick={openNewTranslatorModal}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus size={15} />
                <span>{tr('Add Medical Interpreter', 'Ku Dar Turjubaan Caafimaad', 'إضافة مترجم طبي', 'የህክምና ተርጓሚ ጨምር')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Status Filter Chips & Filtered Count */}
        <div className="px-4 py-3 bg-slate-50/60 dark:bg-slate-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {(['all', 'Available', 'In Live Consult', 'Translating Dossier', 'On Leave'] as const).map(status => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-purple-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-purple-400'
                  }`}
                >
                  {formatStatusLabel(status)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            <span>
              {tr(
                `Showing ${filteredTranslators.length} of ${translators.length} interpreters`,
                `Waxaa muuqda ${filteredTranslators.length} / ${translators.length} turjubaan`,
                `عرض ${filteredTranslators.length} من أصل ${translators.length} مترجم`,
                `${filteredTranslators.length} / ${translators.length} ተርጓሚዎች`
              )}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 font-semibold hover:underline cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>{tr('Reset', 'Dib u deji', 'إعادة ضبط', 'አጽዳ')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredTranslators.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Languages size={24} />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {tr('No Medical Interpreters Found', 'Turjubaan Caafimaad Lama Helin', 'لم يتم العثور على مترجمين', 'ምንም የህክምና ተርጓሚ አልተገኘም')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {hasActiveFilters
              ? tr(
                  'No interpreters match your active search or language filters. Reset filters or add a new certified interpreter.',
                  'Majiro turjubaan u dhigma raadintaada ama shaandhaynta. Dib u deji ama ku dar turjubaan cusub.',
                  'لا يوجد مترجمون مطابقون لمعايير البحث الحالية. أعد الضبط أو أضف مترجماً جديداً.',
                  'ከፍለጋዎ ጋር የሚዛመድ ተርጓሚ የለም። ማጣሪያውን ያጽዱ ወይም አዲስ ተርጓሚ ያስመዝግቡ።'
                )
              : tr(
                  'Your interpreter registry is currently empty. Register your first certified medical interpreter.',
                  'Diiwaanka turjubaannadu hadda waa madhan yahay. Diiwaangeli turjubaankii ugu horreeyay.',
                  'سجل المترجمين فارغ حالياً. قم بتسجيل أول مترجم طبي معتمد.',
                  'የተርጓሚዎች መዝገብ ባዶ ነው። የመጀመሪያውን የህክምና ተርጓሚ ይመዝግቡ።'
                )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>{tr('Reset Filters', 'Dib u Deji', 'إعادة ضبط', 'ማጣሪያ አጽዳ')}</span>
              </button>
            )}
            {perms.write && (
              <button
                type="button"
                onClick={openNewTranslatorModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus size={14} />
                <span>{tr('Add Medical Interpreter', 'Ku Dar Turjubaan', 'إضافة مترجم', 'ተርጓሚ ጨምር')}</span>
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARD VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTranslators.map(trItem => {
            const trName = getTransName(trItem);
            const trCert = getTransCert(trItem);
            const statusStyle = getStatusStyle(trItem.status);
            const { trPatients, trAppointments, trReports, resolvedCases } = getTranslatorRecords(trItem);
            const isPendingDelete = pendingTranslatorDeleteIds.has(trItem.id);

            return (
              <div
                key={trItem.id}
                onClick={() => setViewingTranslator(trItem)}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:border-purple-500/50 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4 group"
              >
                <div>
                  {/* Card Top Identity & Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={trItem.avatarUrl || getInitialsAvatar(trName)}
                        alt={trName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-bold text-purple-600 dark:text-purple-400 truncate tabular-nums">
                          {trItem.translatorCode} · {trCert}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate">
                          {trName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {trItem.certificationLevel || 'Certified Medical Interpreter (CMI)'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold shrink-0 whitespace-nowrap ${statusStyle.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                        <span>{formatStatusLabel(trItem.status)}</span>
                      </span>
                      {isPendingDelete && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 whitespace-nowrap">
                          {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Language Pairs */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(trItem.languagePairs || []).map((lp, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/15 text-xs font-semibold whitespace-nowrap"
                      >
                        {lp}
                      </span>
                    ))}
                  </div>

                  {/* Direct Contact */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Phone size={12} className="text-blue-500 shrink-0" />
                      <span dir="ltr" className="tabular-nums font-medium text-slate-700 dark:text-slate-300">{trItem.phone || '—'}</span>
                    </span>
                    {trItem.email && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <Mail size={12} className="text-slate-400 shrink-0" />
                        <span className="truncate">{trItem.email}</span>
                      </span>
                    )}
                  </div>

                  {/* Hairline-Divided 3-Metric Row */}
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800 text-center">
                    <div className="px-2">
                      <div className="font-bold text-slate-900 dark:text-white text-sm tabular-nums">{trPatients.length}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{tr('Patients', 'Bukaanno', 'المرضى', 'ታካሚዎች')}</div>
                    </div>
                    <div className="px-2">
                      <div className="font-bold text-purple-600 dark:text-purple-400 text-sm tabular-nums">
                        {resolvedCases || (trItem.completedTranslations ?? trItem.completedCases ?? 18)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{tr('Completed', 'Dhammaaday', 'مكتملة', 'የተጠናቀቁ')}</div>
                    </div>
                    <div className="px-2">
                      <div className="font-bold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                        {trAppointments.length + trReports.length}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{tr('Sessions', 'Ballamo', 'جلسات', 'ክፍለ ጊዜያት')}</div>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div
                  className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                  onClick={e => e.stopPropagation()}
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    <ShieldCheck size={13} className="text-purple-500 shrink-0" />
                    <span className="truncate">{trCert}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingTranslator(trItem)}
                      title={tr('View Interpreter Profile & Assignments', 'Eeg Xogta Turjubaanka', 'عرض ملف المترجم', 'የተርጓሚ መገለጫ ይመልከቱ')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600/10 text-purple-600 hover:bg-purple-600 hover:text-white dark:bg-purple-500/15 dark:text-purple-400 dark:hover:bg-purple-600 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Eye size={14} />
                      <span>{tr('View', 'Eeg', 'عرض', 'እይ')}</span>
                    </button>
                    {perms.update && (
                      <button
                        type="button"
                        onClick={() => openEditTranslatorModal(trItem)}
                        title={tr('Edit Medical Interpreter', 'Wax ka beddel', 'تعديل', 'አርትዕ')}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>
                    )}
                    {perms.write && (
                      <button
                        type="button"
                        onClick={() => openTranslatorDeletionAudit(trItem)}
                        title={
                          isPendingDelete
                            ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                            : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                        }
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          isPendingDelete
                            ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                            : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* HIGH-DENSITY TABLE VIEW */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">{tr('Interpreter', 'Turjubaanka', 'المترجم', 'ተርጓሚ')}</th>
                  <th className="py-3.5 px-4">{tr('CMI License & Level', 'Shahaadada CMI', 'الشهادة والرخصة', 'ፈቃድ እና ደረጃ')}</th>
                  <th className="py-3.5 px-4">{tr('Language Pairs', 'Lammaanaha Luuqadaha', 'أزواج اللغات', 'የቋንቋ ጥንዶች')}</th>
                  <th className="py-3.5 px-4">{tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}</th>
                  <th className="py-3.5 px-4 text-right">{tr('Cases', 'Kiisaska', 'الحالات', 'ጉዳዮች')}</th>
                  <th className="py-3.5 px-4 text-right">{tr('Actions', 'Ficilada', 'الإجراءات', 'እርምጃዎች')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredTranslators.map(trItem => {
                  const trName = getTransName(trItem);
                  const trCert = getTransCert(trItem);
                  const statusStyle = getStatusStyle(trItem.status);
                  const { trPatients, resolvedCases } = getTranslatorRecords(trItem);
                  const isPendingDelete = pendingTranslatorDeleteIds.has(trItem.id);

                  return (
                    <tr
                      key={trItem.id}
                      onClick={() => setViewingTranslator(trItem)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <img
                            src={trItem.avatarUrl || getInitialsAvatar(trName)}
                            alt={trName}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">{trName}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                              {trItem.phone || trItem.email || trItem.translatorCode}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                          {trItem.translatorCode}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                          {trCert}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[240px]">
                          {(trItem.languagePairs || []).map((lp, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 text-[11px] font-semibold whitespace-nowrap"
                            >
                              {lp}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${statusStyle.text}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                            <span>{formatStatusLabel(trItem.status)}</span>
                          </span>
                          {isPendingDelete && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                              {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {resolvedCases || (trItem.completedTranslations ?? trItem.completedCases ?? 18)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {trPatients.length} {tr('active', 'hadda', 'نشط', 'ንቁ')}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingTranslator(trItem)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-600/10 text-purple-600 dark:text-purple-400 hover:bg-purple-600 hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye size={13} />
                            <span>{tr('View', 'Eeg', 'عرض', 'እይ')}</span>
                          </button>
                          {perms.update && (
                            <button
                              type="button"
                              onClick={() => openEditTranslatorModal(trItem)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer"
                              title={tr('Edit', 'Wax ka beddel', 'تعديل', 'አርትዕ')}
                            >
                              <Edit3 size={14} />
                            </button>
                          )}
                          {perms.write && (
                            <button
                              type="button"
                              onClick={() => openTranslatorDeletionAudit(trItem)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isPendingDelete
                                  ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                  : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800'
                              }`}
                              title={
                                isPendingDelete
                                  ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                  : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: COMPREHENSIVE MEDICAL INTERPRETER DOSSIER VIEW (Portaled above Header & Sidebar) */}
      {viewingTranslator && typeof document !== 'undefined' && createPortal((() => {
        const trName = getTransName(viewingTranslator);
        const trCert = getTransCert(viewingTranslator);
        const { trPatients, trAppointments, trReports, resolvedCases } = getTranslatorRecords(viewingTranslator);
        const statusStyle = getStatusStyle(viewingTranslator.status);
        const completedCount = resolvedCases || (viewingTranslator.completedTranslations ?? viewingTranslator.completedCases ?? 18);
        const telHref = toTelHref(viewingTranslator.phone);
        const waHref = toWhatsappHref(viewingTranslator.phone);
        const linkedHrStaff = sortedHrEmployees.find(emp =>
          (viewingTranslator.hrEmployeeId && emp.id === viewingTranslator.hrEmployeeId) ||
          (viewingTranslator.email && emp.email && emp.email.trim().toLowerCase() === viewingTranslator.email.trim().toLowerCase()) ||
          (`${emp.firstName} ${emp.lastName}`.trim().toLowerCase() === trName.trim().toLowerCase())
        );

        return (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={trName}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6 overflow-hidden animate-in fade-in duration-150"
            onClick={() => setViewingTranslator(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Interpreter Header */}
              <div className="shrink-0 bg-slate-900 dark:bg-slate-950 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                    <div className="relative shrink-0">
                      <img
                        src={viewingTranslator.avatarUrl || getInitialsAvatar(trName)}
                        alt={trName}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-purple-400/40 bg-slate-800 shadow-lg"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${statusStyle.dot}`}
                        title={formatStatusLabel(viewingTranslator.status)}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="font-mono font-bold text-purple-300 tabular-nums">
                          {viewingTranslator.translatorCode}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-blue-300">{trCert}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="inline-flex items-center gap-1.5 text-emerald-300">
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                          <span>{formatStatusLabel(viewingTranslator.status)}</span>
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-2xl font-black text-white mt-0.5 truncate tracking-tight">
                        {trName}
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 truncate">
                        <span>{viewingTranslator.certificationLevel || 'Certified Medical Interpreter (CMI)'}</span>
                        {linkedHrStaff && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="inline-flex items-center gap-1 text-purple-300">
                              <UserCheck size={12} />
                              <span>{tr('HR Staff Linked', 'Shaqaale HR', 'مرتبط بـ HR', 'HR ሰራተኛ')}</span>
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setViewingTranslator(null)}
                    aria-label={tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                    title={tr('Close (Esc)', 'Xir (Esc)', 'إغلاق (Esc)', 'ዝጋ (Esc)')}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Availability Quick Switcher */}
                {perms.update && (
                  <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-400 mr-1">
                      {tr('Availability:', 'Xaaladda:', 'الحالة:', 'ሁኔታ:')}
                    </span>
                    {(['Available', 'In Live Consult', 'Translating Dossier', 'On Leave'] as const).map(st => {
                      const isCurrent = viewingTranslator.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleQuickStatusChange(viewingTranslator, st)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            isCurrent
                              ? 'bg-purple-600 text-white shadow-xs'
                              : 'bg-white/10 text-slate-300 hover:bg-white/20'
                          }`}
                        >
                          {formatStatusLabel(st)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Scrollable Executive Dossier Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                {/* Single-Elevation 4-Metric KPI Strip */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                    <div className="p-3.5 sm:p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        {tr('Assigned Patients', 'Bukaannada', 'المرضى المعيّنون', 'የተመደቡ ታካሚዎች')}
                      </div>
                      <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                        {trPatients.length}
                      </div>
                    </div>
                    <div className="p-3.5 sm:p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        {tr('Completed Cases', 'Kiis Turjumay', 'الحالات المكتملة', 'የተጠናቀቁ ጉዳዮች')}
                      </div>
                      <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 tabular-nums">
                        {completedCount}
                      </div>
                    </div>
                    <div className="p-3.5 sm:p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        {tr('Live Consults', 'Ballamaha', 'الاستشارات المباشرة', 'ቀጥታ ምክክሮች')}
                      </div>
                      <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
                        {trAppointments.length}
                      </div>
                    </div>
                    <div className="p-3.5 sm:p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        {tr('Diagnostic Reports', 'Warbixinada', 'التقارير الطبية', 'የምርመራ ሪፖርቶች')}
                      </div>
                      <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                        {trReports.length}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 1: Credentials, Languages & Direct Communication */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Credentials & Language Pairs Card */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                        <Award size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr('Credentials & Language Pairs', 'Shahaadada & Luuqadaha', 'الشهادة وأزواج اللغات', 'ማረጋገጫ እና የቋንቋ ጥንዶች')}
                      </h4>
                    </div>

                    <dl className="space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-slate-500 dark:text-slate-400 shrink-0">
                          {tr('CMI License', 'Lambarka CMI', 'رقم الرخصة', 'የCMI ፈቃድ')}
                        </dt>
                        <dd className="font-mono font-bold text-slate-900 dark:text-white text-right">
                          {trCert}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-slate-500 dark:text-slate-400 shrink-0">
                          {tr('Certification', 'Heerka', 'التصنيف', 'ደረጃ')}
                        </dt>
                        <dd className="font-semibold text-purple-600 dark:text-purple-400 text-right">
                          {viewingTranslator.certificationLevel || 'Certified Medical Interpreter (CMI)'}
                        </dd>
                      </div>
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                        <dt className="text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                          <Languages size={13} className="text-purple-500 shrink-0" />
                          <span>{tr('Certified Language Pairs', 'Lammaanaha Luuqadaha', 'أزواج اللغات المعتمدة', 'የተረጋገጡ የቋንቋ ጥንዶች')}</span>
                        </dt>
                        <dd className="flex flex-wrap gap-1.5">
                          {(viewingTranslator.languagePairs || []).length > 0 ? (
                            (viewingTranslator.languagePairs || []).map((lp, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 text-xs font-semibold"
                              >
                                {lp}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {/* Direct Communication Card */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Phone size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr('Direct Contact & Dispatch', 'Xiriirka Tooska ah', 'التواصل المباشر', 'ቀጥታ መገኛ አድራሻ')}
                      </h4>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {tr('Phone / Call', 'Telefoonka (Wac)', 'الهاتف', 'ስልክ')}
                          </div>
                          {telHref ? (
                            <a
                              href={telHref}
                              dir="ltr"
                              className="mt-0.5 inline-flex items-center gap-1.5 font-mono font-bold text-sm text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              <Phone size={13} className="shrink-0" />
                              <span>{viewingTranslator.phone}</span>
                            </a>
                          ) : (
                            <div dir="ltr" className="mt-0.5 font-mono font-bold text-sm text-slate-900 dark:text-white">
                              {viewingTranslator.phone || '—'}
                            </div>
                          )}
                        </div>
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/20 text-xs font-semibold transition-colors shrink-0"
                          >
                            <MessageCircle size={13} />
                            <span>WhatsApp</span>
                            <ArrowUpRight size={12} />
                          </a>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {tr('Official Email', 'Email-ka Rasmiga ah', 'البريد الرسمي', 'ኦፊሴላዊ ኢሜይል')}
                        </div>
                        {viewingTranslator.email ? (
                          <a
                            href={`mailto:${viewingTranslator.email}`}
                            className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100 hover:text-purple-600 dark:hover:text-purple-400 hover:underline truncate max-w-full"
                          >
                            <Mail size={13} className="text-slate-400 shrink-0" />
                            <span className="truncate">{viewingTranslator.email}</span>
                          </a>
                        ) : (
                          <div className="mt-0.5 text-slate-400">—</div>
                        )}
                      </div>

                      {linkedHrStaff && (
                        <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-800/50 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1">
                              <Briefcase size={11} />
                              <span>{tr('HR Employment Profile', 'Xogta Shaqaalaha HR', 'ملف الموارد البشرية', 'የHR ሰራተኛ መረጃ')}</span>
                            </div>
                            <div className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                              {linkedHrStaff.subject || linkedHrStaff.program}
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                            {linkedHrStaff.status}
                          </span>
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Section 2: Assigned Patients */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Users size={15} className="text-purple-600 dark:text-purple-400 shrink-0" />
                      <span>
                        {tr(
                          'Assigned Patients & Active Referrals',
                          'Bukaannada & Kiisaska Ku Xiran',
                          'المرضى والحالات المسندة',
                          'የተመደቡ ታካሚዎች እና ጉዳዮች'
                        )}
                      </span>
                    </h4>
                    <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {trPatients.length}
                    </span>
                  </div>

                  {trPatients.length === 0 ? (
                    <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400">
                      {tr(
                        'No patients currently assigned to this medical interpreter.',
                        'Weli bukaan toos ah looma qoondeyn turjubaankan.',
                        'لا يوجد مرضى معيّنون لهذا المترجم حالياً.',
                        'ለዚህ የህክምና ተርጓሚ የተመደበ ታካሚ የለም።'
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {trPatients.map(pat => (
                        <div
                          key={pat.id}
                          className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <img
                              src={pat.avatarUrl || getInitialsAvatar(getPatName(pat))}
                              alt={getPatName(pat)}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                                {getPatName(pat)}
                              </div>
                              <div className="font-mono text-[11px] text-purple-600 dark:text-purple-400 truncate">
                                {pat.patientCode} · {pat.requiredLanguagePair || pat.languagePairRequired || 'Somali <-> Turkish'}
                              </div>
                              <div className="text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1 text-[11px]">
                                {pat.chiefComplaint || pat.primaryCondition}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                              pat.caseStatus === 'Completed'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-purple-500/15 text-purple-600 dark:text-purple-400'
                            }`}
                          >
                            {pat.caseStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Section 3: Consultations & Translated Diagnostic Reports */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <FileText size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>
                        {tr(
                          'Live Consultations & Translated Reports',
                          'Ballamaha Tooska ah & Warbixinada Shaybaarka',
                          'الاستشارات المباشرة والتقارير الطبية المترجمة',
                          'ቀጥታ ምክክሮች እና የተተረጎሙ ሪፖርቶች'
                        )}
                      </span>
                    </h4>
                    <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {trAppointments.length + trReports.length}
                    </span>
                  </div>

                  {trAppointments.length === 0 && trReports.length === 0 ? (
                    <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400">
                      {tr(
                        'No live consultations or translated diagnostic dossiers logged yet.',
                        'Majiraan ballamo ama warbixino shaybaar oo ku diiwaangashan turjubaankan.',
                        'لا توجد استشارات أو تقارير طبية مسجلة لهذا المترجم حتى الآن.',
                        'እስካሁን ምንም የተመዘገቡ ምክክሮች ወይም ሪፖርቶች የሉም።'
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      {trAppointments.map(apt => (
                        <div
                          key={apt.id}
                          className="p-3.5 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-[11px]">{apt.appointmentCode}</span>
                              <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{apt.patientName}</span>
                              <span className="text-slate-500 text-[11px]">with {apt.doctorName}</span>
                            </div>
                            <div className="text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1.5 text-[11px]">
                              <Calendar size={11} className="text-slate-400 shrink-0" />
                              <span>{apt.date} ({apt.time}) · {apt.type} · {apt.roomOrLink}</span>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 shrink-0 self-start sm:self-center">
                            {apt.status}
                          </span>
                        </div>
                      ))}

                      {trReports.map(rep => (
                        <div
                          key={rep.id}
                          className="p-3.5 rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-purple-600 dark:text-purple-400 text-[11px]">{rep.reportCode}</span>
                              <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{rep.patientName}</span>
                              <span className="text-slate-500 text-[11px]">— {rep.testTitle}</span>
                            </div>
                            <div className="text-slate-600 dark:text-slate-300 mt-1 text-[11px] line-clamp-2">
                              <strong>{tr('Summary:', 'Nuxurka:', 'الملخص:', 'ማጠቃለያ:')}</strong>{' '}
                              {getReportTranslated(rep) || rep.conclusionDiagnosis}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0 self-start sm:self-center">
                            {rep.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Sticky Modal Footer */}
              <div className="shrink-0 px-5 py-3.5 sm:px-7 sm:py-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                  {viewingTranslator.translatorCode} · {trCert}
                </div>
                <div className="flex items-center justify-end gap-2">
                  {perms.write && (
                    <button
                      type="button"
                      onClick={() => openTranslatorDeletionAudit(viewingTranslator)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800/60 transition-colors cursor-pointer flex-1 sm:flex-none"
                    >
                      <Trash2 size={14} />
                      <span>{tr('Request Delete', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}</span>
                    </button>
                  )}
                  {perms.update && (
                    <button
                      type="button"
                      onClick={() => {
                        const t = viewingTranslator;
                        setViewingTranslator(null);
                        openEditTranslatorModal(t);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/20 transition-colors cursor-pointer flex-1 sm:flex-none"
                    >
                      <Edit3 size={14} />
                      <span>{tr('Edit Profile', 'Wax ka beddel', 'تعديل الملف', 'መገለጫ አርትዕ')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingTranslator(null)}
                    className="min-h-[40px] px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer flex-1 sm:flex-none"
                  >
                    {tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* MODAL: ADD OR EDIT INTERPRETER (Portaled above Header & Sidebar) */}
      {showTranslatorFormModal && typeof document !== 'undefined' && createPortal((() => {
        const previewAvatar = transForm.avatarUrl.trim() || getInitialsAvatar(transForm.fullName.trim() || 'Interpreter');
        const interpreterCodeLabel = editingTranslator?.translatorCode || `MB-TRN-${translators.length + 305}`;

        return (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={editingTranslator ? `Edit ${getTransName(editingTranslator)}` : 'Register Certified Medical Interpreter'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-hidden animate-in fade-in duration-150"
            onClick={closeTranslatorFormModal}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[92vh] shadow-2xl flex flex-col overflow-hidden relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Modal Header */}
              <div className="shrink-0 bg-slate-900 dark:bg-slate-950 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 relative overflow-hidden">
                <div className="relative flex items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-10 sm:pr-0">
                    <img
                      src={previewAvatar}
                      alt={transForm.fullName || 'Interpreter'}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-white/20 bg-slate-800 shrink-0 shadow-sm"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="font-mono font-bold text-purple-300 tabular-nums">
                          {interpreterCodeLabel}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-300">
                          {editingTranslator
                            ? tr('Update Interpreter Profile', 'Cusboonaysii Xogta Turjubaanka', 'تحديث ملف المترجم', 'የተርጓሚ መረጃ አድስ')
                            : tr('Interpreter Registry', 'Diiwaangelinta Turjubaanka Cusub', 'سجل المترجمين الطبيين', 'የተርጓሚ መመዝገቢያ')}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-xl font-bold text-white mt-0.5 truncate">
                        {editingTranslator
                          ? tr(`Edit: ${getTransName(editingTranslator)}`, `Wax ka beddel: ${getTransName(editingTranslator)}`, `تعديل: ${getTransName(editingTranslator)}`, `አርትዕ: ${getTransName(editingTranslator)}`)
                          : tr('Register Certified Medical Interpreter', 'Ku Dar Turjubaan Caafimaad Cusub', 'تسجيل مترجم طبي معتمد', 'አዲስ የህክምና ተርጓሚ ይመዝግቡ')}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeTranslatorFormModal}
                    aria-label={tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                    title={tr('Close (Esc)', 'Xir (Esc)', 'إغلاق (Esc)', 'ዝጋ (Esc)')}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleSaveTranslator} className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                  {/* HR Employee Quick-Select Dropdown */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-purple-200/80 dark:border-purple-800/60 p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                          <UserCheck size={15} />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {tr(
                              'Select Employee from HR Registry',
                              'Ka Soo Dooro Shaqaalaha HR-ka',
                              'اختر موظفاً من سجل الموارد البشرية',
                              'ከHR ሰራተኞች መዝገብ ይምረጡ'
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tr(
                              'Choose a registered HR staff member to auto-fill name, phone, email, and credentials.',
                              'Si fudud uga soo dooro shaqaalaha ku diiwaangashan HR-ka si xogtooda loogu buuxiyo foomka.',
                              'اختر موظفاً مسجلاً لتعبئة الاسم والهاتف والبريد تلقائياً.',
                              'ስም፣ ስልክ እና ኢሜይል በራስ-ሰር ለመሙላት የHR ሰራተኛ ይምረጡ።'
                            )}
                          </p>
                        </div>
                      </div>
                      {selectedHrEmployeeId && (
                        <button
                          type="button"
                          onClick={() => setSelectedHrEmployeeId('')}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white underline cursor-pointer"
                        >
                          {tr('Clear selection', 'Ka saar doorashada', 'مسح الاختيار', 'ምርጫን አጽዳ')}
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <select
                        value={selectedHrEmployeeId}
                        onChange={e => handleSelectHrEmployee(e.target.value)}
                        aria-label={tr('Select Employee from HR Registry', 'Ka Soo Dooro Shaqaalaha HR-ka', 'اختر موظفاً من سجل الموارد البشرية', 'ከHR ሰራተኞች ይምረጡ')}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-purple-200 dark:border-purple-800/70 bg-purple-50/40 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                      >
                        <option value="">
                          {sortedHrEmployees.length > 0
                            ? tr(
                                '-- Select an HR employee (or enter manually below) --',
                                '-- Ka dooro shaqaalaha HR-ka (ama gacanta ku qor hoos) --',
                                '-- اختر موظفاً من HR (أو أدخل البيانات يدوياً أدناه) --',
                                '-- ከHR ሰራተኛ ይምረጡ (ወይም ከታች በእጅ ያስገቡ) --'
                              )
                            : tr(
                                'No employees registered on HR page yet',
                                'Weli shaqaale lagama diiwaangelin bogga HR-ka',
                                'لا يوجد موظفون مسجلون في الموارد البشرية بعد',
                                'በHR ገጽ ላይ የተመዘገበ ሰራተኛ የለም'
                              )}
                        </option>
                        {sortedHrEmployees.map(emp => {
                          const empFullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email;
                          const roleLabel = emp.subject || emp.program || emp.faculty || 'Staff';
                          const alreadyReg = isEmployeeAlreadyRegistered(emp);
                          const statusTag = emp.status === 'On Leave'
                            ? tr('On Leave', 'Fasax', 'إجازة', 'በፈቃድ')
                            : emp.status === 'Terminated'
                              ? tr('Terminated', 'Ka Tagay', 'منتهي', 'የተቋረጠ')
                              : tr('Active', 'Shaqeeya', 'نشط', 'ንቁ');
                          return (
                            <option key={emp.id} value={emp.id}>
                              {empFullName} — {roleLabel} ({statusTag}){alreadyReg ? ` • [${tr('Registered', 'Diiwaangashan', 'مسجل', 'ተመዝግቧል')}]` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {selectedHrEmployee && (
                      <div className="rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-800/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={selectedHrEmployee.avatarUrl || getInitialsAvatar(`${selectedHrEmployee.firstName} ${selectedHrEmployee.lastName}`)}
                            alt={`${selectedHrEmployee.firstName} ${selectedHrEmployee.lastName}`}
                            className="w-8 h-8 rounded-lg object-cover border border-purple-200 dark:border-purple-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">
                              {selectedHrEmployee.firstName} {selectedHrEmployee.lastName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {selectedHrEmployee.subject || selectedHrEmployee.program} · <span dir="ltr">{selectedHrEmployee.phone}</span> · {selectedHrEmployee.email}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <Check size={13} />
                          <span>{tr('Auto-filled from HR', 'Xogta HR waa la soo buuxiyay', 'تمت التعبئة من HR', 'ከHR ተሞልቷል')}</span>
                        </span>
                      </div>
                    )}
                  </section>

                  {/* Section 1: Profile Photo Upload & Identity */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                        <Award size={15} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('1. Profile Photo & CMI Credentials', '1. Sawirka Profile-ka & Shahaadada CMI', '1. الصورة الشخصية والشهادة المهنية', '1. የመገለጫ ፎቶ እና ማረጋገጫ')}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {tr(
                            'Upload an interpreter headshot, full legal name, and CMI certification details.',
                            'Soo geli sawirka turjubaanka, magaca oo buuxa, iyo lambarka shahaadada.',
                            'ارفع صورة المترجم والاسم الكامل وبيانات شهادة CMI.',
                            'የተርጓሚ ፎቶ፣ ሙሉ ስም እና የCMI ማረጋገጫ መረጃ ያስገቡ።'
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Profile Photo Upload Dropzone */}
                    <div
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) processAvatarFile(file);
                      }}
                      className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-4 transition-colors hover:border-purple-400 dark:hover:border-purple-600"
                    >
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleAvatarFileChange}
                        className="hidden"
                      />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3.5 shrink-0">
                          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs shrink-0">
                            <img
                              src={previewAvatar}
                              alt="Interpreter profile preview"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="sm:hidden">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {tr('Interpreter Photo', 'Sawirka Profile-ka', 'صورة المترجم', 'የተርጓሚ ፎቶ')}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              PNG, JPG, WEBP
                            </p>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 w-full space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="hidden sm:block">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                {tr('Interpreter Profile Photo', 'Sawirka Profile-ka Turjubaanka', 'الصورة الشخصية للمترجم', 'የተርጓሚ መገለጫ ፎቶ')}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {tr(
                                  'Drag & drop or upload PNG, JPG, SVG, WEBP (max 5MB), or paste a photo URL.',
                                  'Soo geli sawir (PNG, JPG, SVG, WEBP — ugu badnaan 5MB) ama geli URL.',
                                  'اسحب وأفلت أو ارفع صورة بحد أقصى 5 ميجابايت أو الصق رابطاً.',
                                  'ምስል ይጎትቱ ወይም ይጫኑ (ከ5MB በታች) ወይም URL ያስገቡ።'
                                )}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => avatarInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-purple-600 hover:bg-slate-800 dark:hover:bg-purple-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Upload size={14} />
                                <span>{tr('Upload Photo', 'Soo Geli Sawir', 'رفع صورة', 'ፎቶ ጫን')}</span>
                              </button>
                              {transForm.avatarUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTransForm(prev => ({ ...prev, avatarUrl: '' }));
                                    setAvatarUploadError(null);
                                  }}
                                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                  <span>{tr('Remove', 'Ka Saar', 'إزالة', 'አስወግድ')}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="relative">
                            <ImageIcon size={14} className={`absolute ${isAr ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                            <input
                              type="text"
                              value={transForm.avatarUrl.startsWith('data:') ? '' : transForm.avatarUrl}
                              onChange={e => {
                                setAvatarUploadError(null);
                                setTransForm(prev => ({ ...prev, avatarUrl: e.target.value }));
                              }}
                              placeholder={
                                transForm.avatarUrl.startsWith('data:')
                                  ? tr('Uploaded photo ready (paste URL to replace)', 'Sawirka waa la soo geliyay', 'الصورة مرفوعة وجاهزة', 'ፎቶ ተጭኗል')
                                  : tr('Optional: paste image URL (https://...)', 'Ama halkan ku dheji URL-ka sawirka (https://...)', 'اختياري: الصق رابط الصورة (https://...)', 'አማራጭ: የምስል URL ያስገቡ (https://...)')
                              }
                              className={`w-full min-h-[36px] ${isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500`}
                            />
                          </div>

                          {avatarUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {avatarUploadError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div className="sm:col-span-2 lg:col-span-1">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Full Name *', 'Magaca Oo Dhamaystiran *', 'الاسم الكامل *', 'ሙሉ ስም *')}
                        </label>
                        <input
                          type="text"
                          required
                          value={transForm.fullName}
                          onChange={e => setTransForm({ ...transForm, fullName: e.target.value })}
                          placeholder="Ustaad Sharmaarke Cabdi"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('CMI License Number', 'Lambarka Shahaadada (CMI)', 'رقم شهادة CMI', 'የCMI ፈቃድ ቁጥር')}
                        </label>
                        <input
                          type="text"
                          value={transForm.certificationNumber}
                          onChange={e => setTransForm({ ...transForm, certificationNumber: e.target.value })}
                          placeholder="CMI-SO-2025-88"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Certification Level', 'Heerka Shahaadada', 'مستوى الشهادة', 'የምስክር ወረቀት ደረጃ')}
                        </label>
                        <input
                          type="text"
                          value={transForm.certificationLevel}
                          onChange={e => setTransForm({ ...transForm, certificationLevel: e.target.value })}
                          placeholder="Certified Medical Interpreter (CMI)"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Languages & Contact */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Languages size={15} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('2. Languages & Contact Information', '2. Luuqadaha & Xiriirka', '2. اللغات ومعلومات التواصل', '2. ቋንቋዎች እና የመገኛ አድራሻ')}
                        </h4>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Language Pairs (comma-separated)', 'Lammaanaha Luuqadaha (ku kala saar hakad)', 'أزواج اللغات (مفصولة بفاصلة)', 'የቋንቋ ጥንዶች (በኮማ የተለዩ)')}
                        </label>
                        <input
                          type="text"
                          value={transForm.languagePairs}
                          onChange={e => setTransForm({ ...transForm, languagePairs: e.target.value })}
                          placeholder="Somali <-> Turkish, Somali <-> English"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Phone Number', 'Telefoonka', 'رقم الهاتف', 'ስልክ ቁጥር')}
                        </label>
                        <input
                          type="tel"
                          dir="ltr"
                          value={transForm.phone}
                          onChange={e => setTransForm({ ...transForm, phone: e.target.value })}
                          placeholder="+252 61 ..."
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Email Address', 'Email-ka', 'البريد الإلكتروني', 'ኢሜይል')}
                        </label>
                        <input
                          type="email"
                          value={transForm.email}
                          onChange={e => setTransForm({ ...transForm, email: e.target.value })}
                          placeholder="interpreter@medibridge.org"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Case Experience & Availability */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Activity size={15} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('3. Case Experience & Availability', '3. Waayo-aragnimada Kiisaska & Xaaladda', '3. الخبرة والحالة الوظيفية', '3. የጉዳይ ልምድ እና ሁኔታ')}
                        </h4>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Completed Cases', 'Kiisaska La Turjumay', 'الحالات المكتملة', 'የተጠናቀቁ ጉዳዮች')}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={transForm.completedTranslations}
                          onChange={e => setTransForm({ ...transForm, completedTranslations: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}
                        </label>
                        <select
                          value={transForm.status}
                          onChange={e => setTransForm({ ...transForm, status: e.target.value as MedicalTranslator['status'] })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <option value="Available">{formatStatusLabel('Available')}</option>
                          <option value="In Live Consult">{formatStatusLabel('In Live Consult')}</option>
                          <option value="Translating Dossier">{formatStatusLabel('Translating Dossier')}</option>
                          <option value="On Leave">{formatStatusLabel('On Leave')}</option>
                        </select>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Sticky Modal Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    {tr('* Required interpreter fields', '* Meelaha xiddigta leh waa khasab', '* الحقول المطلوبة للمترجم', '* አስፈላጊ የተርጓሚ መረጃዎች')}
                  </span>
                  <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={closeTranslatorFormModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {editingTranslator
                        ? tr('Save Changes', 'Keydi Isbeddelka', 'حفظ التعديلات', 'ለውጦችን አስቀምጥ')
                        : tr('Save Interpreter', 'Keydi Turjubaanka', 'حفظ المترجم', 'ተርጓሚ አስቀምጥ')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}

      <DeletionAuditModal
        target={deleteAuditTarget}
        onClose={() => setDeleteAuditTarget(null)}
        onSubmitted={submitted => {
          if (viewingTranslator && viewingTranslator.id === submitted.entityId) {
            setViewingTranslator(null);
          }
        }}
      />
    </div>
  );
};
