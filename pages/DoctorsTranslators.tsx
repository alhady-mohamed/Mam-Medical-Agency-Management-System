import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  Stethoscope,
  Languages,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
  ArrowLeftRight,
  Eye,
  Edit3,
  Phone,
  Mail,
  Users,
  CheckCircle2,
  FileText,
  Calendar,
  Award,
  Activity,
  History,
  Copy,
  RotateCcw,
  AlertTriangle,
  Upload,
  Image as ImageIcon
} from 'lucide-react';
import { useData } from '../services/dataService';
import { MedicalTranslator, DiagnosticReport, Patient } from '../types';
import { getInitialsAvatar } from '../constants';

const getTransName = (t: MedicalTranslator) =>
  t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter';

const getPatName = (p: Patient) =>
  p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Patient';

const getTransCert = (t: MedicalTranslator) =>
  t.certificationNumber || t.certificationLevel || 'CMI-CERT';

const getReportTranslated = (r?: DiagnosticReport | null) =>
  r?.translatedSummarySo || r?.translatedSummary || '';

export const DoctorsTranslators: React.FC = () => {
  const {
    patients,
    translators,
    appointments,
    diagnosticReports,
    addTranslator,
    updateTranslator,
    deleteTranslator,
    updateDiagnosticReport,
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

  const availableTabs = useMemo(() => {
    const tabs = [
      { 
        id: 'Medical Translators', 
        label: tr('Certified Medical Interpreters', 'Turjubaannada Caafimaadka', 'المترجمون الطبيون المعتمدون', 'የህክምና ተርጓሚዎች'), 
        icon: Languages 
      },
      { 
        id: 'Translation Workspace', 
        label: tr('Translation Studio', 'Qolka Turjumaadda Warbixinnada', 'استوديو الترجمة الطبية', 'የህክምና ትርጉም ስቱዲዮ'), 
        icon: ArrowLeftRight 
      }
    ];
    return tabs.filter(tab => canAccessTab('doctors-translators', tab.id));
  }, [canAccessTab, lang]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Medical Translators');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states for Translator (Add / Edit / View)
  const [showTranslatorFormModal, setShowTranslatorFormModal] = useState(false);
  const [editingTranslator, setEditingTranslator] = useState<MedicalTranslator | null>(null);
  const [viewingTranslator, setViewingTranslator] = useState<MedicalTranslator | null>(null);

  // Side-by-Side Translation Workspace State
  const [studioSearch, setStudioSearch] = useState('');
  const [studioFilter, setStudioFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit');
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [copiedSource, setCopiedSource] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string>(diagnosticReports[0]?.id || '');

  const filteredStudioReports = useMemo(() => {
    const q = studioSearch.trim().toLowerCase();
    return diagnosticReports.filter(rep => {
      const isVerified = rep.status === 'Translated & Verified';
      if (studioFilter === 'pending' && isVerified) return false;
      if (studioFilter === 'verified' && !isVerified) return false;
      if (!q) return true;
      return (
        rep.reportCode.toLowerCase().includes(q) ||
        rep.patientName.toLowerCase().includes(q) ||
        rep.testTitle.toLowerCase().includes(q) ||
        rep.category.toLowerCase().includes(q) ||
        (rep.orderingDoctorName || '').toLowerCase().includes(q)
      );
    });
  }, [diagnosticReports, studioSearch, studioFilter]);

  const selectedReport = useMemo(
    () =>
      filteredStudioReports.find(r => r.id === selectedReportId) ||
      filteredStudioReports[0] ||
      diagnosticReports.find(r => r.id === selectedReportId) ||
      null,
    [filteredStudioReports, diagnosticReports, selectedReportId]
  );

  const [translatedDraft, setTranslatedDraft] = useState<string>(getReportTranslated(selectedReport));
  const [targetLanguage, setTargetLanguage] = useState<string>(
    selectedReport?.translatedLanguage || 'Somali'
  );
  const [activeTranslatorId, setActiveTranslatorId] = useState<string>(
    selectedReport?.translatorId || translators[0]?.id || ''
  );

  interface TranslationVersionEntry {
    id: string;
    timestamp: string;
    translatorName: string;
    language: string;
    wordCount: number;
    content: string;
  }

  const [versionHistory, setVersionHistory] = useState<Record<string, TranslationVersionEntry[]>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem('mb_translation_versions_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });



  // Add / Edit Translator Form State
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [transForm, setTransForm] = useState({
    fullName: '',
    avatarUrl: '',
    certificationNumber: 'CMI-SO-2025-88',
    certificationLevel: 'Certified Medical Interpreter (CMI)',
    languagePairs: 'Somali <-> Turkish, Somali <-> English',
    medicalDomains: 'Cardiology, Oncology, Radiology',
    email: '',
    phone: '+252 61 ',
    ratePerWord: 0.08,
    consultationRate: 45,
    completedTranslations: 18,
    status: 'Available' as MedicalTranslator['status']
  });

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
        isSo
          ? 'Fadlan dooro fayl sawir ah (PNG, JPG, SVG, WEBP).'
          : 'Please select a valid image file (PNG, JPG, SVG, or WEBP).'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarUploadError(
        isSo
          ? 'Cabirka sawirku wuxuu ka weyn yahay 5MB. Fadlan dooro mid yar.'
          : 'Image exceeds 5MB limit. Please choose a smaller photo.'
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
    setAvatarUploadError(null);
  };

  const openNewTranslatorModal = () => {
    setEditingTranslator(null);
    setAvatarUploadError(null);
    setTransForm({
      fullName: '',
      avatarUrl: '',
      certificationNumber: 'CMI-SO-2025-88',
      certificationLevel: 'Certified Medical Interpreter (CMI)',
      languagePairs: 'Somali <-> Turkish, Somali <-> English',
      medicalDomains: 'Cardiology, Oncology, Radiology',
      email: '',
      phone: '+252 61 ',
      ratePerWord: 0.08,
      consultationRate: 45,
      completedTranslations: 18,
      status: 'Available'
    });
    setShowTranslatorFormModal(true);
  };

  const openEditTranslatorModal = (trItem: MedicalTranslator) => {
    setEditingTranslator(trItem);
    setAvatarUploadError(null);
    setTransForm({
      fullName: getTransName(trItem),
      avatarUrl: trItem.avatarUrl || '',
      certificationNumber: getTransCert(trItem),
      certificationLevel: trItem.certificationLevel || 'Certified Medical Interpreter (CMI)',
      languagePairs: (trItem.languagePairs || []).join(', '),
      medicalDomains: (trItem.medicalDomains || ['Cardiology', 'Oncology', 'Radiology']).join(', '),
      email: trItem.email || '',
      phone: trItem.phone || '',
      ratePerWord: trItem.ratePerWord ?? 0.08,
      consultationRate: trItem.consultationRate ?? trItem.ratePerConsult ?? 45,
      completedTranslations: trItem.completedTranslations ?? trItem.completedCases ?? 18,
      status: trItem.status || 'Available'
    });
    setShowTranslatorFormModal(true);
  };

  const handleSelectReportForTranslation = (repId: string) => {
    setSelectedReportId(repId);
    const found = diagnosticReports.find(r => r.id === repId);
    if (found) {
      setTranslatedDraft(getReportTranslated(found));
      setTargetLanguage(found.translatedLanguage || 'Somali');
      setActiveTranslatorId(found.translatorId || translators[0]?.id || '');
      setEditorMode('edit');
    }
  };

  const handleSaveTranslation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !translatedDraft.trim()) return;
    const tr = translators.find(t => t.id === activeTranslatorId);
    const trName = tr ? getTransName(tr) : 'Certified Interpreter';
    const wordCount = translatedDraft.trim().split(/\s+/).filter(Boolean).length;

    updateDiagnosticReport({
      ...selectedReport,
      translatedLanguage: targetLanguage,
      translatedSummarySo: targetLanguage === 'Somali' ? translatedDraft : selectedReport.translatedSummarySo,
      translatedSummary: translatedDraft,
      translatorId: tr?.id,
      translatorName: trName,
      status: 'Translated & Verified'
    });

    const newVersion: TranslationVersionEntry = {
      id: `ver_${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      translatorName: trName,
      language: targetLanguage,
      wordCount,
      content: translatedDraft
    };
    setVersionHistory(prev => {
      const existing = prev[selectedReport.id] || [];
      const next = { ...prev, [selectedReport.id]: [newVersion, ...existing].slice(0, 10) };
      try {
        localStorage.setItem('mb_translation_versions_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    addNotification({
      title: isSo ? 'Turjumaadda Caafimaadka Waa La Xaqiijiyay' : 'Medical Translation Verified & Saved',
      message: `Report ${selectedReport.reportCode} (${selectedReport.patientName}) translated to ${targetLanguage} by ${trName}.`,
      type: 'success'
    });
  };

  const handleCopySourceToDraft = () => {
    if (!selectedReport) return;
    const sections = [
      selectedReport.clinicalIndication || selectedReport.clinicalSummary
        ? `Clinical Summary:\n${selectedReport.clinicalIndication || selectedReport.clinicalSummary}`
        : '',
      selectedReport.radiologyFindings ? `Findings:\n${selectedReport.radiologyFindings}` : '',
      selectedReport.conclusionDiagnosis ? `Conclusion:\n${selectedReport.conclusionDiagnosis}` : ''
    ].filter(Boolean);
    setTranslatedDraft(sections.join('\n\n'));
    setEditorMode('edit');
    setCopiedSource(true);
    setTimeout(() => setCopiedSource(false), 1800);
  };

  const insertSectionTemplate = (heading: string) => {
    setEditorMode('edit');
    setTranslatedDraft(prev => {
      const prefix = prev.trim() ? `${prev.trimEnd()}\n\n` : '';
      return `${prefix}${heading}:\n`;
    });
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
        medicalDomains: transForm.medicalDomains.split(',').map(s => s.trim()).filter(Boolean),
        email: transForm.email.trim(),
        phone: transForm.phone.trim(),
        ratePerWord: Number(transForm.ratePerWord) || 0,
        consultationRate: Number(transForm.consultationRate) || 0,
        completedTranslations: Number(transForm.completedTranslations) || 0,
        status: transForm.status
      };
      updateTranslator(updatedTr);
      if (viewingTranslator?.id === updatedTr.id) {
        setViewingTranslator(updatedTr);
      }
      closeTranslatorFormModal();
      addNotification({
        title: isSo ? 'Xogta Turjubaanka Waa La Cusboonaysiiyay' : 'Medical Interpreter Updated',
        message: `${updatedTr.fullName} (${updatedTr.certificationNumber}) profile updated.`,
        type: 'success'
      });
    } else {
      const nextNum = translators.length + 305;
      const newTr: MedicalTranslator = {
        id: `TRN-${nextNum}`,
        translatorCode: `TR-MB-${nextNum}`,
        fullName: cleanName,
        certificationNumber: transForm.certificationNumber.trim(),
        certificationLevel: transForm.certificationLevel.trim(),
        languagePairs: transForm.languagePairs.split(',').map(s => s.trim()).filter(Boolean),
        medicalDomains: transForm.medicalDomains.split(',').map(s => s.trim()).filter(Boolean),
        email: transForm.email.trim(),
        phone: transForm.phone.trim(),
        ratePerWord: Number(transForm.ratePerWord) || 0,
        consultationRate: Number(transForm.consultationRate) || 0,
        completedTranslations: Number(transForm.completedTranslations) || 0,
        status: transForm.status,
        avatarUrl: resolvedAvatar
      };
      addTranslator(newTr);
      closeTranslatorFormModal();
      addNotification({
        title: isSo ? 'Turjubaan Caafimaad Waa Lagu Daray' : 'Medical Interpreter Added',
        message: `${newTr.fullName} (${newTr.certificationNumber}) added to registry.`,
        type: 'success'
      });
    }
  };



  const filteredTranslators = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return translators.filter(
      t =>
        !q ||
        getTransName(t).toLowerCase().includes(q) ||
        t.languagePairs.join(' ').toLowerCase().includes(q) ||
        getTransCert(t).toLowerCase().includes(q)
    );
  }, [translators, searchQuery]);

  const perms = getTabPermissions('doctors-translators', activeTab);



  // Helper to get translator's linked patients, appointments, and reports
  const getTranslatorRecords = (tr: MedicalTranslator) => {
    const trName = getTransName(tr);
    const trPatients = (patients || []).filter(
      p => p.assignedTranslatorId === tr.id
    );
    const trAppointments = (appointments || []).filter(
      a => a.translatorId === tr.id || a.translatorName === trName
    );
    const trReports = (diagnosticReports || []).filter(
      r => r.translatorId === tr.id || r.translatorName === trName
    );
    const resolvedCases = trPatients.filter(p => p.caseStatus === 'Completed').length +
      trReports.filter(r => r.status === 'Translated & Verified' || r.status === 'Completed').length;
    return { trPatients, trAppointments, trReports, resolvedCases };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-900 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 shrink-0 ring-2 sm:ring-4 ring-emerald-500/10 mt-0.5 sm:mt-0">
              <Stethoscope size={22} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {tr('Accredited Specialist Faculty', 'Guddiga Dhakhaatiirta Takhasuska', 'كادر الأطباء الاستشاريين المعتمدين', 'የተረጋገጡ ስፔሻሊስት ሐኪሞች')}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                  <ShieldCheck size={11} className="text-emerald-500" />
                  <span>Licensed & Board Certified</span>
                </span>
              </div>
              <h1 className="text-base sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
                {tr(
                  'Specialists & Medical Interpreters',
                  'Dhakhaatiirta & Turjubaannada Caafimaadka',
                  'الأطباء والمترجمون الطبيون',
                  'ስፔሻሊስቶች እና የህክምና ተርጓሚዎች'
                )}
              </h1>
              <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
                {tr(
                  'Global doctor network in cardiology, oncology, neurosurgery, orthopedics, alongside certified bilingual interpreters for consultations and side-by-side medical dossier translation.',
                  'Shabakadda dhakhaatiirta takhasuska caalamiga ah ee wadnaha, kansarka, neerfaha, lafaha, iyo turjubaannada caafimaadka ee labada luuqadood u turjuma galka caafimaad.',
                  'شبكة دولية تضم نخبة الاستشاريين في جراحة القلب والأورام والأعصاب والعظام، مع توفير مترجمين طبيين معتمدين للاستشارات السريرية وترجمة الملفات الطبية بدقة متناهية.',
                  'የዓለም አቀፍ የልብ፣ ካንሰር፣ ነርቭ እና አጥንት ስፔሻሊስቶች ኔትወርክ ከሁለት ቋንቋ የህክምና ተርጓሚዎች እና የሰነድ ትርጉም አገልግሎት ጋር።'
                )}
              </p>
            </div>
          </div>
          <HeaderBannerImage badgeText={tr('Medical Specialists & CMI', 'Dhakhaatiirta & CMI', 'الاستشاريون والمترجمون', 'ስፔሻሊስቶች እና ተርጓሚዎች')} />
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-slate-100/80 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-inner w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative z-10">
          {availableTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={isActive ? { backgroundColor: theme.primaryColor || '#059669', boxShadow: `0 4px 14px ${(theme.primaryColor || '#059669')}40` } : {}}
                className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex-1 cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'
                }`}
              >
                <Icon size={16} className="shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MEDICAL TRANSLATORS */}
      {activeTab === 'Medical Translators' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isSo ? 'Raadi turjubaan caafimaad ama lammaanaha luuqadaha...' : 'Search interpreter by name, CMI license, or language pair...'}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            {perms.write && (
              <button
                onClick={openNewTranslatorModal}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
              >
                <Plus size={15} />
                <span>{isSo ? 'Ku Dar Turjubaan Caafimaad' : 'Add Medical Interpreter'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTranslators.map(tr => {
              const trName = getTransName(tr);
              const trCert = getTransCert(tr);
              const { trPatients, trAppointments, trReports, resolvedCases } = getTranslatorRecords(tr);
              return (
                <div
                  key={tr.id}
                  onClick={() => setViewingTranslator(tr)}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-purple-500/50 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4 group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={tr.avatarUrl || getInitialsAvatar(trName)}
                          alt={trName}
                          className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div>
                          <span className="font-mono text-[11px] font-bold text-purple-600 dark:text-purple-400">
                            {tr.translatorCode} • {trCert}
                          </span>
                          <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                            {trName}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {tr.certificationLevel || 'Certified Medical Interpreter (CMI)'}
                          </p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                        {tr.status}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {tr.languagePairs.map((lp, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20 text-xs font-bold"
                        >
                          {lp}
                        </span>
                      ))}
                    </div>

                    <div className="mt-3 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {isSo ? 'Qaybaha Caafimaadka:' : 'Domains:'}
                      </span>{' '}
                      {(tr.medicalDomains || ['Cardiology', 'Oncology', 'Radiology']).join(', ')}
                    </div>

                    {/* Translator Case & Dossier Summary Pills */}
                    <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="font-black text-slate-900 dark:text-white text-sm">{trPatients.length}</div>
                        <div className="text-slate-500">{isSo ? 'Bukaanno' : 'Patients'}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-purple-500/10">
                        <div className="font-black text-purple-600 dark:text-purple-400 text-sm">
                          {resolvedCases || (tr.completedTranslations ?? tr.completedCases ?? 18)}
                        </div>
                        <div className="text-purple-700 dark:text-purple-300">{isSo ? 'Kiis Turjumay' : 'Translated'}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-blue-500/10">
                        <div className="font-black text-blue-600 dark:text-blue-400 text-sm">
                          {trAppointments.length + trReports.length}
                        </div>
                        <div className="text-blue-700 dark:text-blue-300">{isSo ? 'Diiwaanno' : 'Records'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Rates + View / Edit / Delete Actions */}
                  <div
                    className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                    onClick={e => e.stopPropagation()}
                  >
                    <div>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        ${tr.consultationRate ?? tr.ratePerConsult ?? 45}/consult • ${tr.ratePerWord}/w
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setViewingTranslator(tr)}
                        title={isSo ? 'Eeg Xogta Turjubaanka, Bukaannada & Kiisaska' : 'View Full Interpreter Profile, Patients & Translated Cases'}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600/10 text-purple-600 hover:bg-purple-600 hover:text-white dark:bg-purple-500/15 dark:text-purple-400 dark:hover:bg-purple-600 dark:hover:text-white transition-all"
                      >
                        <Eye size={14} />
                        <span>{isSo ? 'Eeg Xogta' : 'View'}</span>
                      </button>
                      {perms.update && (
                        <button
                          onClick={() => openEditTranslatorModal(tr)}
                          title={isSo ? 'Wax ka beddel Turjubaanka' : 'Edit Medical Interpreter'}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Edit3 size={14} />
                        </button>
                      )}
                      {perms.write && (
                        <button
                          onClick={() => deleteTranslator(tr.id)}
                          title={isSo ? 'Tirtir' : 'Delete Interpreter'}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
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
        </div>
      )}

      {/* TAB 2: SIDE-BY-SIDE BILINGUAL MEDICAL TRANSLATION WORKSPACE */}
      {activeTab === 'Translation Workspace' && (() => {
        const activeTranslator = translators.find(t => t.id === activeTranslatorId) || translators[0];
        const wordCount = translatedDraft.trim() ? translatedDraft.trim().split(/\s+/).filter(Boolean).length : 0;
        const ratePerWord = activeTranslator?.ratePerWord ?? 0.08;
        const estimatedFee = (wordCount * ratePerWord).toFixed(2);
        const totalReports = diagnosticReports.length;
        const verifiedCount = diagnosticReports.filter(r => r.status === 'Translated & Verified').length;
        const pendingCount = totalReports - verifiedCount;
        const reportVersions = selectedReport ? (versionHistory[selectedReport.id] || []) : [];

        return (
          <div className="space-y-5">
            {/* Control & Dossier Queue Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
              {/* Row 1: Search, Status Segmented Filter & Summary Telemetry */}
              <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                <div className="relative flex-1 min-w-0">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={studioSearch}
                    onChange={e => setStudioSearch(e.target.value)}
                    placeholder={tr(
                      'Search dossier by code, patient name, test title, or doctor...',
                      'Raadi warbixin: koodhka, magaca bukaanka, baadhitaanka, ama dhakhtarka...',
                      'ابحث برمز التقرير أو اسم المريض أو نوع الفحص...',
                      'በመዝገብ ቁጥር፣ በታካሚ ስም ወይም በምርመራ ይፈልጉ...'
                    )}
                    className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full">
                    {[
                      { id: 'all' as const, label: tr('All', 'Dhammaan', 'الكل', 'ሁሉም'), count: totalReports },
                      { id: 'pending' as const, label: tr('Pending', 'Sugaya', 'قيد الانتظار', 'በመጠባበቅ'), count: pendingCount },
                      { id: 'verified' as const, label: tr('Verified', 'La Xaqiijiyay', 'معتمد', 'የተረጋገጠ'), count: verifiedCount }
                    ].map(f => {
                      const active = studioFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStudioFilter(f.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                            active
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {f.label} ({f.count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden xl:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    <span>{filteredStudioReports.length} {tr('dossiers', 'fayl', 'ملفات', 'መዝገቦች')}</span>
                  </div>
                </div>
              </div>

              {/* Row 2: Dossier, Interpreter & Target Language Controls */}
              <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3.5 items-end">
                <div className="xl:col-span-5 min-w-0">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {tr('Clinical / Diagnostic Dossier', 'Warbixinta Shaybaarka / Raajada', 'الملف الطبي / التقرير السريري', 'የህክምና / የምርመራ መዝገብ')}
                  </label>
                  <select
                    value={selectedReport?.id || ''}
                    onChange={e => handleSelectReportForTranslation(e.target.value)}
                    disabled={filteredStudioReports.length === 0}
                    className="w-full min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {filteredStudioReports.length === 0 ? (
                      <option value="">{isSo ? 'Warbixin lama helin' : 'No matching dossiers'}</option>
                    ) : (
                      filteredStudioReports.map(rep => (
                        <option key={rep.id} value={rep.id}>
                          {rep.reportCode} · {rep.patientName} — {rep.testTitle}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="xl:col-span-4 min-w-0">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {tr('Certifying Medical Interpreter', 'Turjubaanka Masuulka Ah', 'المترجم الطبي المعتمد', 'አረጋጋጭ የህክምና ተርጓሚ')}
                  </label>
                  <select
                    value={activeTranslatorId}
                    onChange={e => setActiveTranslatorId(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {translators.map(trn => (
                      <option key={trn.id} value={trn.id}>
                        {getTransName(trn)} ({getTransCert(trn)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 xl:col-span-3 min-w-0">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {tr('Target Language', 'Luuqadda Loo Turjumayo', 'اللغة المستهدفة', 'የትርጉም ቋንቋ')}
                  </label>
                  <select
                    value={targetLanguage}
                    onChange={e => setTargetLanguage(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Somali">Somali (Af-Soomaali)</option>
                    <option value="Arabic">Arabic (العربية)</option>
                    <option value="English">English (Clinical)</option>
                    <option value="Amharic">Amharic (አማርኛ)</option>
                  </select>
                </div>
              </div>

              {/* Row 3: Quick Dossier Queue Switcher */}
              {filteredStudioReports.length > 0 && (
                <div className="px-4 sm:px-5 py-3 bg-slate-50/60 dark:bg-slate-950/30 flex items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {filteredStudioReports.map(rep => {
                    const isCurrent = selectedReport?.id === rep.id;
                    const isDone = rep.status === 'Translated & Verified';
                    return (
                      <button
                        key={rep.id}
                        type="button"
                        onClick={() => handleSelectReportForTranslation(rep.id)}
                        className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition-colors shrink-0 cursor-pointer ${
                          isCurrent
                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-purple-400/60'
                        }`}
                      >
                        <span className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${isCurrent ? 'text-purple-100' : 'text-slate-500 dark:text-slate-400'}`}>
                          {rep.reportCode}
                        </span>
                        <span className="text-xs font-semibold whitespace-nowrap max-w-[140px] truncate">
                          {rep.patientName}
                        </span>
                        <span className={`text-[11px] font-medium whitespace-nowrap ${
                          isCurrent
                            ? 'text-white/90'
                            : isDone
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                        }`}>
                          {isDone ? (isSo ? 'La Xaqiijiyay' : 'Verified') : (isSo ? 'Sugaya' : 'Pending')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Empty State when search/filter matches nothing */}
            {!selectedReport ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
                <FileText size={32} className="mx-auto text-slate-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {tr('No Diagnostic Dossiers Found', 'Warbixino Shaybaar Lama Helin', 'لم يتم العثور على تقارير', 'ምንም የምርመራ መዝገብ አልተገኘም')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {tr(
                    'Adjust your search query or status filter to access pending or verified diagnostic reports.',
                    'Beddel raadinta ama shaandhaynta si aad u hesho warbixinada sugaya turjumaadda.',
                    'قم بتعديل كلمات البحث أو الفلتر للوصول إلى التقارير الطبية.',
                    'መዝገቦችን ለማግኘት የፍለጋ ቃሉን ወይም ማጣሪያውን ይቀይሩ።'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStudioSearch('');
                    setStudioFilter('all');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>{tr('Reset Filters', 'Dib u Deji', 'إعادة ضبط', 'ማጣሪያ አጽዳ')}</span>
                </button>
              </div>
            ) : (
              /* Side-by-Side Clinical Translation Workbench */
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                {/* LEFT PANE: ORIGINAL CLINICAL & DIAGNOSTIC REPORT */}
                <div className="flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {/* Source Header */}
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {tr('Source Clinical Dossier', 'Warbixinta Asalka Ah ee Dhakhtarka', 'التقرير الطبي الأصلي', 'ዋናው የህክምና መዝገብ')} · {selectedReport.originalLanguage || 'English'}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {selectedReport.category}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1 leading-snug" style={{ textWrap: 'balance' }}>
                      {selectedReport.testTitle}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {selectedReport.reportCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedReport.patientName} ({selectedReport.patientCode})</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedReport.orderingDoctorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{selectedReport.resultDate}</span>
                    </div>
                  </div>

                  {/* Source Clinical Sections (Hairline Divided, Single-Elevation) */}
                  <div className="p-5 flex-1 divide-y divide-slate-200/80 dark:divide-slate-800 space-y-4 text-sm">
                    <div className="pt-0">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                        {tr('Clinical Indication & Summary', 'Sababta Baadhitaanka & Xogta Guud', 'الدواعي السريرية والملخص', 'የክሊኒካል ምርመራ ማጠቃለያ')}
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed text-[13px] sm:text-sm">
                        {selectedReport.clinicalIndication || selectedReport.clinicalSummary || 'Comprehensive specialist evaluation.'}
                      </p>
                    </div>

                    {selectedReport.radiologyFindings && (
                      <div className="pt-4">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                          {tr('Imaging & Radiology Findings', 'Natiijooyinka Sawirrada & Raajada', 'نتائج الأشعة والتصوير', 'የራጅ እና የምስል ምርመራ ውጤቶች')}
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 leading-relaxed text-[13px] sm:text-sm">
                          {selectedReport.radiologyFindings}
                        </p>
                      </div>
                    )}

                    {selectedReport.parameters && selectedReport.parameters.length > 0 && (
                      <div className="pt-4">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                          {tr('Laboratory Parameters', 'Cabirrada Shaybaarka', 'نتائج الفحوصات المخبرية', 'የላቦራቶሪ መለኪያዎች')}
                        </div>
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400">
                              <tr>
                                <th className="px-3 py-2 font-semibold">{isSo ? 'Baadhitaanka' : 'Parameter'}</th>
                                <th className="px-3 py-2 font-semibold text-right">{isSo ? 'Natiijada' : 'Result'}</th>
                                <th className="px-3 py-2 font-semibold">{isSo ? 'Xadka Caadiga' : 'Reference'}</th>
                                <th className="px-3 py-2 font-semibold">{isSo ? 'Xaaladda' : 'Flag'}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                              {selectedReport.parameters.map((param, idx) => {
                                const isAbnormal = param.flag && param.flag !== 'Normal';
                                return (
                                  <tr key={`${param.name}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{param.name}</td>
                                    <td className="px-3 py-2 font-mono font-semibold text-right tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                      {param.value} {param.unit}
                                    </td>
                                    <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                      {param.referenceRange}
                                    </td>
                                    <td className="px-3 py-2 whitespace-nowrap">
                                      <span className={`inline-flex items-center gap-1 font-semibold ${
                                        isAbnormal ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                                      }`}>
                                        {isAbnormal && <AlertTriangle size={11} />}
                                        <span>{param.flag || 'Normal'}</span>
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    <div className="pt-4">
                      <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50">
                        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">
                          {tr('Specialist Conclusion & Diagnosis', 'Go\'aanka & Baadhitaanka Dhakhtarka', 'التشخيص النهائي للاستشاري', 'የስፔሻሊስት ሐኪም የመጨረሻ ምርመራ')}
                        </div>
                        <p className="text-slate-900 dark:text-white font-semibold leading-relaxed text-[13px] sm:text-sm">
                          {selectedReport.conclusionDiagnosis}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Source Footer */}
                  <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <span className="font-mono text-slate-500 dark:text-slate-400 truncate max-w-full sm:max-w-[60%]">
                      {selectedReport.doctorDigitalSignature || selectedReport.verifiedByStamp || 'STAMP-MB-VERIFIED'}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySourceToDraft}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-400 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Copy size={13} />
                      <span>
                        {copiedSource
                          ? tr('Copied to Editor', 'Waa La Koobiyeeyay', 'تم النسخ', 'ተቀድቷል')
                          : tr('Copy Source to Draft', 'U Koobiyee Qoraalka', 'نسخ النص للمحرر', 'ወደ አርታዒው ቅዳ')}
                      </span>
                    </button>
                  </div>
                </div>

                {/* RIGHT PANE: TRANSLATED BILINGUAL PATIENT-READY EDITOR */}
                <form
                  onSubmit={handleSaveTranslation}
                  className="flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  {/* Editor Header */}
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-start sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                          {tr('Target Translation', 'Turjumaadda La Diyaarinayo', 'الترجمة المستهدفة', 'የትርጉም ውጤት')} · {targetLanguage}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          selectedReport.status === 'Translated & Verified'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}>
                          <CheckCircle2 size={12} />
                          <span>{selectedReport.status}</span>
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                        {tr('Certified Bilingual Editor', 'Qoraalka Turjumaadda Rasmiga Ah', 'محرر الترجمة الطبية المعتمدة', 'የተረጋገጠ የህክምና ትርጉም አርታዒ')}
                      </h3>
                    </div>

                    {/* Edit / Preview Segmented Switch */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditorMode('edit')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          editorMode === 'edit'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Edit3 size={12} />
                        <span>{tr('Edit', 'Qor', 'تحرير', 'አርትዕ')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorMode('preview')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          editorMode === 'preview'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Eye size={12} />
                        <span>{tr('Preview', 'Muuqaal', 'معاينة', 'ቅድመ እይታ')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Structure Toolbar & Live Metrics */}
                  <div className="px-5 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => insertSectionTemplate(isSo ? 'Go\'aanka Baadhitaanka (Diagnosis)' : 'Translated Diagnosis')}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-purple-400 cursor-pointer whitespace-nowrap"
                      >
                        + {isSo ? 'Go\'aanka' : 'Diagnosis'}
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSectionTemplate(isSo ? 'Natiijooyinka Muhiimka ah (Findings)' : 'Key Clinical Findings')}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-purple-400 cursor-pointer whitespace-nowrap"
                      >
                        + {isSo ? 'Natiijooyinka' : 'Findings'}
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSectionTemplate(isSo ? 'Talooyinka Dhakhtarka & Bukaanka' : 'Patient Care Guidance')}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-purple-400 cursor-pointer whitespace-nowrap"
                      >
                        + {isSo ? 'Talooyinka' : 'Guidance'}
                      </button>
                      {translatedDraft && (
                        <button
                          type="button"
                          onClick={() => setTranslatedDraft(getReportTranslated(selectedReport))}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap"
                          title={isSo ? 'Ku celi sidii hore' : 'Revert to saved text'}
                        >
                          {isSo ? 'Dib u celi' : 'Revert'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      <span>{wordCount} {isSo ? 'erey' : 'words'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">${estimatedFee}</span>
                    </div>
                  </div>

                  {/* Editor / Preview Body */}
                  <div className="p-5 flex-1 flex flex-col gap-4">
                    {editorMode === 'edit' ? (
                      <textarea
                        rows={11}
                        required
                        value={translatedDraft}
                        onChange={e => setTranslatedDraft(e.target.value)}
                        placeholder={tr(
                          'Write the certified patient-facing medical translation here, covering key diagnostic findings, specialist conclusion, and next-step guidance...',
                          'Ku qor halkan turjumaadda rasmiga ah ee warbixinta bukaanka si ay u fahmaan bukaanka iyo qoyskiisa...',
                          'اكتب هنا الترجمة الطبية المعتمدة للمريض والأسرة متضمنة التشخيص والتوصيات...',
                          'የታካሚውን እና የቤተሰቡን ግንዛቤ የሚያረጋግጥ የተረጋገጠ የህክምና ትርጉም እዚህ ይጻፉ...'
                        )}
                        className="w-full flex-1 min-h-[260px] lg:min-h-[320px] p-4 text-sm leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y"
                      />
                    ) : (
                      <div className="flex-1 min-h-[260px] lg:min-h-[320px] p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/40 space-y-4 overflow-y-auto">
                        <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                              {targetLanguage} Certified Patient Dossier
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                              {selectedReport.patientName} · {selectedReport.testTitle}
                            </div>
                          </div>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {selectedReport.reportCode}
                          </span>
                        </div>
                        {translatedDraft.trim() ? (
                          <div className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                            {translatedDraft}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic">
                            {isSo ? 'Weli qoraal turjumaad ah lama gelin.' : 'No translation text entered yet.'}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Collapsible Immutable Version History */}
                    <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                      <button
                        type="button"
                        onClick={() => setShowVersionHistory(v => !v)}
                        className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 cursor-pointer py-1"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <History size={14} />
                          <span>
                            {tr('Immutable Version History', 'Taariikhda Isbeddellada Turjumaadda', 'سجل الإصدارات المحفوظة', 'የትርጉም ታሪክ')}
                          </span>
                          <span className="font-mono text-slate-400 tabular-nums">({reportVersions.length})</span>
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {showVersionHistory ? (isSo ? 'Qari' : 'Hide') : (isSo ? 'Muuji' : 'View')}
                        </span>
                      </button>

                      {showVersionHistory && (
                        <div className="mt-2.5 max-h-40 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/30">
                          {reportVersions.length === 0 ? (
                            <div className="p-3 text-xs text-slate-400 text-center">
                              {isSo ? 'Noqoshadii ugu horreysay lama kaydin weli.' : 'No revisions recorded for this dossier yet. Saving creates an immutable snapshot.'}
                            </div>
                          ) : (
                            reportVersions.map((ver, idx) => (
                              <div key={ver.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                    v{reportVersions.length - idx} · {ver.translatorName} ({ver.language})
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    {ver.timestamp} · {ver.wordCount} {isSo ? 'erey' : 'words'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTranslatedDraft(ver.content);
                                    setTargetLanguage(ver.language);
                                    setEditorMode('edit');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:border-purple-400 cursor-pointer whitespace-nowrap"
                                >
                                  {isSo ? 'Soo Celi' : 'Restore'}
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {activeTranslator ? `${getTransName(activeTranslator)} · ${getTransCert(activeTranslator)}` : 'CMI Verified Workflow'}
                    </div>
                    <button
                      type="submit"
                      disabled={!perms.write && !perms.update}
                      className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 size={15} />
                      <span>{tr('Certify & Save Translation', 'Xaqiiji & Keydi Turjumaadda', 'اعتماد وحفظ الترجمة', 'አረጋግጥ እና አስቀምጥ')}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );
      })()}



      {/* MODAL: COMPREHENSIVE MEDICAL TRANSLATOR DOSSIER VIEW (Portaled above Header & Sidebar) */}
      {viewingTranslator && typeof document !== 'undefined' && createPortal((() => {
        const trName = getTransName(viewingTranslator);
        const trCert = getTransCert(viewingTranslator);
        const { trPatients, trAppointments, trReports, resolvedCases } = getTranslatorRecords(viewingTranslator);

        return (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={trName}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-hidden animate-in fade-in duration-150"
            onClick={() => setViewingTranslator(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Top Executive Translator Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 text-white p-4 sm:p-6 rounded-t-2xl border-b border-slate-800">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pr-10 sm:pr-0">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                    <img
                      src={viewingTranslator.avatarUrl || getInitialsAvatar(trName)}
                      alt={trName}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-purple-400/40 shadow-lg shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/20 border border-purple-400/30 font-mono text-[11px] sm:text-xs font-bold text-purple-300">
                          {viewingTranslator.translatorCode}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/30 font-mono text-[11px] sm:text-xs font-bold text-blue-300">
                          {trCert}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] sm:text-xs font-bold">
                          {viewingTranslator.status}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white mt-1 sm:mt-1.5 break-words">{trName}</h3>
                      <p className="text-[11px] sm:text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>{viewingTranslator.certificationLevel || 'Certified Medical Interpreter (CMI)'}</span>
                        <span className="hidden sm:inline">•</span>
                        <span className="font-mono text-purple-300 font-bold">
                          ${viewingTranslator.consultationRate ?? viewingTranslator.ratePerConsult ?? 45}/consult • ${viewingTranslator.ratePerWord}/word
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setViewingTranslator(null)}
                    className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                    title={isSo ? 'Xir' : 'Close'}
                  >
                    <X size={18} className="sm:w-5 sm:h-5" />
                  </button>
                </div>
              </div>

              {/* Body Content */}
              <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                {/* SECTION 1: CERTIFICATION, LANGUAGE PAIRS, DOMAINS & CONTACT */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-3 flex items-center gap-2">
                    <Languages size={15} />
                    <span>{isSo ? '1. Shahaadada CMI, Lammaanaha Luuqadaha & Xiriirka Turjubaanka' : '1. CMI Certification, Language Pairs, Clinical Domains & Contact'}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Shahaadada & Heerka' : 'CMI Certification'}</div>
                      <div className="font-mono font-bold text-slate-900 dark:text-white mt-1 text-xs sm:text-sm">{trCert}</div>
                      <div className="text-purple-600 dark:text-purple-400 font-semibold mt-0.5 text-[11px] sm:text-xs truncate">
                        {viewingTranslator.certificationLevel || 'Certified Medical Interpreter'}
                      </div>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Lammaanaha Luuqadaha' : 'Language Pairs'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1 text-xs sm:text-sm truncate">
                        {viewingTranslator.languagePairs.join(' • ')}
                      </div>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Qaybaha Takhasuska' : 'Medical Domains'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1 text-xs sm:text-sm truncate">
                        {(viewingTranslator.medicalDomains || ['Cardiology', 'Oncology', 'Radiology']).join(', ')}
                      </div>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Telefoonka & Email-ka' : 'Direct Contact'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-1.5 text-xs sm:text-sm">
                        <Phone size={12} className="text-purple-500 shrink-0" />
                        <span>{viewingTranslator.phone || '+252 61 000 0000'}</span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5 truncate flex items-center gap-1 text-[11px] sm:text-xs">
                        <Mail size={11} className="shrink-0" />
                        <span className="truncate">{viewingTranslator.email || 'interpreter@medibridge.org'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: TRANSLATION & INTERPRETING METRICS */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                  <div className="p-3 sm:p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400 truncate">
                      {isSo ? 'Bukaannada' : 'Assigned Patients'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                      {trPatients.length}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-purple-600 dark:text-purple-400 truncate">
                      {isSo ? 'Kiis Turjumay' : 'Completed Cases'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 tabular-nums">
                      {resolvedCases || (viewingTranslator.completedTranslations ?? viewingTranslator.completedCases ?? 18)}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400 truncate">
                      {isSo ? 'Ballamaha' : 'Live Consults'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
                      {trAppointments.length}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400 truncate">
                      {isSo ? 'Shaybaarada' : 'Lab Reports'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                      {trReports.length}
                    </div>
                  </div>
                </div>

                {/* SECTION 3: ASSIGNED PATIENTS */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-3 flex items-center gap-2">
                    <Users size={15} />
                    <span>{isSo ? '2. Bukaannada & Kiisaska Uu Turjumayo ama Xalliyay' : '2. Assigned Patients & Medical Cases Interpreted'}</span>
                  </h4>
                  {trPatients.length === 0 ? (
                    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-center text-xs text-slate-400">
                      {isSo ? 'Weli bukaan toos ah looma qoondeyn turjubaankan.' : 'No patients currently assigned to this medical interpreter.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                      {trPatients.map(pat => (
                        <div
                          key={pat.id}
                          className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-2.5 sm:gap-3"
                        >
                          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                            <img
                              src={pat.avatarUrl || getInitialsAvatar(getPatName(pat))}
                              alt={getPatName(pat)}
                              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">{getPatName(pat)}</div>
                              <div className="font-mono text-[10px] sm:text-[11px] text-purple-600 dark:text-purple-400 truncate">
                                {pat.patientCode} • {pat.requiredLanguagePair || pat.languagePairRequired || 'Somali <-> Turkish'}
                              </div>
                              <div className="text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1 text-[11px] sm:text-xs">
                                <strong>{isSo ? 'Kiiska:' : 'Case:'}</strong> {pat.chiefComplaint || pat.primaryCondition}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold shrink-0 ${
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
                </div>

                {/* SECTION 4: INTERPRETED CONSULTATIONS & TRANSLATED DIAGNOSTIC REPORTS */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-3 flex items-center gap-2">
                    <FileText size={15} />
                    <span>{isSo ? '3. Ballamaha La Turjumay & Warbixinada Shaybaarka ee La Turjumay' : '3. Live Consultations Interpreted & Translated Clinical Reports'}</span>
                  </h4>
                  {trAppointments.length === 0 && trReports.length === 0 ? (
                    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-center text-xs text-slate-400">
                      {isSo ? 'Majiraan ballamo ama warbixino shaybaar oo ku diiwaangashan turjubaankan.' : 'No live consultations or translated diagnostic dossiers logged yet.'}
                    </div>
                  ) : (
                    <div className="space-y-2 sm:space-y-2.5 text-xs">
                      {trAppointments.map(apt => (
                        <div
                          key={apt.id}
                          className="p-3 sm:p-3.5 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-[11px] sm:text-xs">{apt.appointmentCode}</span>
                              <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{apt.patientName}</span>
                              <span className="text-slate-500 text-[11px] sm:text-xs">with {apt.doctorName}</span>
                            </div>
                            <div className="text-slate-600 dark:text-slate-300 mt-0.5 text-[11px] sm:text-xs">
                              {apt.date} ({apt.time}) • {apt.type} • {apt.roomOrLink}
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
                          className="p-3 sm:p-3.5 rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="font-mono font-bold text-purple-600 dark:text-purple-400 text-[11px] sm:text-xs">{rep.reportCode}</span>
                              <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{rep.patientName}</span>
                              <span className="text-slate-500 text-[11px] sm:text-xs">— {rep.testTitle}</span>
                            </div>
                            <div className="text-slate-600 dark:text-slate-300 mt-0.5 text-[11px] sm:text-xs line-clamp-2">
                              <strong>{isSo ? 'Turjumaadda:' : 'Translated Summary:'}</strong>{' '}
                              {getReportTranslated(rep) || rep.conclusionDiagnosis}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              {rep.status}
                            </span>
                            {canAccessTab('doctors-translators', 'Translation Workspace') && (
                              <button
                                onClick={() => {
                                  handleSelectReportForTranslation(rep.id);
                                  setViewingTranslator(null);
                                  setActiveTab('Translation Workspace');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[10px] font-bold hover:bg-purple-700 cursor-pointer"
                              >
                                {isSo ? 'Fur Turjumaadda' : 'Open Editor'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-800/50 rounded-b-2xl border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="text-[11px] sm:text-xs text-slate-500 font-mono truncate">
                  {viewingTranslator.translatorCode} • {trCert}
                </div>
                <div className="flex items-center justify-end gap-2">
                  {perms.update && (
                    <button
                      onClick={() => {
                        const t = viewingTranslator;
                        setViewingTranslator(null);
                        openEditTranslatorModal(t);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/20 transition-colors cursor-pointer flex-1 sm:flex-none"
                    >
                      <Edit3 size={14} />
                      <span>{isSo ? 'Wax ka beddel' : 'Edit Profile'}</span>
                    </button>
                  )}
                  <button
                    onClick={() => setViewingTranslator(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer flex-1 sm:flex-none"
                  >
                    {isSo ? 'Xir' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* MODAL: ADD OR EDIT TRANSLATOR (Portaled above Header & Sidebar) */}
      {showTranslatorFormModal && typeof document !== 'undefined' && createPortal((() => {
        const previewAvatar = transForm.avatarUrl.trim() || getInitialsAvatar(transForm.fullName.trim() || 'Interpreter');
        const interpreterCodeLabel = editingTranslator?.translatorCode || `TR-MB-${translators.length + 305}`;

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
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-purple-500/20 blur-3xl"
                />
                <div className="relative flex items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-10 sm:pr-0">
                    <img
                      src={previewAvatar}
                      alt={transForm.fullName || 'Interpreter'}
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
                    aria-label={isSo ? 'Xir' : 'Close'}
                    title={isSo ? 'Xir (Esc)' : 'Close (Esc)'}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleSaveTranslator} className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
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
                          {isSo
                            ? 'Soo geli sawirka turjubaanka, magaca oo buuxa, iyo lambarka shahaadada.'
                            : 'Upload an interpreter headshot, full legal name, and CMI certification details.'}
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
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="sm:hidden">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {isSo ? 'Sawirka Profile-ka' : 'Interpreter Photo'}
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
                                {isSo
                                  ? 'Soo geli sawir (PNG, JPG, SVG, WEBP — ugu badnaan 5MB) ama geli URL.'
                                  : 'Drag & drop or upload PNG, JPG, SVG, WEBP (max 5MB), or paste a photo URL.'}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => avatarInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-purple-600 hover:bg-slate-800 dark:hover:bg-purple-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Upload size={14} />
                                <span>{isSo ? 'Soo Geli Sawir' : 'Upload Photo'}</span>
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
                                  <span>{isSo ? 'Ka Saar' : 'Remove'}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="relative">
                            <ImageIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <input
                              type="text"
                              value={transForm.avatarUrl.startsWith('data:') ? '' : transForm.avatarUrl}
                              onChange={e => {
                                setAvatarUploadError(null);
                                setTransForm(prev => ({ ...prev, avatarUrl: e.target.value }));
                              }}
                              placeholder={
                                transForm.avatarUrl.startsWith('data:')
                                  ? (isSo ? 'Sawirka profile-ka waa la soo geliyay ✓' : 'Uploaded photo ready ✓ (paste URL to replace)')
                                  : (isSo ? 'Ama halkan ku dheji URL-ka sawirka (https://...)' : 'Optional: paste image URL (https://...)')
                              }
                              className="w-full min-h-[36px] pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                          {isSo ? 'Magaca Oo Dhamaystiran *' : 'Full Name *'}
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
                          {isSo ? 'Lambarka Shahaadada (CMI)' : 'CMI License Number'}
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
                          {isSo ? 'Heerka Shahaadada' : 'Certification Level'}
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

                  {/* Section 2: Languages, Medical Domains & Contact */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Languages size={15} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('2. Languages, Clinical Domains & Contact', '2. Luuqadaha, Qaybaha Caafimaadka & Xiriirka', '2. اللغات والتخصصات الطبية والتواصل', '2. ቋንቋዎች፣ የህክምና ዘርፎች እና አድራሻ')}
                        </h4>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Lammaanaha Luuqadaha (ku kala saar hakad)' : 'Language Pairs (comma-separated)'}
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
                          {isSo ? 'Qaybaha Caafimaadka (Medical Domains)' : 'Specialized Medical Domains'}
                        </label>
                        <input
                          type="text"
                          value={transForm.medicalDomains}
                          onChange={e => setTransForm({ ...transForm, medicalDomains: e.target.value })}
                          placeholder="Cardiology, Oncology, Radiology"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Telefoonka' : 'Phone Number'}
                        </label>
                        <input
                          type="text"
                          value={transForm.phone}
                          onChange={e => setTransForm({ ...transForm, phone: e.target.value })}
                          placeholder="+252 61 ..."
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Email-ka' : 'Email Address'}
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

                  {/* Section 3: Compensation Rates & Availability */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Activity size={15} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('3. Rates, Case Experience & Availability', '3. Khidmadda, Kiisaska & Xaaladda', '3. التعرفة المالية والحالة', '3. የክፍያ ተመን እና ሁኔታ')}
                        </h4>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Khidmadda Ballanta ($)' : 'Consult Rate ($)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={transForm.consultationRate}
                          onChange={e => setTransForm({ ...transForm, consultationRate: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Qiimaha Ereyga ($)' : 'Rate / Word ($)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={transForm.ratePerWord}
                          onChange={e => setTransForm({ ...transForm, ratePerWord: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Kiisaska La Turjumay' : 'Completed Cases'}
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
                          {isSo ? 'Xaaladda' : 'Status'}
                        </label>
                        <select
                          value={transForm.status}
                          onChange={e => setTransForm({ ...transForm, status: e.target.value as MedicalTranslator['status'] })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <option value="Available">Available</option>
                          <option value="In Live Consult">In Live Consult</option>
                          <option value="Translating Dossier">Translating Dossier</option>
                          <option value="On Leave">On Leave</option>
                        </select>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Sticky Modal Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    {isSo ? '* Meelaha xiddigta leh waa khasab' : '* Required interpreter fields'}
                  </span>
                  <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={closeTranslatorFormModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {isSo ? 'Jooji' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {editingTranslator
                        ? (isSo ? 'Keydi Isbeddelka' : 'Save Changes')
                        : (isSo ? 'Keydi Turjubaanka' : 'Save Interpreter')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}
    </div>
  );
};
