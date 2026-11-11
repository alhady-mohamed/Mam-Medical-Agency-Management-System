import React, { useState, useMemo } from 'react';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  Stethoscope,
  Languages,
  Plus,
  Search,
  Building2,
  Globe,
  ShieldCheck,
  Trash2,
  X,
  ArrowLeftRight,
  Eye,
  Edit3,
  Phone,
  Mail,
  Clock,
  Users,
  CheckCircle2,
  FileText,
  Calendar,
  Award,
  Activity,
  Star
} from 'lucide-react';
import { useData } from '../services/dataService';
import { MedicalDoctor, MedicalTranslator, DiagnosticReport, Patient } from '../types';
import { getInitialsAvatar } from '../constants';

const getDocName = (d: MedicalDoctor) =>
  d.fullName || `${d.title ? d.title + ' ' : ''}${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Doctor';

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
    doctors,
    translators,
    appointments,
    diagnosticReports,
    addDoctor,
    updateDoctor,
    deleteDoctor,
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
        id: 'Specialist Doctors', 
        label: tr('Specialist Doctors', 'Dhakhaatiirta Takhasuska', 'الأطباء الاستشاريون', 'ስፔሻሊስት ሐኪሞች'), 
        icon: Stethoscope 
      },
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

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Specialist Doctors');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states for Doctor (Add / Edit / View)
  const [showDoctorFormModal, setShowDoctorFormModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<MedicalDoctor | null>(null);
  const [viewingDoctor, setViewingDoctor] = useState<MedicalDoctor | null>(null);

  // Modal states for Translator (Add / Edit / View)
  const [showTranslatorFormModal, setShowTranslatorFormModal] = useState(false);
  const [editingTranslator, setEditingTranslator] = useState<MedicalTranslator | null>(null);
  const [viewingTranslator, setViewingTranslator] = useState<MedicalTranslator | null>(null);

  // Side-by-Side Translation Workspace State
  const [selectedReportId, setSelectedReportId] = useState<string>(diagnosticReports[0]?.id || '');
  const selectedReport = useMemo(
    () => diagnosticReports.find(r => r.id === selectedReportId) || diagnosticReports[0] || null,
    [diagnosticReports, selectedReportId]
  );
  const [translatedDraft, setTranslatedDraft] = useState<string>(getReportTranslated(selectedReport));
  const [activeTranslatorId, setActiveTranslatorId] = useState<string>(
    selectedReport?.translatorId || translators[0]?.id || ''
  );

  // Add / Edit Doctor Form State
  const [docForm, setDocForm] = useState({
    fullName: '',
    specialty: 'Cardiology',
    subSpecialty: 'Interventional Cardiology',
    hospitalAffiliation: 'Acibadem Maslak Hospital, Istanbul',
    country: 'Turkey',
    licenseNumber: 'TR-MED-99201',
    digitalStampCode: 'STAMP-DOC-99201',
    email: '',
    phone: '+90 532 ',
    languages: 'Turkish, English',
    consultationFee: 150,
    experienceYears: 12,
    availability: 'Mon - Fri (09:00 - 17:00)',
    status: 'Available' as MedicalDoctor['status']
  });

  // Add / Edit Translator Form State
  const [transForm, setTransForm] = useState({
    fullName: '',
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

  const openNewDoctorModal = () => {
    setEditingDoctor(null);
    setDocForm({
      fullName: '',
      specialty: 'Cardiology',
      subSpecialty: 'Interventional Cardiology',
      hospitalAffiliation: 'Acibadem Maslak Hospital, Istanbul',
      country: 'Turkey',
      licenseNumber: 'TR-MED-99201',
      digitalStampCode: 'STAMP-DOC-99201',
      email: '',
      phone: '+90 532 ',
      languages: 'Turkish, English',
      consultationFee: 150,
      experienceYears: 12,
      availability: 'Mon - Fri (09:00 - 17:00)',
      status: 'Available'
    });
    setShowDoctorFormModal(true);
  };

  const openEditDoctorModal = (doc: MedicalDoctor) => {
    setEditingDoctor(doc);
    setDocForm({
      fullName: getDocName(doc),
      specialty: doc.specialty || 'Cardiology',
      subSpecialty: doc.subSpecialty || doc.specialty || '',
      hospitalAffiliation: doc.hospitalAffiliation || '',
      country: doc.country || 'Turkey',
      licenseNumber: doc.licenseNumber || '',
      digitalStampCode: doc.digitalStampCode || 'STAMP-MB-VERIFIED',
      email: doc.email || '',
      phone: doc.phone || '',
      languages: (doc.languages || []).join(', '),
      consultationFee: doc.consultationFee ?? 150,
      experienceYears: doc.experienceYears ?? 12,
      availability: doc.availability || 'Mon - Fri (09:00 - 17:00)',
      status: doc.status || 'Available'
    });
    setShowDoctorFormModal(true);
  };

  const openNewTranslatorModal = () => {
    setEditingTranslator(null);
    setTransForm({
      fullName: '',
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

  const openEditTranslatorModal = (tr: MedicalTranslator) => {
    setEditingTranslator(tr);
    setTransForm({
      fullName: getTransName(tr),
      certificationNumber: getTransCert(tr),
      certificationLevel: tr.certificationLevel || 'Certified Medical Interpreter (CMI)',
      languagePairs: (tr.languagePairs || []).join(', '),
      medicalDomains: (tr.medicalDomains || ['Cardiology', 'Oncology', 'Radiology']).join(', '),
      email: tr.email || '',
      phone: tr.phone || '',
      ratePerWord: tr.ratePerWord ?? 0.08,
      consultationRate: tr.consultationRate ?? tr.ratePerConsult ?? 45,
      completedTranslations: tr.completedTranslations ?? tr.completedCases ?? 18,
      status: tr.status || 'Available'
    });
    setShowTranslatorFormModal(true);
  };

  const handleSelectReportForTranslation = (repId: string) => {
    setSelectedReportId(repId);
    const found = diagnosticReports.find(r => r.id === repId);
    if (found) {
      setTranslatedDraft(getReportTranslated(found));
      setActiveTranslatorId(found.translatorId || translators[0]?.id || '');
    }
  };

  const handleSaveTranslation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    const tr = translators.find(t => t.id === activeTranslatorId);
    const trName = tr ? getTransName(tr) : 'Certified Interpreter';
    updateDiagnosticReport({
      ...selectedReport,
      translatedSummarySo: translatedDraft,
      translatedSummary: translatedDraft,
      translatorId: tr?.id,
      translatorName: trName,
      status: 'Translated & Verified'
    });
    addNotification({
      title: isSo ? 'Turjumaadda Caafimaadka Waa La Xaqiijiyay' : 'Medical Translation Verified & Saved',
      message: `Report ${selectedReport.reportCode} (${selectedReport.patientName}) translated by ${trName}.`,
      type: 'success'
    });
  };

  const handleSaveDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.fullName.trim()) return;

    if (editingDoctor) {
      const updatedDoc: MedicalDoctor = {
        ...editingDoctor,
        fullName: docForm.fullName,
        specialty: docForm.specialty,
        subSpecialty: docForm.subSpecialty,
        hospitalAffiliation: docForm.hospitalAffiliation,
        country: docForm.country,
        licenseNumber: docForm.licenseNumber,
        digitalStampCode: docForm.digitalStampCode,
        email: docForm.email,
        phone: docForm.phone,
        languages: docForm.languages.split(',').map(s => s.trim()).filter(Boolean),
        consultationFee: Number(docForm.consultationFee),
        experienceYears: Number(docForm.experienceYears),
        availability: docForm.availability,
        status: docForm.status
      };
      updateDoctor(updatedDoc);
      if (viewingDoctor?.id === updatedDoc.id) {
        setViewingDoctor(updatedDoc);
      }
      setShowDoctorFormModal(false);
      setEditingDoctor(null);
      addNotification({
        title: isSo ? 'Xogta Dhakhtarka Waa La Cusboonaysiiyay' : 'Specialist Doctor Updated',
        message: `${updatedDoc.fullName} (${updatedDoc.specialty}) profile updated.`,
        type: 'success'
      });
    } else {
      const nextNum = doctors.length + 205;
      const newDoc: MedicalDoctor = {
        id: `DOC-${nextNum}`,
        doctorCode: `DR-MB-${nextNum}`,
        fullName: docForm.fullName,
        specialty: docForm.specialty,
        subSpecialty: docForm.subSpecialty,
        hospitalAffiliation: docForm.hospitalAffiliation,
        country: docForm.country,
        licenseNumber: docForm.licenseNumber,
        digitalStampCode: docForm.digitalStampCode,
        email: docForm.email,
        phone: docForm.phone,
        languages: docForm.languages.split(',').map(s => s.trim()).filter(Boolean),
        consultationFee: Number(docForm.consultationFee),
        experienceYears: Number(docForm.experienceYears),
        availability: docForm.availability,
        status: docForm.status,
        activeCasesCount: 0,
        rating: 4.9,
        avatarUrl: getInitialsAvatar(docForm.fullName)
      };
      addDoctor(newDoc);
      setShowDoctorFormModal(false);
      addNotification({
        title: isSo ? 'Dhakhtar Cusub Waa Lagu Daray' : 'Specialist Doctor Added',
        message: `${newDoc.fullName} (${newDoc.specialty}) registered to Medi-Bridge Board.`,
        type: 'success'
      });
    }
  };

  const handleSaveTranslator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transForm.fullName.trim()) return;

    if (editingTranslator) {
      const updatedTr: MedicalTranslator = {
        ...editingTranslator,
        fullName: transForm.fullName,
        certificationNumber: transForm.certificationNumber,
        certificationLevel: transForm.certificationLevel,
        languagePairs: transForm.languagePairs.split(',').map(s => s.trim()).filter(Boolean),
        medicalDomains: transForm.medicalDomains.split(',').map(s => s.trim()).filter(Boolean),
        email: transForm.email,
        phone: transForm.phone,
        ratePerWord: Number(transForm.ratePerWord),
        consultationRate: Number(transForm.consultationRate),
        completedTranslations: Number(transForm.completedTranslations),
        status: transForm.status
      };
      updateTranslator(updatedTr);
      if (viewingTranslator?.id === updatedTr.id) {
        setViewingTranslator(updatedTr);
      }
      setShowTranslatorFormModal(false);
      setEditingTranslator(null);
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
        fullName: transForm.fullName,
        certificationNumber: transForm.certificationNumber,
        certificationLevel: transForm.certificationLevel,
        languagePairs: transForm.languagePairs.split(',').map(s => s.trim()).filter(Boolean),
        medicalDomains: transForm.medicalDomains.split(',').map(s => s.trim()).filter(Boolean),
        email: transForm.email,
        phone: transForm.phone,
        ratePerWord: Number(transForm.ratePerWord),
        consultationRate: Number(transForm.consultationRate),
        completedTranslations: Number(transForm.completedTranslations),
        status: transForm.status,
        avatarUrl: getInitialsAvatar(transForm.fullName)
      };
      addTranslator(newTr);
      setShowTranslatorFormModal(false);
      addNotification({
        title: isSo ? 'Turjubaan Caafimaad Waa Lagu Daray' : 'Medical Interpreter Added',
        message: `${newTr.fullName} (${newTr.certificationNumber}) added to registry.`,
        type: 'success'
      });
    }
  };

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return doctors.filter(
      d =>
        !q ||
        getDocName(d).toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.hospitalAffiliation.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q)
    );
  }, [doctors, searchQuery]);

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

  // Helper to get doctor's linked patients, appointments, and reports
  const getDoctorRecords = (doc: MedicalDoctor) => {
    const docName = getDocName(doc);
    const docPatients = (patients || []).filter(
      p => p.assignedDoctorId === doc.id
    );
    const docAppointments = (appointments || []).filter(
      a => a.doctorId === doc.id || a.doctorName === docName
    );
    const docReports = (diagnosticReports || []).filter(
      r => r.orderingDoctorId === doc.id || r.orderingDoctorName === docName
    );
    const resolvedCases = docPatients.filter(p => p.caseStatus === 'Completed').length +
      docAppointments.filter(a => a.status === 'Completed').length;
    return { docPatients, docAppointments, docReports, resolvedCases };
  };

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
                  'Specialist Medical Board & Certified Interpreters',
                  'Dhakhaatiirta Takhasuska & Turjubaannada Caafimaadka',
                  'الهيئة الطبية الاستشارية والمترجمون المعتمدون',
                  'የስፔሻሊስት ሐኪሞች ቦርድ እና የተረጋገጡ ተርጓሚዎች'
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

      {/* TAB 1: SPECIALIST DOCTORS */}
      {activeTab === 'Specialist Doctors' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isSo ? 'Raadi dhakhtar, takhasus, cisbitaal ama waddan...' : 'Search specialist doctor by name, specialty, hospital, or country...'}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            {perms.write && (
              <button
                onClick={openNewDoctorModal}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
              >
                <Plus size={15} />
                <span>{isSo ? 'Ku Dar Dhakhtar Takhasus' : 'Add Specialist Doctor'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDoctors.map(doc => {
              const docName = getDocName(doc);
              const { docPatients, docAppointments, resolvedCases } = getDoctorRecords(doc);
              return (
                <div
                  key={doc.id}
                  onClick={() => setViewingDoctor(doc)}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm hover:border-emerald-500/50 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3.5 sm:gap-4 group relative overflow-hidden"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <img
                          src={doc.avatarUrl || getInitialsAvatar(docName)}
                          alt={docName}
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 shadow-xs"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] sm:text-[11px] font-bold text-emerald-600 dark:text-emerald-400 truncate">
                              {doc.doctorCode}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                              {doc.specialty}
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate" title={docName}>
                            {docName}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{doc.subSpecialty || doc.specialty}</p>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold shrink-0 border ${
                          doc.status === 'Available' || doc.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </div>

                    <div className="mt-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 min-w-0">
                        <Building2 size={13} className="text-blue-500 shrink-0" />
                        <span className="font-semibold text-[11px] sm:text-xs truncate" title={`${doc.hospitalAffiliation} (${doc.country})`}>
                          {doc.hospitalAffiliation} ({doc.country})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 min-w-0">
                        <Globe size={13} className="text-purple-500 shrink-0" />
                        <span className="text-[11px] sm:text-xs truncate">{isSo ? 'Luuqadaha:' : 'Languages:'} {(doc.languages || []).join(', ')}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 min-w-0">
                        <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
                        <span className="font-mono text-[10px] sm:text-[11px] truncate">Stamp: {doc.digitalStampCode || 'STAMP-MB-VERIFIED'}</span>
                      </div>
                    </div>

                    {/* Case & Patient Summary Pills */}
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-[10px] sm:text-[11px]">
                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                        <div className="font-black text-slate-900 dark:text-white text-xs sm:text-sm tabular-nums">{docPatients.length}</div>
                        <div className="text-slate-500 truncate">{isSo ? 'Bukaanno' : 'Patients'}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                        <div className="font-black text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm tabular-nums">
                          {resolvedCases || (doc.activeCasesCount ?? 3)}
                        </div>
                        <div className="text-emerald-700 dark:text-emerald-300 truncate">{isSo ? 'Kiis Xalliyay' : 'Resolved'}</div>
                      </div>
                      <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <div className="font-black text-blue-600 dark:text-blue-400 text-xs sm:text-sm tabular-nums">{docAppointments.length}</div>
                        <div className="text-blue-700 dark:text-blue-300 truncate">{isSo ? 'Ballamo' : 'Consults'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Fee + View / Edit / Delete Actions */}
                  <div
                    className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                    onClick={e => e.stopPropagation()}
                  >
                    <div>
                      <span className="text-slate-400 text-[11px]">{isSo ? 'Fee:' : 'Fee:'} </span>
                      <span className="font-mono font-black text-slate-900 dark:text-white text-xs sm:text-sm">${doc.consultationFee}</span>
                    </div>
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingDoctor(doc)}
                        title={isSo ? 'Eeg Xogta Dhakhtarka, Bukaannada & Kiisaska' : 'View Full Doctor Profile, Patients & Resolved Cases'}
                        className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600 hover:text-white dark:bg-emerald-500/15 dark:text-emerald-400 dark:hover:bg-emerald-600 dark:hover:text-white active:scale-95 transition-all cursor-pointer"
                      >
                        <Eye size={13} />
                        <span>{isSo ? 'Eeg Profile-ka' : 'View'}</span>
                      </button>
                      {perms.update && (
                        <button
                          type="button"
                          onClick={() => openEditDoctorModal(doc)}
                          title={isSo ? 'Wax ka beddel Dhakhtarka' : 'Edit Specialist Doctor'}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                      )}
                      {perms.write && (
                        <button
                          type="button"
                          onClick={() => deleteDoctor(doc.id)}
                          title={isSo ? 'Tirtir' : 'Delete Specialist'}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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

      {/* TAB 2: MEDICAL TRANSLATORS */}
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

      {/* TAB 3: SIDE-BY-SIDE BILINGUAL MEDICAL TRANSLATION WORKSPACE */}
      {activeTab === 'Translation Workspace' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold uppercase text-slate-500">
                {isSo ? 'Dooro Warbixinta Shaybaarka / Raajada:' : 'Select Clinical / Diagnostic Dossier:'}
              </label>
              <select
                value={selectedReport?.id || ''}
                onChange={e => handleSelectReportForTranslation(e.target.value)}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {diagnosticReports.map(rep => (
                  <option key={rep.id} value={rep.id}>
                    {rep.reportCode} — {rep.patientName} ({rep.testTitle})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <label className="text-xs font-bold uppercase text-slate-500">
                {isSo ? 'Turjubaanka Masuulka Ah:' : 'Certifying Interpreter:'}
              </label>
              <select
                value={activeTranslatorId}
                onChange={e => setActiveTranslatorId(e.target.value)}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {translators.map(tr => (
                  <option key={tr.id} value={tr.id}>
                    {getTransName(tr)} ({getTransCert(tr)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedReport && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* LEFT PANE: ORIGINAL CLINICAL & DIAGNOSTIC UPLOAD */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <span className="text-[11px] font-mono font-bold uppercase text-blue-600 dark:text-blue-400">
                      SOURCE MEDICAL RECORD (ENGLISH / TURKISH CLINICAL REPORT)
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                      {selectedReport.testTitle}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {selectedReport.category}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <div className="font-bold uppercase text-slate-400 mb-1">Clinical Indication</div>
                    <p className="text-slate-800 dark:text-slate-200 font-medium">
                      {selectedReport.clinicalIndication || selectedReport.clinicalSummary}
                    </p>
                  </div>

                  {selectedReport.radiologyFindings && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                      <div className="font-bold uppercase text-slate-400 mb-1">Imaging / Laboratory Findings</div>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{selectedReport.radiologyFindings}</p>
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <div className="font-bold uppercase text-blue-600 dark:text-blue-400 mb-1">
                      Specialist Conclusion Diagnosis
                    </div>
                    <p className="text-slate-900 dark:text-white font-bold leading-relaxed">
                      {selectedReport.conclusionDiagnosis}
                    </p>
                  </div>
                </div>
              </div>

              {/* RIGHT PANE: TRANSLATED SOMALI / PATIENT-READY EDITOR */}
              <form
                onSubmit={handleSaveTranslation}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div>
                      <span className="text-[11px] font-mono font-bold uppercase text-purple-600 dark:text-purple-400">
                        TARGET TRANSLATION (AF-SOOMAALI / BILINGUAL PATIENT REPORT)
                      </span>
                      <h3 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                        {isSo ? 'Qoraalka Turjumaadda Rasmiga Ah ee Bukaanka' : 'Certified Bilingual Medical Translation Editor'}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {selectedReport.status}
                    </span>
                  </div>

                  <textarea
                    rows={10}
                    required
                    value={translatedDraft}
                    onChange={e => setTranslatedDraft(e.target.value)}
                    placeholder="Ku qor halkan turjumaadda rasmiga ah ee jawaabta baadhitaanka bukaanka si ay u fahmaan bukaanka iyo qoyskiisa..."
                    className="w-full p-4 text-sm leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500">
                    Immutable Version History • Verified by CMI Stamp
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm"
                  >
                    {isSo ? 'Xaqiiji & Keydi Turjumaadda' : 'Certify & Save Translation'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* MODAL: COMPREHENSIVE SPECIALIST DOCTOR DOSSIER VIEW */}
      {viewingDoctor && (() => {
        const docName = getDocName(viewingDoctor);
        const { docPatients, docAppointments, docReports, resolvedCases } = getDoctorRecords(viewingDoctor);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
            onClick={() => setViewingDoctor(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Top Executive Doctor Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-4 sm:p-6 rounded-t-2xl border-b border-slate-800">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pr-10 sm:pr-0">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                    <img
                      src={viewingDoctor.avatarUrl || getInitialsAvatar(docName)}
                      alt={docName}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-emerald-400/40 shadow-lg shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 font-mono text-[11px] sm:text-xs font-bold text-emerald-300">
                          {viewingDoctor.doctorCode}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[11px] sm:text-xs font-bold">
                          {viewingDoctor.specialty}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/10 text-emerald-300 text-[11px] sm:text-xs font-bold">
                          {viewingDoctor.status}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[11px] sm:text-xs font-bold flex items-center gap-1">
                          <Star size={11} className="fill-amber-300" />
                          <span>{viewingDoctor.rating ?? 4.9}</span>
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white mt-1 sm:mt-1.5 break-words">{docName}</h3>
                      <p className="text-[11px] sm:text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>{viewingDoctor.subSpecialty || viewingDoctor.specialty}</span>
                        <span className="hidden sm:inline">•</span>
                        <span>{viewingDoctor.hospitalAffiliation} ({viewingDoctor.country})</span>
                        <span className="hidden sm:inline">•</span>
                        <span className="font-mono text-emerald-300 font-bold">
                          {isSo ? 'Khidmadda La-talinta:' : 'Consult Fee:'} ${viewingDoctor.consultationFee}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setViewingDoctor(null)}
                    className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                    title={isSo ? 'Xir' : 'Close'}
                  >
                    <X size={18} className="sm:w-5 sm:h-5" />
                  </button>
                </div>
              </div>

              {/* Body Content */}
              <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                {/* SECTION 1: CREDENTIALS, CONTACT & SCHEDULE */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3 flex items-center gap-2">
                    <ShieldCheck size={15} />
                    <span>{isSo ? '1. Xogta Guud, Rukhsadda Caafimaadka & Xiriirka Dhakhtarka' : '1. Medical Credentials, Affiliation & Contact Information'}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Rukhsadda & Shaambadda' : 'License & Digital Stamp'}</div>
                      <div className="font-mono font-bold text-slate-900 dark:text-white mt-1 text-xs sm:text-sm">
                        {viewingDoctor.licenseNumber || 'TR-MED-99201'}
                      </div>
                      <div className="font-mono text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
                        {viewingDoctor.digitalStampCode || 'STAMP-MB-VERIFIED'}
                      </div>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Cisbitaalka & Dalka' : 'Hospital & Country'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1 text-xs sm:text-sm truncate" title={viewingDoctor.hospitalAffiliation}>
                        {viewingDoctor.hospitalAffiliation}
                      </div>
                      <div className="text-blue-600 dark:text-blue-400 font-semibold mt-0.5 text-[11px] sm:text-xs">
                        {viewingDoctor.country} • {viewingDoctor.experienceYears ?? 14} {isSo ? 'Sano Khibrad' : 'Yrs Exp'}
                      </div>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Telefoonka & Email-ka' : 'Direct Contact'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-1.5 text-xs sm:text-sm">
                        <Phone size={12} className="text-emerald-500 shrink-0" />
                        <span>{viewingDoctor.phone || '+90 532 000 0000'}</span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5 truncate flex items-center gap-1 text-[11px] sm:text-xs">
                        <Mail size={11} className="shrink-0" />
                        <span className="truncate">{viewingDoctor.email || 'specialist@medibridge.org'}</span>
                      </div>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Luuqadaha & Saacadaha' : 'Languages & Availability'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1 text-xs sm:text-sm truncate">
                        {(viewingDoctor.languages || []).join(', ')}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1 text-[11px] sm:text-xs truncate">
                        <Clock size={11} className="text-amber-500 shrink-0" />
                        <span className="truncate">{viewingDoctor.availability || 'Mon - Fri (09:00 - 17:00)'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: CASE RESOLUTION METRICS */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                  <div className="p-3 sm:p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400 truncate">
                      {isSo ? 'Bukaannada' : 'Assigned Patients'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                      {docPatients.length}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400 truncate">
                      {isSo ? 'Kiis Xalliyay' : 'Cases Resolved'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                      {resolvedCases || (viewingDoctor.activeCasesCount ?? 3)}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400 truncate">
                      {isSo ? 'La-talinta SOAP' : 'SOAP Consults'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
                      {docAppointments.length}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase text-purple-600 dark:text-purple-400 truncate">
                      {isSo ? 'Shaybaarada' : 'Diagnostic Reports'}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 tabular-nums">
                      {docReports.length}
                    </div>
                  </div>
                </div>

                {/* SECTION 3: ASSIGNED PATIENTS & CASES HANDLED */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3 flex items-center gap-2">
                    <Users size={15} />
                    <span>{isSo ? '2. Bukaannada & Kiisaska Uu Gacanta Ku Hayo ama Xalliyay Dhakhtarku' : '2. Assigned Patients & Medical Cases Handled by Specialist'}</span>
                  </h4>
                  {docPatients.length === 0 ? (
                    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-center text-xs text-slate-400">
                      {isSo ? 'Weli bukaan toos ah looma qoondeyn dhakhtarkan.' : 'No patients currently assigned to this specialist doctor.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                      {docPatients.map(pat => (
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
                              <div className="font-mono text-[10px] sm:text-[11px] text-blue-600 dark:text-blue-400 truncate">
                                {pat.patientCode} • {pat.age} {isSo ? 'Jir' : 'Yrs'} ({pat.bloodGroup})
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
                                : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            }`}
                          >
                            {pat.caseStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* SECTION 4: SOAP CONSULTATIONS & VERIFIED DIAGNOSTIC REPORTS */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3 flex items-center gap-2">
                    <FileText size={15} />
                    <span>{isSo ? '3. Ballamaha La-talinta (SOAP) & Jawaabaha Shaybaarka ee Dhakhtarku Xaqiijiyay' : '3. Clinical SOAP Consultations & Verified Diagnostic Reports'}</span>
                  </h4>
                  {docAppointments.length === 0 && docReports.length === 0 ? (
                    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-center text-xs text-slate-400">
                      {isSo ? 'Majiraan ballamo SOAP ama baadhitaano shaybaar oo ku diiwaangashan dhakhtarkan.' : 'No clinical consultations or diagnostic reports logged for this specialist yet.'}
                    </div>
                  ) : (
                    <div className="space-y-2 sm:space-y-2.5 text-xs">
                      {docAppointments.map(apt => (
                        <div
                          key={apt.id}
                          className="p-3 sm:p-3.5 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-[11px] sm:text-xs">{apt.appointmentCode}</span>
                              <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{apt.patientName}</span>
                              {apt.icd10Code && (
                                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono text-[10px] font-bold">
                                  ICD-10: {apt.icd10Code}
                                </span>
                              )}
                            </div>
                            <div className="text-slate-600 dark:text-slate-300 mt-0.5 text-[11px] sm:text-xs line-clamp-2">
                              {apt.soapAssessment || apt.soapPlan || `${apt.type} (${apt.date} • ${apt.time})`}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0 self-start sm:self-center">
                            {apt.status}
                          </span>
                        </div>
                      ))}

                      {docReports.map(rep => (
                        <div
                          key={rep.id}
                          className="p-3 sm:p-3.5 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-[11px] sm:text-xs">{rep.reportCode}</span>
                              <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{rep.patientName}</span>
                              <span className="text-slate-500 text-[11px] sm:text-xs">— {rep.testTitle}</span>
                            </div>
                            <div className="text-slate-600 dark:text-slate-300 mt-0.5 text-[11px] sm:text-xs line-clamp-2">
                              <strong>{isSo ? 'Go\'aanka Caafimaad:' : 'Conclusion:'}</strong> {rep.conclusionDiagnosis}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 shrink-0 self-start sm:self-center">
                            {rep.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-800/50 rounded-b-2xl border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="text-[11px] sm:text-xs text-slate-500 font-mono truncate">
                  {viewingDoctor.digitalStampCode || 'STAMP-MB-VERIFIED'} • {viewingDoctor.licenseNumber}
                </div>
                <div className="flex items-center justify-end gap-2">
                  {perms.update && (
                    <button
                      onClick={() => {
                        const d = viewingDoctor;
                        setViewingDoctor(null);
                        openEditDoctorModal(d);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/20 transition-colors cursor-pointer flex-1 sm:flex-none"
                    >
                      <Edit3 size={14} />
                      <span>{isSo ? 'Wax ka beddel' : 'Edit Profile'}</span>
                    </button>
                  )}
                  <button
                    onClick={() => setViewingDoctor(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer flex-1 sm:flex-none"
                  >
                    {isSo ? 'Xir' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: COMPREHENSIVE MEDICAL TRANSLATOR DOSSIER VIEW */}
      {viewingTranslator && (() => {
        const trName = getTransName(viewingTranslator);
        const trCert = getTransCert(viewingTranslator);
        const { trPatients, trAppointments, trReports, resolvedCases } = getTranslatorRecords(viewingTranslator);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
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
      })()}

      {/* MODAL: ADD OR EDIT DOCTOR */}
      {showDoctorFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {editingDoctor
                  ? (isSo ? 'Wax ka beddel Xogta Dhakhtarka' : 'Edit Specialist Doctor Profile')
                  : (isSo ? 'Ku Dar Dhakhtar Takhasus Cusub' : 'Register New Specialist Doctor')}
              </h3>
              <button
                onClick={() => {
                  setShowDoctorFormModal(false);
                  setEditingDoctor(null);
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDoctor} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Magaca Dhakhtarka oo Dhamaystiran *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={docForm.fullName}
                  onChange={e => setDocForm({ ...docForm, fullName: e.target.value })}
                  placeholder="Prof. Dr. Ahmet Yilmaz"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Qaybta Takhasuska *' : 'Specialty *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={docForm.specialty}
                    onChange={e => setDocForm({ ...docForm, specialty: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Takhasuska Gaarka ah' : 'Sub-Specialty'}
                  </label>
                  <input
                    type="text"
                    value={docForm.subSpecialty}
                    onChange={e => setDocForm({ ...docForm, subSpecialty: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Cisbitaalka Uu Ka Hawlgalo' : 'Hospital Affiliation'}
                  </label>
                  <input
                    type="text"
                    value={docForm.hospitalAffiliation}
                    onChange={e => setDocForm({ ...docForm, hospitalAffiliation: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Dalka' : 'Country'}
                  </label>
                  <input
                    type="text"
                    value={docForm.country}
                    onChange={e => setDocForm({ ...docForm, country: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Lambarka Rukhsadda (License)' : 'Medical License Number'}
                  </label>
                  <input
                    type="text"
                    value={docForm.licenseNumber}
                    onChange={e => setDocForm({ ...docForm, licenseNumber: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Shaambadda Dhakhtarka' : 'Digital Stamp Code'}
                  </label>
                  <input
                    type="text"
                    value={docForm.digitalStampCode}
                    onChange={e => setDocForm({ ...docForm, digitalStampCode: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Telefoonka' : 'Phone Number'}
                  </label>
                  <input
                    type="text"
                    value={docForm.phone}
                    onChange={e => setDocForm({ ...docForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Email-ka' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    value={docForm.email}
                    onChange={e => setDocForm({ ...docForm, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Khidmadda ($)' : 'Consult Fee ($)'}
                  </label>
                  <input
                    type="number"
                    value={docForm.consultationFee}
                    onChange={e => setDocForm({ ...docForm, consultationFee: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Khibradda (Sano)' : 'Experience (Yrs)'}
                  </label>
                  <input
                    type="number"
                    value={docForm.experienceYears}
                    onChange={e => setDocForm({ ...docForm, experienceYears: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Xaaladda' : 'Status'}
                  </label>
                  <select
                    value={docForm.status}
                    onChange={e => setDocForm({ ...docForm, status: e.target.value as MedicalDoctor['status'] })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Available">Available</option>
                    <option value="In Consultation">In Consultation</option>
                    <option value="In Surgery / Busy">In Surgery / Busy</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Luuqadaha' : 'Spoken Languages'}
                  </label>
                  <input
                    type="text"
                    value={docForm.languages}
                    onChange={e => setDocForm({ ...docForm, languages: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Saacadaha Shaqada' : 'Availability'}
                  </label>
                  <input
                    type="text"
                    value={docForm.availability}
                    onChange={e => setDocForm({ ...docForm, availability: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowDoctorFormModal(false);
                    setEditingDoctor(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {isSo ? 'Jooji' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                >
                  {editingDoctor
                    ? (isSo ? 'Keydi Isbeddelka' : 'Save Changes')
                    : (isSo ? 'Keydi Dhakhtarka' : 'Save Specialist')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD OR EDIT TRANSLATOR */}
      {showTranslatorFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {editingTranslator
                  ? (isSo ? 'Wax ka beddel Xogta Turjubaanka' : 'Edit Medical Interpreter Profile')
                  : (isSo ? 'Ku Dar Turjubaan Caafimaad Cusub' : 'Register Certified Medical Interpreter')}
              </h3>
              <button
                onClick={() => {
                  setShowTranslatorFormModal(false);
                  setEditingTranslator(null);
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveTranslator} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Magaca Turjubaanka oo Dhamaystiran *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={transForm.fullName}
                  onChange={e => setTransForm({ ...transForm, fullName: e.target.value })}
                  placeholder="Ustaad Sharmaarke Cabdi"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Lambarka Shahaadada (CMI)' : 'CMI License Number'}
                  </label>
                  <input
                    type="text"
                    value={transForm.certificationNumber}
                    onChange={e => setTransForm({ ...transForm, certificationNumber: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Heerka Shahaadada' : 'Certification Level'}
                  </label>
                  <input
                    type="text"
                    value={transForm.certificationLevel}
                    onChange={e => setTransForm({ ...transForm, certificationLevel: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Lammaanaha Luuqadaha (ku kala saar hakad)' : 'Language Pairs (comma-separated)'}
                </label>
                <input
                  type="text"
                  value={transForm.languagePairs}
                  onChange={e => setTransForm({ ...transForm, languagePairs: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Qaybaha Caafimaadka (Medical Domains)' : 'Specialized Medical Domains'}
                </label>
                <input
                  type="text"
                  value={transForm.medicalDomains}
                  onChange={e => setTransForm({ ...transForm, medicalDomains: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Telefoonka' : 'Phone Number'}
                  </label>
                  <input
                    type="text"
                    value={transForm.phone}
                    onChange={e => setTransForm({ ...transForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Email-ka' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    value={transForm.email}
                    onChange={e => setTransForm({ ...transForm, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Khidmadda Ballanta ($)' : 'Consult Rate ($)'}
                  </label>
                  <input
                    type="number"
                    value={transForm.consultationRate}
                    onChange={e => setTransForm({ ...transForm, consultationRate: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Qiimaha Ereyga ($)' : 'Rate / Word ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={transForm.ratePerWord}
                    onChange={e => setTransForm({ ...transForm, ratePerWord: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Xaaladda' : 'Status'}
                  </label>
                  <select
                    value={transForm.status}
                    onChange={e => setTransForm({ ...transForm, status: e.target.value as MedicalTranslator['status'] })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Available">Available</option>
                    <option value="In Live Consult">In Live Consult</option>
                    <option value="Translating Dossier">Translating Dossier</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowTranslatorFormModal(false);
                    setEditingTranslator(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {isSo ? 'Jooji' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                >
                  {editingTranslator
                    ? (isSo ? 'Keydi Isbeddelka' : 'Save Changes')
                    : (isSo ? 'Keydi Turjubaanka' : 'Save Interpreter')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
