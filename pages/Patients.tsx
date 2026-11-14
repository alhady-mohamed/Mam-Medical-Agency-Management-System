import React, { useState, useMemo } from 'react';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Stethoscope,
  Languages,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Phone,
  MapPin,
  HeartPulse,
  ShieldCheck,
  Edit3,
  Trash2,
  Eye,
  ArrowRight,
  Plane,
  Activity,
  X,
  Building2,
  Calendar,
  CreditCard,
  Wifi,
  WifiOff,
  CloudUpload,
  RefreshCw,
  Database,
  ArrowLeft,
  Printer,
  Check
} from 'lucide-react';
import { useData } from '../services/dataService';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Patient, CaseStatus, TriagePriority } from '../types';
import { getInitialsAvatar } from '../constants';

const CASE_STATUSES: CaseStatus[] = [
  'Pending Triage',
  'Assigned',
  'In Translation',
  'Under Medical Review',
  'Consultation Scheduled',
  'Completed',
  'Archived'
];

const SPECIALTIES = [
  'Cardiology & Cardiac Surgery',
  'Neurology & Spine Surgery',
  'Oncology & Surgical Oncology',
  'Nephrology & Urology',
  'Orthopedics & Sports Medicine',
  'Internal Medicine',
  'Pediatrics',
  'Gastroenterology',
  'Ophthalmology'
];

const LANGUAGE_PAIRS = [
  'Somali <-> Turkish',
  'Somali <-> English',
  'Arabic <-> English',
  'Somali <-> Arabic',
  'Amharic <-> English'
];

const getPatName = (p: Patient) => p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Patient';
const getDocName = (d?: { fullName?: string; title?: string; firstName?: string; lastName?: string } | null) =>
  d ? (d.fullName || `${d.title || ''} ${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Specialist Doctor') : '';
const getTransName = (t?: { fullName?: string; firstName?: string; lastName?: string } | null) =>
  t ? (t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter') : '';
const getPatComplaint = (p: Patient) => p.chiefComplaint || p.primaryCondition || 'Clinical Evaluation';
const getPatSummary = (p: Patient) => p.clinicalSummary || p.medicalHistoryNotes || '';
const getPatSpecialty = (p: Patient) => p.requiredSpecialty || p.specialtyRequired || 'Internal Medicine';
const getPatLangPair = (p: Patient) => p.requiredLanguagePair || p.languagePairRequired || 'Somali <-> English';
const getPatPriority = (p: Patient): TriagePriority => p.priority || p.triagePriority || 'Routine';
const getPatCity = (p: Patient) => p.city || p.countryCity || 'Mogadishu';
const getPatDestination = (p: Patient) => p.destinationHospital || p.destinationCountry || 'Medi-Bridge Specialist Center';

export const Patients: React.FC = () => {
  const {
    patients,
    doctors,
    translators,
    appointments,
    diagnosticReports,
    addPatient,
    updatePatient,
    deletePatient,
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
        id: 'Patient Registry', 
        label: tr('Patient Registry', 'Diiwaanka Bukaannada', 'سجل المرضى', 'የታካሚዎች መዝገብ'), 
        icon: Users 
      },
      { 
        id: 'Case Triage & Assignment', 
        label: tr('Case Triage & Doctor Assignment', 'Kala-soocidda & U-qoondeynta', 'الفرز الطبي وتعيين الاستشاري', 'የህክምና ልየታ እና ሐኪም ምደባ'), 
        icon: Activity 
      },
      { 
        id: 'New Patient Intake', 
        label: tr('New Patient Registration', 'Diiwaan-gelin Bukaan Cusub', 'تسجيل مريض جديد', 'አዲስ ታካሚ ምዝገባ'), 
        icon: UserPlus 
      }
    ];
    return tabs.filter(tab => canAccessTab('patients', tab.id));
  }, [canAccessTab, lang]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Patient Registry');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');

  // Clinician Offline Synchronization State
  const { isOnline } = useOnlineStatus();
  const {
    queue: offlineQueue,
    pendingCount,
    isSyncing: isOfflineSyncing,
    triggerSync,
    dismiss: dismissOfflineItem,
    clear: clearOfflineQueue
  } = useOfflineSync();
  const [isOfflineModalOpen, setIsOfflineModalOpen] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [triagePatient, setTriagePatient] = useState<Patient | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

  // Triage assignment state
  const [assignDoctorId, setAssignDoctorId] = useState('');
  const [assignTranslatorId, setAssignTranslatorId] = useState('');
  const [assignStatus, setAssignStatus] = useState<CaseStatus>('Assigned');
  const [assignPriority, setAssignPriority] = useState<TriagePriority>('Urgent');
  const [assignHospital, setAssignHospital] = useState('');
  const [triageNotes, setTriageNotes] = useState('');

  // New / Edit Patient form state
  const [formData, setFormData] = useState({
    fullName: '',
    age: 35,
    gender: 'Male' as 'Male' | 'Female',
    bloodGroup: 'O+',
    phone: '+252 61 ',
    email: '',
    emergencyContactName: '',
    emergencyContactPhone: '+252 61 ',
    nationality: 'Somali',
    city: 'Mogadishu',
    passportNumber: '',
    primaryLanguage: 'Somali',
    requiredLanguagePair: 'Somali <-> Turkish',
    chiefComplaint: '',
    clinicalSummary: '',
    vitalSignsSummary: 'BP 120/80 mmHg, HR 76 bpm, SpO2 98%, Temp 36.8°C',
    allergies: 'None Known',
    chronicConditions: 'None',
    requiredSpecialty: 'Cardiology & Cardiac Surgery',
    priority: 'Routine' as TriagePriority,
    destinationHospital: 'Acibadem Maslak Hospital, Istanbul',
    destinationCountry: 'Turkey',
    totalBilled: 350,
    totalPaid: 350
  });

  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      const q = searchQuery.toLowerCase();
      const name = getPatName(p).toLowerCase();
      const complaint = getPatComplaint(p).toLowerCase();
      const specialty = getPatSpecialty(p);
      const prio = getPatPriority(p);
      const matchesSearch =
        !q ||
        name.includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        complaint.includes(q) ||
        (p.passportNumber || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || p.caseStatus === statusFilter;
      const matchesSpecialty = specialtyFilter === 'All' || specialty === specialtyFilter;
      const matchesPriority = priorityFilter === 'All' || prio === priorityFilter || (priorityFilter === 'Emergency' && prio === 'Critical / Emergency');
      return matchesSearch && matchesStatus && matchesSpecialty && matchesPriority;
    });
  }, [patients, searchQuery, statusFilter, specialtyFilter, priorityFilter]);

  const getPriorityBadge = (priority?: TriagePriority) => {
    switch (priority) {
      case 'Emergency':
      case 'Critical / Emergency':
        return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">EMERGENCY</span>;
      case 'Urgent':
      case 'Priority':
        return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">{priority.toUpperCase()}</span>;
      default:
        return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">ROUTINE</span>;
    }
  };

  const getStatusBadge = (status: CaseStatus) => {
    const colorMap: Record<CaseStatus, string> = {
      'Pending Triage': 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      'Assigned': 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      'In Translation': 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      'Under Medical Review': 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      'Consultation Scheduled': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
      'Completed': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      'Archived': 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
    };
    return (
      <span className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${colorMap[status] || colorMap['Pending Triage']}`}>
        {status}
      </span>
    );
  };

  const openTriageModal = (patient: Patient) => {
    setSelectedPatient(null);
    setTriagePatient(patient);
    setAssignDoctorId(patient.assignedDoctorId || '');
    setAssignTranslatorId(patient.assignedTranslatorId || '');
    setAssignStatus(patient.caseStatus === 'Pending Triage' ? 'Assigned' : patient.caseStatus);
    setAssignPriority(getPatPriority(patient));
    setAssignHospital(getPatDestination(patient));
    setTriageNotes('');
  };

  const handleSaveTriage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!triagePatient) return;

    const existingSummary = getPatSummary(triagePatient);
    const trimmedNotes = triageNotes.trim();
    const mergedSummary = trimmedNotes
      ? existingSummary
        ? `${existingSummary}\n\n[Triage Note]: ${trimmedNotes}`
        : `[Triage Note]: ${trimmedNotes}`
      : existingSummary;

    const updated: Patient = {
      ...triagePatient,
      assignedDoctorId: assignDoctorId || undefined,
      assignedTranslatorId: assignTranslatorId || undefined,
      caseStatus: assignStatus,
      priority: assignPriority,
      triagePriority: assignPriority,
      destinationHospital: assignHospital,
      destinationCountry: assignHospital,
      clinicalSummary: mergedSummary || triagePatient.clinicalSummary,
      medicalHistoryNotes: mergedSummary || triagePatient.medicalHistoryNotes
    };
    updatePatient(updated);
    addNotification({
      title: isSo ? 'Kala-soocidda Bukaanka Waa La Xaqiijiyay' : 'Patient Triage Updated',
      message: `${getPatName(updated)} (${updated.patientCode}) -> ${updated.caseStatus}`,
      type: 'success'
    });
    setTriageNotes('');
    setTriagePatient(null);
  };

  const handleCreateOrUpdatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.chiefComplaint.trim()) return;

    const nameParts = formData.fullName.trim().split(' ');
    const firstName = nameParts[0] || formData.fullName;
    const lastName = nameParts.slice(1).join(' ') || '';

    if (editingPatient) {
      const updated: Patient = {
        ...editingPatient,
        ...formData,
        firstName,
        lastName,
        primaryCondition: formData.chiefComplaint,
        medicalHistoryNotes: formData.clinicalSummary,
        specialtyRequired: formData.requiredSpecialty,
        languagePairRequired: formData.requiredLanguagePair,
        triagePriority: formData.priority,
        countryCity: formData.city,
        isOfflineDraft: !isOnline
      };
      updatePatient(updated);
      addNotification({
        title: !isOnline
          ? (isSo ? 'Bukaanka Waa La Cusboonaysiiyay (Offline Vault)' : 'Patient Updated (Offline Vault)')
          : (isSo ? 'Xogta Bukaanka Waa La Cusboonaysiiyay' : 'Patient Dossier Updated'),
        message: !isOnline
          ? (isSo
            ? `${getPatName(updated)} (${updated.patientCode}) waxaa lagu keydiyay qalabkan. Waxaa si toos ah loogu sync-gareynayaa server-ka marka internet-ku soo laabto.`
            : `${getPatName(updated)} was queued in offline vault and will sync automatically upon reconnection.`)
          : `${getPatName(updated)} (${updated.patientCode})`,
        type: !isOnline ? 'warning' : 'success'
      });
      setEditingPatient(null);
      setActiveTab('Patient Registry');
      return;
    }

    const nextNum = patients.length + 105;
    const isDeviceOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const newPatient: Patient = {
      id: `PAT-${nextNum}`,
      patientCode: `MB-PAT-2026-0${nextNum}`,
      ...formData,
      firstName,
      lastName,
      primaryCondition: formData.chiefComplaint,
      medicalHistoryNotes: formData.clinicalSummary,
      specialtyRequired: formData.requiredSpecialty,
      languagePairRequired: formData.requiredLanguagePair,
      triagePriority: formData.priority,
      countryCity: formData.city,
      caseStatus: 'Pending Triage',
      registeredDate: new Date().toISOString().split('T')[0],
      registrationDate: new Date().toISOString().split('T')[0],
      avatarUrl: getInitialsAvatar(formData.fullName),
      isOfflineDraft: isDeviceOffline
    };
    addPatient(newPatient);
    addNotification({
      title: isDeviceOffline
        ? (isSo ? 'Bukaan Cusub (Offline La Duubay)' : 'New Patient Recorded (Offline Vault)')
        : (isSo ? 'Bukaan Cusub Waa La Diiwaan-geliyay' : 'New Patient Registered'),
      message: isDeviceOffline
        ? (isSo
          ? `${getPatName(newPatient)} (${newPatient.patientCode}) waxaa lagu keydiyay kaydka offline-ka. Waxaa si toos ah loogu sync-gareynayaa server-ka marka internet-ku soo laabto.`
          : `${getPatName(newPatient)} (${newPatient.patientCode}) queued in local vault. Will sync automatically upon connection restore.`)
        : `${getPatName(newPatient)} (${newPatient.patientCode}) added to Triage Queue.`,
      type: isDeviceOffline ? 'warning' : 'success'
    });
    setActiveTab('Patient Registry');
  };

  const startEditPatient = (p: Patient) => {
    setEditingPatient(p);
    setFormData({
      fullName: getPatName(p),
      age: p.age,
      gender: p.gender,
      bloodGroup: p.bloodGroup,
      phone: p.phone,
      email: p.email || '',
      emergencyContactName: p.emergencyContactName,
      emergencyContactPhone: p.emergencyContactPhone,
      nationality: p.nationality || 'Somali',
      city: getPatCity(p),
      passportNumber: p.passportNumber || '',
      primaryLanguage: p.primaryLanguage || 'Somali',
      requiredLanguagePair: getPatLangPair(p),
      chiefComplaint: getPatComplaint(p),
      clinicalSummary: getPatSummary(p),
      vitalSignsSummary: p.vitalSignsSummary || 'BP 120/80 mmHg, HR 75 bpm',
      allergies: p.allergies || 'None',
      chronicConditions: p.chronicConditions || 'None',
      requiredSpecialty: getPatSpecialty(p),
      priority: getPatPriority(p),
      destinationHospital: getPatDestination(p),
      destinationCountry: p.destinationCountry || 'Turkey',
      totalBilled: p.totalBilled || 350,
      totalPaid: p.totalPaid || 350
    });
    setActiveTab('New Patient Intake');
  };

  const perms = getTabPermissions('patients', activeTab);

  // KPI summary counts
  const emergencyCount = patients.filter(p => {
    const pr = getPatPriority(p);
    return pr === 'Emergency' || pr === 'Critical / Emergency' || pr === 'Urgent';
  }).length;
  const pendingTriageCount = patients.filter(p => p.caseStatus === 'Pending Triage' || p.caseStatus === 'In Translation').length;
  const underReviewCount = patients.filter(p => p.caseStatus === 'Under Medical Review' || p.caseStatus === 'Consultation Scheduled').length;
  const completedCount = patients.filter(p => p.caseStatus === 'Completed').length;

  const listViewVisible = !selectedPatient && !triagePatient;

  return (
    <div className="space-y-6" dir={isAr ? 'rtl' : 'ltr'}>
      {listViewVisible && (
        <>
      {/* Header Banner */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-900 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0 ring-2 sm:ring-4 ring-blue-500/10 mt-0.5 sm:mt-0">
              <HeartPulse size={22} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                  {tr('Clinical Triage Unit', 'Qaybta Kala-soocidda Bukaanka', 'وحدة الفرز الطبي السريري', 'የታካሚዎች ልየታ ክፍል')}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                  <ShieldCheck size={11} className="text-emerald-500" />
                  <span>PHI Protected</span>
                </span>
              </div>
              <h1 className="text-base sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
                {tr(
                  'Patient Registry & Triage',
                  'Diiwaanka & Kala-soocidda Bukaanka',
                  'سجل وفرز المرضى',
                  'የታካሚዎች መዝገብ እና ልየታ'
                )}
              </h1>
              <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
                {tr(
                  'Comprehensive management of patient intakes, clinical history review, specialist doctor allocation, and medical interpreter assignment.',
                  'Maamulka guud ee diiwaan-gelinta bukaanada, eegista taariikhda caafimaad, u-qoondeynta dhakhaatiirta takhasuska ah, iyo turjubaannada caafimaadka.',
                  'إدارة شاملة لتسجيل المرضى، تدقيق التاريخ الطبي، تعيين الأطباء الاستشاريين، وتخصيص المترجمين الطبيين المعتمدين.',
                  'የታካሚዎች ምዝገባ አስተዳደር፣ የህክምና ታሪክ ክትትል፣ የስፔሻሊስት ሐኪሞች ድልድል እና የህክምና ተርጓሚዎች ምደባ።'
                )}
              </p>
            </div>
          </div>
          <HeaderBannerImage badgeText={tr('Patient Triage', 'Kala-soocidda Bukaanka', 'الفرز الطبي', 'የታካሚ ልየታ')} />
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-slate-100/80 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-inner w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative z-10">
          {availableTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id !== 'New Patient Intake') setEditingPatient(null);
                  setActiveTab(tab.id);
                }}
                style={isActive ? { backgroundColor: theme.primaryColor || '#2563eb', boxShadow: `0 4px 14px ${(theme.primaryColor || '#2563eb')}40` } : {}}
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

      {/* KPI Strip - Ultra-responsive grid across mobile, tablet, laptop & desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {/* Card 1: Total Patients */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-start sm:items-center justify-between gap-3 min-w-0 group relative overflow-hidden">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Wadarta Bukaannada' : 'Total Patients'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1 font-mono tracking-tight tabular-nums">
              {patients.length}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse"></span>
              <span className="truncate">{isSo ? 'Galalka Firfircoon' : 'Active PHI Dossiers'}</span>
            </div>
          </div>
          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0 group-hover:scale-105 transition-transform">
            <Users size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 2: Emergency Cases */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-start sm:items-center justify-between gap-3 min-w-0 group relative overflow-hidden">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Xaaladaha Degdegga Ah' : 'Emergency Cases'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 mt-1 font-mono tracking-tight tabular-nums">
              {emergencyCount}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-rose-500 dark:text-rose-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
              <span className="truncate">{isSo ? 'Mudnaanta 1aad' : 'Immediate Priority'}</span>
            </div>
          </div>
          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0 group-hover:scale-105 transition-transform">
            <AlertTriangle size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 3: Triage & Translation */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-start sm:items-center justify-between gap-3 min-w-0 group relative overflow-hidden">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Kala-soocid & Turjumaad' : 'Triage & Translation'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono tracking-tight tabular-nums">
              {pendingTriageCount}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
              <span className="truncate">{isSo ? 'Diyaarinta Galalka' : 'Dossier Preparation'}</span>
            </div>
          </div>
          <div className="p-3.5 rounded-xl sm:rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0 group-hover:scale-105 transition-transform">
            <Languages size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 4: Medical Review / Completed */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-start sm:items-center justify-between gap-3 min-w-0 group relative overflow-hidden">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Dib-u-eegis & Dhammaystir' : 'Review & Completed'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono tracking-tight tabular-nums">
              {underReviewCount + completedCount}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
              <span className="truncate">{completedCount} {isSo ? 'La Dhammaystiray' : 'Discharged / Cleared'}</span>
            </div>
          </div>
          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-105 transition-transform">
            <CheckCircle2 size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>
      </div>

      {/* TAB 1: PATIENT REGISTRY */}
      {activeTab === 'Patient Registry' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Filters Toolbar */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  isSo
                    ? 'Raadi magaca bukaanka, koodhka MB-2025, telefoonka ama baasaboorka...'
                    : 'Search patient by name, MB-2025 ID, passport, phone or complaint...'
                }
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2 w-full lg:w-auto">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full lg:w-auto px-3 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all cursor-pointer"
              >
                <option value="All">{isSo ? 'Dhammaan Xaaladaha' : 'All Case Statuses'}</option>
                {CASE_STATUSES.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              <select
                value={specialtyFilter}
                onChange={e => setSpecialtyFilter(e.target.value)}
                className="w-full lg:w-auto px-3 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all cursor-pointer"
              >
                <option value="All">{isSo ? 'Dhammaan Takhasusyada' : 'All Specialties'}</option>
                {SPECIALTIES.map(sp => (
                  <option key={sp} value={sp}>{sp}</option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
                className="w-full lg:w-auto px-3 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all cursor-pointer"
              >
                <option value="All">{isSo ? 'Dhammaan Mudnaanta' : 'All Priorities'}</option>
                <option value="Emergency">Emergency</option>
                <option value="Urgent">Urgent</option>
                <option value="Routine">Routine</option>
              </select>

              {canAccessTab('patients', 'New Patient Intake') && (
                <button
                  onClick={() => {
                    setEditingPatient(null);
                    setActiveTab('New Patient Intake');
                  }}
                  className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-sm active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <UserPlus size={15} />
                  <span>{isSo ? 'Bukaan Cusub' : 'New Patient'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Concise General Identity Patient Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Bukaanka & Aqoonsiga' : 'Patient & ID'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Da\'da, Jinsiga & Dhiigga' : 'Age, Gender & Blood'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Telefoonka & Magaalada' : 'Phone & Location'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Qaybta Takhasuska' : 'Specialty Dept'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Xaaladda & Mudnaanta' : 'Case Status & Priority'}</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">{isSo ? 'Xogta & Ficil' : 'Dossier & Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredPatients.map(patient => {
                  return (
                    <tr
                      key={patient.id}
                      onClick={() => setSelectedPatient(patient)}
                      className="hover:bg-blue-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                    >
                      {/* Col 1: General Identity (Avatar, Full Name, Code) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <img
                            src={patient.avatarUrl || getInitialsAvatar(getPatName(patient))}
                            alt={getPatName(patient)}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors flex items-center gap-1.5 flex-wrap">
                              <span>{getPatName(patient)}</span>
                              {patient.isOfflineDraft && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 shadow-xs">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                  <span>{isSo ? 'Offline Draft' : 'Offline Draft'}</span>
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              {patient.patientCode}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Col 2: Basic Demographics (Age, Gender, Blood Group) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {patient.age} {isSo ? 'Jir' : 'Yrs'} • {patient.gender === 'Male' ? (isSo ? 'Lab' : 'Male') : (isSo ? 'Dheddig' : 'Female')}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-[11px] border border-rose-500/20">
                            {patient.bloodGroup}
                          </span>
                        </div>
                      </td>

                      {/* Col 3: Contact Phone & City */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Phone size={12} className="text-slate-400 shrink-0" />
                          <span>{patient.phone}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin size={11} className="text-slate-400 shrink-0" />
                          <span>{getPatCity(patient)}</span>
                        </div>
                      </td>

                      {/* Col 4: Concise Specialty Department */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 text-xs font-semibold">
                          <Stethoscope size={12} className="shrink-0" />
                          <span>{getPatSpecialty(patient)}</span>
                        </span>
                      </td>

                      {/* Col 5: Case Status & Priority */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {getStatusBadge(patient.caseStatus)}
                          {getPriorityBadge(getPatPriority(patient))}
                        </div>
                      </td>

                      {/* Col 6: View Full Dossier & Quick Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedPatient(patient)}
                            title={isSo ? 'Eeg Xogta Bukaanka oo Dhamaystiran' : 'View Complete Patient Dossier'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600/10 text-blue-600 hover:bg-blue-600 hover:text-white dark:bg-blue-500/15 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white transition-all"
                          >
                            <Eye size={14} />
                            <span>{isSo ? 'Eeg Xogta' : 'View'}</span>
                          </button>
                          {perms.update && (
                            <button
                              onClick={() => openTriageModal(patient)}
                              title={isSo ? 'Kala-sooc & U-qoondee Dhakhtar' : 'Triage & Assign Specialist'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Activity size={15} />
                            </button>
                          )}
                          {perms.update && (
                            <button
                              onClick={() => startEditPatient(patient)}
                              title={isSo ? 'Wax ka beddel' : 'Edit Patient'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Edit3 size={15} />
                            </button>
                          )}
                          {perms.write && (
                            <button
                              onClick={() => deletePatient(patient.id)}
                              title={isSo ? 'Tirtir' : 'Delete Record'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredPatients.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {isSo ? 'Ma jiro bukaan u dhigma raadintaada.' : 'No patient records match your filter criteria.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CASE TRIAGE & ASSIGNMENT PIPELINE */}
      {activeTab === 'Case Triage & Assignment' && (
        <div className="space-y-6">
          <div className="bg-blue-950 text-white p-5 rounded-2xl border border-blue-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black uppercase tracking-wider text-blue-300">
                {isSo ? 'Marinka Kala-soocidda & U-qoondeynta Kiisaska (Triage Pipeline)' : 'Enterprise Case Triage & Specialist Matching Pipeline'}
              </h3>
              <p className="text-xs text-blue-100/80 mt-1">
                Pending Triage → Assigned → In Translation → Under Medical Review → Consultation Scheduled → Completed
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {patients.map(patient => {
              const doc = doctors.find(d => d.id === patient.assignedDoctorId);
              const trans = translators.find(t => t.id === patient.assignedTranslatorId);
              return (
                <div
                  key={patient.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                            {patient.patientCode}
                          </span>
                          {patient.isOfflineDraft && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 shadow-xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                              <span>Offline Draft</span>
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                          {getPatName(patient)}
                        </h4>
                      </div>
                      {getPriorityBadge(getPatPriority(patient))}
                    </div>

                    <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1.5 text-xs">
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        {getPatSpecialty(patient)} — {getPatComplaint(patient)}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 line-clamp-2">
                        {getPatSummary(patient)}
                      </div>
                      {patient.vitalSignsSummary && (
                        <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 pt-1">
                          Vitals: {patient.vitalSignsSummary}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-400">{isSo ? 'Xaaladda Kiiska:' : 'Current Stage:'}</span>
                        {getStatusBadge(patient.caseStatus)}
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-400">{isSo ? 'Dhakhtarka:' : 'Specialist Doctor:'}</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {doc ? getDocName(doc) : (isSo ? 'Sugaya Dhakhtar' : 'Pending Assignment')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-400">{isSo ? 'Turjubaanka:' : 'Medical Interpreter:'}</span>
                        <span className="font-bold text-purple-600 dark:text-purple-400">
                          {trans ? getTransName(trans) : getPatLangPair(patient)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedPatient(patient)}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition-colors"
                    >
                      {isSo ? 'Dossier Buuxa' : 'View Dossier'}
                    </button>
                    <button
                      onClick={() => openTriageModal(patient)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                    >
                      <Activity size={14} />
                      <span>{isSo ? 'Maamul Kala-soocidda' : 'Assign & Advance Stage'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: NEW PATIENT INTAKE */}
      {activeTab === 'New Patient Intake' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                {editingPatient
                  ? (isSo ? `Wax ka beddel Bukaanka: ${editingPatient.fullName}` : `Update Patient Record: ${editingPatient.fullName}`)
                  : (isSo ? 'Foomka Diiwaan-gelinta Bukaanka Cusub (Clinical Intake)' : 'New Patient Clinical Intake & Referral Dossier')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSo
                  ? 'Buuxi xogta caafimaadka, calaamadaha muhiimka ah (Vitals), iyo luuqadda turjumaadda'
                  : 'Complete demographic details, baseline vital signs, required medical specialty, and language interpretation pair'}
              </p>
            </div>
          </div>

          {/* Offline Recording Notice for Clinicians */}
          {!isOnline && (
            <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0 mt-0.5">
                <WifiOff size={18} />
              </div>
              <div className="flex-1 text-xs">
                <div className="font-bold uppercase tracking-wider text-amber-900 dark:text-amber-100 flex items-center gap-2">
                  <span>{isSo ? 'Diiwaan-gelinta Internet La\'aanta (Offline Vault Active)' : 'Offline Clinical Recording Active'}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 text-[10px] font-black">
                    IndexedDB Device Vault
                  </span>
                </div>
                <p className="mt-1 text-amber-700 dark:text-amber-300 leading-relaxed">
                  {isSo
                    ? 'Internet-ku hadda waa go\'an yahay. Xogta bukaankan iyo calaamadaha nolosha (Vitals) waxaa si toos ah loogu keydinayaa kaydka offline-ka ee qalabkan. Isla marka xidhiidhka shabakaddu soo laabto, Service Worker-ka nidaamku wuxuu si toos ah ugu sync-gareynayaa database-ka dhexe.'
                    : 'Your device is currently offline. This patient intake record and vital signs will be safely stored in your browser\'s local offline vault (IndexedDB). When network connection is restored, the Service Worker will sync it automatically to the central database.'}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleCreateOrUpdatePatient} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Magaca Buuxa ee Bukaanka *' : 'Patient Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g., Xaaji Cabdikariim Maxamuud"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Da\'da' : 'Age'}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={120}
                    value={formData.age}
                    onChange={e => setFormData({ ...formData, age: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Jinsiga' : 'Gender'}
                  </label>
                  <select
                    value={formData.gender}
                    onChange={e => setFormData({ ...formData, gender: e.target.value as 'Male' | 'Female' })}
                    className="w-full px-2.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Dhiigga' : 'Blood'}
                  </label>
                  <select
                    value={formData.bloodGroup}
                    onChange={e => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-2.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Telefoonka Bukaanka *' : 'Patient Phone *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Lambarka Baasaboorka / Aqoonsiga' : 'Passport / National ID'}
                </label>
                <input
                  type="text"
                  value={formData.passportNumber}
                  onChange={e => setFormData({ ...formData, passportNumber: e.target.value })}
                  placeholder="SO-8839201"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Magaalada' : 'City / Origin'}
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={e => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Xiriirka Gurmadka (Qoyska)' : 'Emergency Family Representative'}
                </label>
                <input
                  type="text"
                  value={formData.emergencyContactName}
                  onChange={e => setFormData({ ...formData, emergencyContactName: e.target.value })}
                  placeholder="Name & Relationship"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Takhasuska Loo Baahan Yahay *' : 'Required Medical Specialty *'}
                </label>
                <select
                  value={formData.requiredSpecialty}
                  onChange={e => setFormData({ ...formData, requiredSpecialty: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {SPECIALTIES.map(sp => (
                    <option key={sp} value={sp}>{sp}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Luuqadda Turjumaadda *' : 'Required Language Interpretation Pair *'}
                </label>
                <select
                  value={formData.requiredLanguagePair}
                  onChange={e => setFormData({ ...formData, requiredLanguagePair: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {LANGUAGE_PAIRS.map(lp => (
                    <option key={lp} value={lp}>{lp}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Heerka Mudnaanta (Triage Priority)' : 'Clinical Triage Priority'}
                </label>
                <select
                  value={formData.priority}
                  onChange={e => setFormData({ ...formData, priority: e.target.value as TriagePriority })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Routine">Routine</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Emergency">Emergency</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Cabashada Ugu Weyn (Chief Complaint) *' : 'Chief Medical Complaint *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.chiefComplaint}
                  onChange={e => setFormData({ ...formData, chiefComplaint: e.target.value })}
                  placeholder="e.g., Severe retrosternal chest pain radiating to left arm"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Calaamadaha Nololeed (Baseline Vitals)' : 'Baseline Vital Signs'}
                </label>
                <input
                  type="text"
                  value={formData.vitalSignsSummary}
                  onChange={e => setFormData({ ...formData, vitalSignsSummary: e.target.value })}
                  placeholder="BP 130/85 mmHg, HR 82 bpm, SpO2 98%, Temp 36.7°C"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                {isSo ? 'Faahfaahinta Taariikhda Caafimaadka (Clinical Dossier Summary)' : 'Detailed Clinical History & Referral Summary'}
              </label>
              <textarea
                rows={3}
                value={formData.clinicalSummary}
                onChange={e => setFormData({ ...formData, clinicalSummary: e.target.value })}
                placeholder="Summarize imaging findings, prior interventions, comorbidities, and referral objectives..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Cisbitaalka Loo Gudbinayo' : 'Target Referral Hospital'}
                </label>
                <input
                  type="text"
                  value={formData.destinationHospital}
                  onChange={e => setFormData({ ...formData, destinationHospital: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Xasaasiyadda Daawada (Allergies)' : 'Known Allergies'}
                </label>
                <input
                  type="text"
                  value={formData.allergies}
                  onChange={e => setFormData({ ...formData, allergies: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Cudurrada Raaga (Chronic Conditions)' : 'Chronic Conditions'}
                </label>
                <input
                  type="text"
                  value={formData.chronicConditions}
                  onChange={e => setFormData({ ...formData, chronicConditions: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setEditingPatient(null);
                  setActiveTab('Patient Registry');
                }}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800"
              >
                {isSo ? 'Jooji' : 'Cancel'}
              </button>
              <button
                type="submit"
                className={`px-6 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition-all flex items-center gap-2 ${
                  !isOnline ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {!isOnline && <Database size={14} className="text-amber-200" />}
                <span>
                  {editingPatient
                    ? (!isOnline ? (isSo ? 'Keydi Isbeddelka (Offline Vault)' : 'Save to Offline Vault') : (isSo ? 'Keydi Isbeddelka Bukaanka' : 'Save Patient Updates'))
                    : (!isOnline ? (isSo ? 'Diiwaan-geli (Offline Queue)' : 'Record Patient (Offline Queue)') : (isSo ? 'Diiwaan-geli Bukaanka Cusub' : 'Register Patient & Queue for Triage'))}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
        </>
      )}

      {/* FULL PAGE VIEW: COMPREHENSIVE PATIENT DOSSIER */}
      {selectedPatient && !triagePatient && (() => {
        const assignedDoc = doctors.find(d => d.id === selectedPatient.assignedDoctorId);
        const assignedTrans = translators.find(tr => tr.id === selectedPatient.assignedTranslatorId);
        const patientAppointments = (appointments || []).filter(
          a => a.patientId === selectedPatient.id || a.patientName === getPatName(selectedPatient)
        );
        const patientReports = (diagnosticReports || []).filter(
          r => r.patientId === selectedPatient.id || r.patientCode === selectedPatient.patientCode
        );
        const totalBilled = selectedPatient.totalBilled ?? ((selectedPatient.consultationFee || 150) + (selectedPatient.translationFee || 60) + (selectedPatient.agencyFee || 100));
        const totalPaid = selectedPatient.totalPaid ?? 0;
        const balance = Math.max(0, totalBilled - totalPaid);

        return (
          <div className="space-y-6 animate-in fade-in duration-300 pb-10">
            {/* Top Page Breadcrumb & Quick Actions Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft size={15} className={isAr ? 'rotate-180' : ''} />
                  <span>{tr('Back to Patients', 'Ku noqo Bukaannada', 'العودة إلى المرضى', 'ወደ ታካሚዎች ተመለስ')}</span>
                </button>
                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 truncate">
                  <span>/</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {tr('Patient Dossier', 'Gal-caafimaadka Bukaanka', 'الملف الطبي للمريض', 'የታካሚ መዝገብ')}
                  </span>
                  <span>/</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{selectedPatient.patientCode}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Printer size={14} />
                  <span className="hidden sm:inline">{tr('Print Dossier', 'Daabac', 'طباعة', 'አትም')}</span>
                </button>
                {perms.update && (
                  <button
                    type="button"
                    onClick={() => {
                      const p = selectedPatient;
                      setSelectedPatient(null);
                      startEditPatient(p);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/20 transition-colors cursor-pointer"
                  >
                    <Edit3 size={14} />
                    <span>{tr('Edit Info', 'Wax ka beddel', 'تعديل البيانات', 'መረጃ አስተካክል')}</span>
                  </button>
                )}
                {perms.update && (
                  <button
                    type="button"
                    onClick={() => openTriageModal(selectedPatient)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-colors cursor-pointer"
                  >
                    <Activity size={14} />
                    <span>{tr('Assign Care Team', 'Kala-sooc & U-qoondee', 'تعيين الفريق الطبي', 'የህክምና ቡድን መድብ')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Executive Patient Header Card */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-5 sm:p-7 border-b border-slate-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <img
                      src={selectedPatient.avatarUrl || getInitialsAvatar(getPatName(selectedPatient))}
                      alt={getPatName(selectedPatient)}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-blue-400/40 shadow-lg shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/30 font-mono text-xs font-bold text-blue-300">
                          {selectedPatient.patientCode}
                        </span>
                        {getPriorityBadge(getPatPriority(selectedPatient))}
                        {getStatusBadge(selectedPatient.caseStatus)}
                        {selectedPatient.isOfflineDraft && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/30 text-amber-300 font-bold text-xs flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                            <span>{isSo ? 'Gal Offline ah' : 'Offline Draft'}</span>
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/30 text-rose-300 font-bold text-xs">
                          {isSo ? 'Dhiigga:' : 'Blood:'} {selectedPatient.bloodGroup}
                        </span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black text-white mt-2 break-words tracking-tight">
                        {getPatName(selectedPatient)}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{selectedPatient.age} {isSo ? 'Jir' : 'Yrs'}</span>
                        <span className="text-slate-500">•</span>
                        <span>{selectedPatient.gender === 'Male' ? (isSo ? 'Lab (Male)' : 'Male') : (isSo ? 'Dheddig (Female)' : 'Female')}</span>
                        <span className="text-slate-500">•</span>
                        <span>{isSo ? 'Baasaboorka:' : 'Passport / ID:'} <strong className="text-white font-mono">{selectedPatient.passportNumber || 'N/A'}</strong></span>
                        <span className="text-slate-500">•</span>
                        <span>{isSo ? 'Taariikhda:' : 'Registered:'} {selectedPatient.registrationDate || selectedPatient.registeredDate || '2026-03-01'}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Offline Warning Strip (if draft) */}
              {selectedPatient.isOfflineDraft && (
                <div className="bg-amber-500/10 border-b border-amber-500/20 p-3.5 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-medium">
                    <Database size={15} className="text-amber-600 shrink-0" />
                    <span>
                      {isSo
                        ? 'Bukaankan waxaa lagu diiwaan-geliyay qalabkan internet la\'aan. Wuxuu si toos ah ugu sync-garoobayaa server-ka marka la helo shabakad.'
                        : 'This patient record was logged on this device while offline. It will automatically synchronize with the central database when online.'}
                    </span>
                  </div>
                  {isOnline && (
                    <button
                      type="button"
                      onClick={async () => {
                        await triggerSync();
                        setSelectedPatient(prev => prev ? { ...prev, isOfflineDraft: false } : null);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 flex items-center justify-center gap-1.5 shadow-xs cursor-pointer self-start sm:self-auto"
                    >
                      <RefreshCw size={12} className={isOfflineSyncing ? 'animate-spin' : ''} />
                      <span>{isSo ? 'Sync Hadda' : 'Sync Now'}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Body Content: Structured 4-Section Full Page Dossier */}
              <div className="p-5 sm:p-7 space-y-7">
                {/* SECTION 1: PERSONAL IDENTITY, CONTACT & EMERGENCY REPRESENTATIVE */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3 flex items-center gap-2">
                    <Users size={15} />
                    <span>{isSo ? '1. Xogta Guud, Xiriirka & Wakiilka Qoyska Bukaanka' : '1. Personal Identity, Contact & Family Representative'}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Telefoonka & Email-ka' : 'Phone & Email'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-1.5 text-sm">
                        <Phone size={14} className="text-blue-500 shrink-0" />
                        <span>{selectedPatient.phone}</span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-1 truncate text-xs">
                        {selectedPatient.email || (isSo ? 'Email lama gelin' : 'No email on file')}
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Dhalashada & Magaalada' : 'Nationality & Location'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-1.5 text-sm">
                        <MapPin size={14} className="text-emerald-500 shrink-0" />
                        <span>{getPatCity(selectedPatient)}</span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-1 text-xs truncate">
                        {isSo ? 'Jinsiyadda:' : 'Nationality:'} {selectedPatient.nationality || 'Somali'}
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase">{isSo ? 'Luuqadda Bukaanka' : 'Language & Translation'}</div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-1.5 text-sm">
                        <Languages size={14} className="text-purple-500 shrink-0" />
                        <span>{selectedPatient.primaryLanguage || 'Somali'}</span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-1 text-xs truncate">
                        {getPatLangPair(selectedPatient)}
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/50">
                      <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase truncate">
                        {isSo ? 'Xiriirka Degdegga (Wakiilka)' : 'Emergency Representative'}
                      </div>
                      <div className="font-bold text-slate-900 dark:text-white mt-1.5 text-sm truncate">
                        {selectedPatient.emergencyContactName || (isSo ? 'Lama diiwaan-gelin' : 'Not specified')}
                      </div>
                      <div className="text-amber-700 dark:text-amber-300 font-mono mt-1 text-xs truncate">
                        {selectedPatient.emergencyContactPhone || '—'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: CLINICAL PRESENTATION, VITALS & MEDICAL ALERTS */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3 flex items-center gap-2">
                    <HeartPulse size={15} />
                    <span>{isSo ? '2. Xogta Caafimaadka, Cabashada & Calaamadaha Nolosha (Clinical Dossier)' : '2. Clinical Presentation, Vital Signs & Medical Alerts'}</span>
                  </h4>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    <div className="lg:col-span-2 p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase text-slate-400">
                          {isSo ? 'Cabashada Ugu Weyn & Taariikhda Xanuunka' : 'Chief Complaint & Clinical Summary'}
                        </span>
                        <span className="px-3 py-1 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 font-bold text-xs truncate">
                          {getPatSpecialty(selectedPatient)}
                        </span>
                      </div>
                      <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {getPatComplaint(selectedPatient)}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line bg-white dark:bg-slate-900/70 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                        {getPatSummary(selectedPatient) || (isSo ? 'Faahfaahin dheeri ah laguma darin.' : 'No extended clinical summary recorded.')}
                      </p>
                    </div>

                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-3.5">
                      <div>
                        <div className="text-[11px] font-bold uppercase text-slate-400">
                          {isSo ? 'Calaamadaha Nolosha (Vitals)' : 'Baseline Vital Signs'}
                        </div>
                        <div className="mt-1.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          {selectedPatient.vitalSignsSummary || 'BP: 120/80 | HR: 74 bpm | SpO2: 98%'}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700/70">
                        <div className="text-[11px] font-bold uppercase text-rose-500">
                          {isSo ? 'Xasaasiyadda Daawooyinka (Allergies)' : 'Known Allergies'}
                        </div>
                        <div className="font-bold text-rose-600 dark:text-rose-400 mt-1 text-xs sm:text-sm">
                          {selectedPatient.allergies || (isSo ? 'Majiro xasaasiyad la ogyahay' : 'None Reported')}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700/70">
                        <div className="text-[11px] font-bold uppercase text-slate-400">
                          {isSo ? 'Cudurrada Raaga (Chronic Conditions)' : 'Chronic Conditions'}
                        </div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 mt-1 text-xs sm:text-sm">
                          {selectedPatient.chronicConditions || (isSo ? 'Majiro' : 'None Reported')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: ASSIGNED CARE TEAM & REFERRAL DESTINATION */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3 flex items-center gap-2">
                    <Stethoscope size={15} />
                    <span>{isSo ? '3. Dhakhtarka, Turjubaanka & Cisbitaalka Loo Gudbinayo' : '3. Assigned Specialist, Medical Interpreter & Referral Hospital'}</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/50 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                        <Stethoscope size={14} />
                        <span>{isSo ? 'Dhakhtarka Takhasuska' : 'Primary Specialist Doctor'}</span>
                      </div>
                      {assignedDoc ? (
                        <>
                          <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{getDocName(assignedDoc)}</div>
                          <div className="text-blue-600 dark:text-blue-400 font-semibold text-xs truncate">{assignedDoc.specialty}</div>
                          <div className="text-slate-500 dark:text-slate-400 text-xs truncate">{assignedDoc.hospitalAffiliation} ({assignedDoc.country})</div>
                          <div className="text-[11px] font-mono text-slate-500 pt-1 truncate">
                            {isSo ? 'Rukhsadda:' : 'License:'} {assignedDoc.licenseNumber}
                          </div>
                        </>
                      ) : (
                        <div className="text-slate-500 italic py-2 text-xs">
                          {isSo ? 'Weli dhakhtar looma qoondeyn kiiskan.' : 'No specialist doctor assigned yet.'}
                        </div>
                      )}
                    </div>

                    <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/50 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                        <Languages size={14} />
                        <span>{isSo ? 'Turjubaanka Caafimaadka' : 'Certified Medical Interpreter'}</span>
                      </div>
                      {assignedTrans ? (
                        <>
                          <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{getTransName(assignedTrans)}</div>
                          <div className="text-purple-600 dark:text-purple-400 font-semibold text-xs truncate">
                            {assignedTrans.languagePairs.join(', ')}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 text-xs truncate">
                            {assignedTrans.certificationLevel || 'Certified Medical Interpreter'}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 pt-1 truncate">
                            {assignedTrans.phone}
                          </div>
                        </>
                      ) : (
                        <div className="text-slate-500 italic py-2 text-xs">
                          {isSo ? 'Weli turjubaan looma qoondeyn.' : 'No medical interpreter assigned yet.'}
                        </div>
                      )}
                    </div>

                    <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                        <Plane size={14} />
                        <span>{isSo ? 'Cisbitaalka & Dalka Loo Dirayo' : 'Referral Destination Hospital'}</span>
                      </div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {getPatDestination(selectedPatient)}
                      </div>
                      <div className="text-indigo-600 dark:text-indigo-400 font-semibold text-xs truncate">
                        {getPatCity(selectedPatient)} → {selectedPatient.destinationCountry || 'Turkey'}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 pt-1 text-xs truncate">
                        {isSo ? 'Heerka Kiiska:' : 'Current Stage:'} <strong className="text-slate-800 dark:text-slate-200">{selectedPatient.caseStatus}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 4: LINKED CLINICAL RECORDS (APPOINTMENTS & LABS) + FINANCIAL SUMMARY */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                  <div className="lg:col-span-2 p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5 text-xs">
                        <FileText size={15} className="text-blue-500 shrink-0" />
                        <span>{isSo ? '4. Safarka Daryeelka & Shaybaarka' : '4. Clinical Care Journey & Lab Reports'}</span>
                      </h5>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[11px]">
                          {patientAppointments.length} {isSo ? 'Ballamo' : 'Encounters'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                          {patientReports.length} {isSo ? 'Shaybaar' : 'Labs'}
                        </span>
                      </div>
                    </div>

                    {patientAppointments.length === 0 && patientReports.length === 0 ? (
                      <div className="text-slate-400 py-5 text-center text-xs">
                        {isSo ? 'Weli majiraan ballamo ama baadhitaano shaybaar oo ku xiran bukaankan.' : 'No linked consultations or lab diagnostic reports recorded yet.'}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {patientAppointments.map(apt => (
                          <div key={apt.id} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap text-xs">
                                <span className="font-mono text-blue-600">{apt.appointmentCode}</span>
                                <span className="text-slate-300 dark:text-slate-700">•</span>
                                <span className="truncate">{apt.type}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {apt.date} ({apt.time}) • {apt.doctorName} {apt.icd10Code ? `• ICD-10: ${apt.icd10Code}` : ''}
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                              {apt.status}
                            </span>
                          </div>
                        ))}
                        {patientReports.map(rep => (
                          <div key={rep.id} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap text-xs">
                                <span className="font-mono text-emerald-600">{rep.reportCode}</span>
                                <span className="text-slate-300 dark:text-slate-700">•</span>
                                <span className="truncate">{rep.testTitle}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {rep.category} • {rep.resultDate} • {rep.conclusionDiagnosis}
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                              {rep.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-3">
                    <h5 className="font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5 text-xs">
                      <CreditCard size={15} className="text-emerald-500 shrink-0" />
                      <span>{isSo ? 'Xogta Maaliyadda' : 'Financial Summary'}</span>
                    </h5>
                    <div className="space-y-2 pt-1 text-xs">
                      <div className="flex justify-between text-slate-500">
                        <span>{isSo ? 'Dhakhtarka:' : 'Doctor Fee:'}</span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">${selectedPatient.consultationFee ?? 150}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>{isSo ? 'Turjumaadda:' : 'Translation:'}</span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">${selectedPatient.translationFee ?? 60}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>{isSo ? 'Wakaaladda:' : 'Agency Fee:'}</span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">${selectedPatient.agencyFee ?? 100}</span>
                      </div>
                      <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between font-bold text-slate-900 dark:text-white text-sm">
                        <span>{isSo ? 'Wadarta Guud:' : 'Total Billed:'}</span>
                        <span className="font-mono">${totalBilled.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-bold text-emerald-600 dark:text-emerald-400">
                        <span>{isSo ? 'La Bixiyay:' : 'Total Paid:'}</span>
                        <span className="font-mono">${totalPaid.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-bold text-rose-600 dark:text-rose-400">
                        <span>{isSo ? 'Haraaga:' : 'Balance:'}</span>
                        <span className="font-mono">${balance.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Page Footer Bar */}
              <div className="px-5 sm:px-7 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {isSo
                      ? 'Xogta bukaankan waa mid sir ah oo u xaddidan hawl-wadeennada caafimaadka (HIPAA/PHI Compliant).'
                      : 'Protected Health Information (PHI) — Authorized Clinical Personnel Only.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                >
                  {tr('Return to Patient List', 'Ku noqo Liiska Bukaannada', 'العودة إلى قائمة المرضى', 'ወደ ታካሚዎች ዝርዝር ተመለስ')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* FULL PAGE VIEW: DETAILED & ORGANIZED CASE TRIAGE & SPECIALIST ASSIGNMENT */}
      {triagePatient && (() => {
        const requiredSpec = getPatSpecialty(triagePatient);
        const requiredLangPair = getPatLangPair(triagePatient);
        const currentStageIndex = Math.max(0, CASE_STATUSES.indexOf(assignStatus));

        // Prioritize matching specialty doctors first, keeping all doctors accessible
        const sortedDoctors = [...doctors].sort((a, b) => {
          const aMatch = (a.specialty || '').toLowerCase() === requiredSpec.toLowerCase() ? 0 : 1;
          const bMatch = (b.specialty || '').toLowerCase() === requiredSpec.toLowerCase() ? 0 : 1;
          return aMatch - bMatch;
        });

        // Prioritize matching language-pair certified interpreters first
        const sortedTranslators = [...translators].sort((a, b) => {
          const aMatch = (a.languagePairs || []).some(lp => lp.toLowerCase() === requiredLangPair.toLowerCase()) ? 0 : 1;
          const bMatch = (b.languagePairs || []).some(lp => lp.toLowerCase() === requiredLangPair.toLowerCase()) ? 0 : 1;
          return aMatch - bMatch;
        });

        const chosenDoctor = doctors.find(d => d.id === assignDoctorId);
        const chosenTranslator = translators.find(t => t.id === assignTranslatorId);
        const isDoctorSpecialtyMatch = chosenDoctor && (chosenDoctor.specialty || '').toLowerCase() === requiredSpec.toLowerCase();
        const isTranslatorLangMatch = chosenTranslator && (chosenTranslator.languagePairs || []).some(lp => lp.toLowerCase() === requiredLangPair.toLowerCase());

        return (
          <div className="space-y-6 animate-in fade-in duration-300 pb-10">
            {/* Top Navigation & Quick Action Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setTriagePatient(null)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft size={15} className={isAr ? 'rotate-180' : ''} />
                  <span>{tr('Back to Patients', 'Ku noqo Bukaannada', 'العودة إلى المرضى', 'ወደ ታካሚዎች ተመለስ')}</span>
                </button>
                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 truncate">
                  <span>/</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {tr('Case Triage & Specialist Assignment', 'Kala-soocidda & U-qoondeynta Kiiska', 'الفرز الطبي وتعيين الاستشاري', 'የህክምና ልየታ እና ምደባ')}
                  </span>
                  <span>/</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{triagePatient.patientCode}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const p = triagePatient;
                    setTriagePatient(null);
                    setSelectedPatient(p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 transition-colors cursor-pointer"
                >
                  <Eye size={14} />
                  <span>{tr('View Full Dossier', 'Eeg Gal-caafimaadka', 'عرض الملف الكامل', 'ሙሉ መዝገብ ይመልከቱ')}</span>
                </button>
              </div>
            </div>

            {/* Executive Case Triage Header & Visual 7-Stage Pipeline Stepper */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-5 sm:p-7">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <img
                      src={triagePatient.avatarUrl || getInitialsAvatar(getPatName(triagePatient))}
                      alt={getPatName(triagePatient)}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-blue-400/40 shadow-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/30 font-mono text-xs font-bold text-blue-300">
                          {triagePatient.patientCode}
                        </span>
                        {getPriorityBadge(assignPriority)}
                        {getStatusBadge(assignStatus)}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white mt-1.5 tracking-tight">
                        {getPatName(triagePatient)} — {tr('Clinical Triage & Care Allocation', 'Kala-soocidda & U-qoondeynta Dhakhtarka', 'الفرز وتخصيص الاستشاري', 'የህክምና ልየታ እና የቡድን ምደባ')}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{triagePatient.age} {isSo ? 'Jir' : 'Yrs'} • {triagePatient.gender}</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-blue-300 font-semibold">{requiredSpec}</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-purple-300 font-semibold">{requiredLangPair}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Interactive 7-Stage Lifecycle Progress Stepper */}
                <div className="mt-6 pt-5 border-t border-white/10">
                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">
                    {tr('Case Triage Lifecycle Stage (Click to set stage)', 'Marxaladda Socodka Kiiska (Guji si aad u doorato)', 'مراحل مسار الحالة الطبية', 'የሪፈራል ሂደት ደረጃ')}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {CASE_STATUSES.map((stage, idx) => {
                      const isCompleted = idx < currentStageIndex;
                      const isCurrent = stage === assignStatus;
                      return (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => setAssignStatus(stage)}
                          className={`p-2.5 rounded-xl border text-left rtl:text-right transition-all cursor-pointer flex items-center gap-2 ${
                            isCurrent
                              ? 'bg-blue-600 border-blue-400 text-white shadow-md shadow-blue-900/40'
                              : isCompleted
                              ? 'bg-emerald-500/20 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/30'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                              isCurrent
                                ? 'bg-white text-blue-700'
                                : isCompleted
                                ? 'bg-emerald-500 text-white'
                                : 'bg-white/15 text-slate-300'
                            }`}
                          >
                            {isCompleted ? <Check size={11} strokeWidth={3} /> : idx + 1}
                          </span>
                          <span className="text-[11px] font-bold leading-tight line-clamp-2">{stage}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Main 12-Column Organized Workspace */}
              <form onSubmit={handleSaveTriage} className="p-5 sm:p-7 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* LEFT COLUMN (5/12): Patient Clinical Snapshot & Requirements */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/70 pb-3">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                          <HeartPulse size={16} className="text-blue-600 dark:text-blue-400" />
                          <span>{tr('Clinical Dossier Summary', 'Xogta Caafimaad ee Bukaanka', 'ملخص الحالة السريرية', 'የታካሚው ክሊኒካዊ ማጠቃለያ')}</span>
                        </h3>
                        <span className="text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400">
                          {triagePatient.bloodGroup}
                        </span>
                      </div>

                      <div>
                        <div className="text-[11px] font-bold uppercase text-slate-400">
                          {tr('Chief Complaint', 'Cabashada Ugu Weyn', 'الشكوى الرئيسية', 'ዋና ቅሬታ')}
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                          {getPatComplaint(triagePatient)}
                        </p>
                      </div>

                      <div>
                        <div className="text-[11px] font-bold uppercase text-slate-400">
                          {tr('Clinical History & Findings', 'Faahfaahinta Xanuunka', 'التاريخ المرضي والنتائج', 'የህክምና ታሪክ')}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line mt-1 bg-white dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/60">
                          {getPatSummary(triagePatient) || (isSo ? 'Faahfaahin dheeri ah laguma darin.' : 'No extended clinical summary recorded.')}
                        </p>
                      </div>

                      <div>
                        <div className="text-[11px] font-bold uppercase text-slate-400">
                          {tr('Baseline Vital Signs', 'Calaamadaha Nolosha (Vitals)', 'العلامات الحيوية', 'መሰረታዊ የጤና ምልክቶች')}
                        </div>
                        <div className="mt-1 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          {triagePatient.vitalSignsSummary || 'BP 120/80 mmHg | HR 76 bpm | SpO2 98%'}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/60">
                          <div className="text-[10px] font-bold uppercase text-rose-500">
                            {tr('Allergies', 'Xasaasiyadda', 'الحساسية', 'አለርጂዎች')}
                          </div>
                          <div className="text-xs font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                            {triagePatient.allergies || (isSo ? 'Majiro' : 'None Known')}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/60">
                          <div className="text-[10px] font-bold uppercase text-slate-400">
                            {tr('Chronic Conditions', 'Cudurrada Raaga', 'الأمراض المزمنة', 'ሥር የሰደዱ ህመሞች')}
                          </div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                            {triagePatient.chronicConditions || (isSo ? 'Majiro' : 'None Reported')}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400">
                            {tr('Patient Contact & City', 'Telefoonka & Magaalada', 'الهاتف والمدينة', 'ስልክ እና ከተማ')}
                          </div>
                          <div className="font-bold text-slate-900 dark:text-white mt-0.5">{triagePatient.phone}</div>
                          <div className="text-slate-500 text-[11px]">{getPatCity(triagePatient)}</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                            {tr('Family Representative', 'Wakiilka Qoyska', 'ممثل الأسرة', 'የቤተሰብ ተወካይ')}
                          </div>
                          <div className="font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                            {triagePatient.emergencyContactName || '—'}
                          </div>
                          <div className="text-slate-500 font-mono text-[11px]">{triagePatient.emergencyContactPhone || '—'}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT COLUMN (7/12): Specialist Allocation, Interpreter Matching & Hospital Routing */}
                  <div className="lg:col-span-7 space-y-5">
                    {/* Step 1: Priority & Stage */}
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <Activity size={16} className="text-blue-600 dark:text-blue-400" />
                        <span>{tr('1. Triage Priority & Workflow Status', '1. Mudnaanta Caafimaadka & Heerka Kiiska', '1. الأولوية السريرية ومرحلة الملف', '1. የህክምና ቅድሚያ እና የሂደት ደረጃ')}</span>
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-2">
                            {tr('Clinical Urgency Priority', 'Mudnaanta Caafimaadka', 'درجة الأولوية', 'የአስቸኳይነት ደረጃ')}
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            {(['Routine', 'Urgent', 'Emergency'] as TriagePriority[]).map(prio => {
                              const active = assignPriority === prio;
                              const activeStyle =
                                prio === 'Emergency'
                                  ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                                  : prio === 'Urgent'
                                  ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                                  : 'bg-emerald-600 border-emerald-600 text-white shadow-sm';
                              return (
                                <button
                                  key={prio}
                                  type="button"
                                  onClick={() => setAssignPriority(prio)}
                                  className={`py-2.5 px-2 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                                    active
                                      ? activeStyle
                                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                                  }`}
                                >
                                  {prio}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-2">
                            {tr('Case Workflow Status', 'Marxaladda Kiiska', 'حالة مسار الملف', 'የሪፈራል ሂደት ሁኔታ')}
                          </label>
                          <select
                            value={assignStatus}
                            onChange={e => setAssignStatus(e.target.value as CaseStatus)}
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                          >
                            {CASE_STATUSES.map(st => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Step 2: Primary Specialist Doctor Matching */}
                    <div className="p-5 rounded-2xl bg-blue-50/40 dark:bg-blue-950/15 border border-blue-200/80 dark:border-blue-900/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-400 flex items-center gap-2">
                          <Stethoscope size={16} />
                          <span>{tr('2. Specialist Doctor Assignment', '2. U-qoondeynta Dhakhtarka Takhasuska Ah', '2. تعيين الطبيب الاستشاري', '2. የስፔሻሊስት ሐኪም ምደባ')}</span>
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                          {tr('Required:', 'Baahida:', 'المطلوب:', 'የሚፈለግ:')} {requiredSpec}
                        </span>
                      </div>

                      <select
                        value={assignDoctorId}
                        onChange={e => {
                          const docId = e.target.value;
                          setAssignDoctorId(docId);
                          const matched = doctors.find(d => d.id === docId);
                          if (matched?.hospitalAffiliation) {
                            setAssignHospital(`${matched.hospitalAffiliation}${matched.country ? `, ${matched.country}` : ''}`);
                          }
                        }}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-blue-200 dark:border-blue-900/60 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                      >
                        <option value="">{isSo ? '-- Dooro Dhakhtar Takhasus Ah --' : '-- Select Primary Specialist Doctor --'}</option>
                        {sortedDoctors.map(doc => {
                          const matches = (doc.specialty || '').toLowerCase() === requiredSpec.toLowerCase();
                          return (
                            <option key={doc.id} value={doc.id}>
                              {matches ? '★ ' : ''}{getDocName(doc)} — {doc.specialty} ({doc.hospitalAffiliation})
                            </option>
                          );
                        })}
                      </select>

                      {chosenDoctor && (
                        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-blue-200/70 dark:border-blue-800/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                              <span>{getDocName(chosenDoctor)}</span>
                              {isDoctorSpecialtyMatch && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                  <CheckCircle2 size={11} />
                                  <span>{tr('Specialty Match', 'Takhasus Ku Habboon', 'تطابق التخصص', 'ተስማሚ ስፔሻሊቲ')}</span>
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">
                              {chosenDoctor.specialty} • {chosenDoctor.hospitalAffiliation} ({chosenDoctor.country})
                            </div>
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 shrink-0">
                            {isSo ? 'Rukhsadda:' : 'Lic:'} {chosenDoctor.licenseNumber}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step 3: Certified Medical Interpreter Matching */}
                    <div className="p-5 rounded-2xl bg-purple-50/40 dark:bg-purple-950/15 border border-purple-200/80 dark:border-purple-900/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-2">
                          <Languages size={16} />
                          <span>{tr('3. Certified Medical Interpreter Assignment', '3. U-qoondeynta Turjubaanka Caafimaadka', '3. تعيين المترجم الطبي المعتمد', '3. የህክምና ተርጓሚ ምደባ')}</span>
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300">
                          {tr('Pair:', 'Luuqadda:', 'زوج اللغة:', 'የቋንቋ ጥንድ:')} {requiredLangPair}
                        </span>
                      </div>

                      <select
                        value={assignTranslatorId}
                        onChange={e => setAssignTranslatorId(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                      >
                        <option value="">{isSo ? '-- Dooro Turjubaan Caafimaad --' : '-- Select Certified Medical Interpreter --'}</option>
                        {sortedTranslators.map(trPerson => {
                          const matches = (trPerson.languagePairs || []).some(
                            lp => lp.toLowerCase() === requiredLangPair.toLowerCase()
                          );
                          return (
                            <option key={trPerson.id} value={trPerson.id}>
                              {matches ? '★ ' : ''}{getTransName(trPerson)} ({trPerson.languagePairs.join(', ')})
                            </option>
                          );
                        })}
                      </select>

                      {chosenTranslator && (
                        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-purple-200/70 dark:border-purple-800/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                              <span>{getTransName(chosenTranslator)}</span>
                              {isTranslatorLangMatch && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                  <CheckCircle2 size={11} />
                                  <span>{tr('Language Match', 'Luuqad Ku Habboon', 'تطابق اللغة', 'ተስማሚ ቋንቋ')}</span>
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">
                              {chosenTranslator.languagePairs.join(', ')} • {chosenTranslator.certificationLevel || 'Certified CMI'}
                            </div>
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 shrink-0">
                            {chosenTranslator.phone}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step 4: Destination Hospital & Triage Coordinator Notes */}
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <Building2 size={16} className="text-indigo-600 dark:text-indigo-400" />
                        <span>{tr('4. Destination Referral Hospital & Handoff Notes', '4. Cisbitaalka Loo Dirayo & Qoraalka Kala-soocidda', '4. المستشفى المحال إليه وملاحظات الفرز', '4. የሪፈራል ሆስፒታል እና ማስታወሻ')}</span>
                      </h3>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                          {tr('Destination Referral Hospital / Country', 'Cisbitaalka & Dalka Loo Dirayo', 'المستشفى المحال إليه', 'የሪፈራል ሆስፒታል / ሀገር')}
                        </label>
                        <input
                          type="text"
                          value={assignHospital}
                          onChange={e => setAssignHospital(e.target.value)}
                          placeholder="e.g., Acibadem Maslak Hospital, Istanbul"
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                          {tr('Triage Coordinator Instructions (Optional)', 'Tilmaamaha Saraakiisha Kala-soocidda (Ikhtiyaari)', 'ملاحظات منسق الفرز الطبي', 'የልየታ አስተባባሪ መመሪያ (አማራጭ)')}
                        </label>
                        <textarea
                          rows={2}
                          value={triageNotes}
                          onChange={e => setTriageNotes(e.target.value)}
                          placeholder={
                            isSo
                              ? 'Ku qor tilmaamo gaar ah oo ku saabsan turjumaadda, diyaarinta safarka, ama mudnaanta dhakhtarka...'
                              : 'Add special handoff notes for the specialist doctor or medical interpreter...'
                          }
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Page Footer Action Bar */}
                <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                      {tr(
                        'All assignments are logged in the immutable clinical audit trail.',
                        'Dhammaan qoondeynta waxaa si toos ah loogu diiwaan-geliyaa nidaamka dabagalka (Audit Trail).',
                        'يتم توثيق كافة التعيينات في سجل التدقيق الطبي.',
                        'ሁሉም ምደባዎች በክሊኒካዊ ኦዲት መዝገብ ይመዘገባሉ።'
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTriagePatient(null)}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-extrabold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all cursor-pointer"
                    >
                      <CheckCircle2 size={15} />
                      <span>{tr('Confirm Assignment & Save Stage', 'Xaqiiji Qoondeynta & Kaydi', 'تأكيد التعيين وحفظ المرحلة', 'ምደባን አረጋግጥ እና አስቀምጥ')}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL: CLINICIAN OFFLINE SYNCHRONIZATION CENTER */}
      {isOfflineModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-400/30 text-amber-300">
                  <Database size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black tracking-tight">
                      {isSo ? 'Xarunta Isku-Dhafka Offline-ka ee Dhakhaatiirta' : 'Clinician Offline Synchronization Center'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-400/30">
                      Service Worker Active
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {isSo
                      ? 'Diiwaannada bukaannada lagu keydiyay kaydka IndexedDB ee qalabkan intii internet-ku go\'naa.'
                      : 'Local patient records stored in IndexedDB on this device awaiting automatic cloud sync.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOfflineModalOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors"
                title={isSo ? 'Xir' : 'Close'}
              >
                <X size={20} />
              </button>
            </div>

            {/* Status & Sync Stats Strip */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">{isSo ? 'Xaaladda Xidhiidhka:' : 'Network Connection:'}</span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                    isOnline 
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' 
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
                    <span>{isOnline ? (isSo ? 'Xidhiidhku Waa Shaqaynayaa (Online)' : 'Online (Ready to Sync)') : (isSo ? 'Internet La\'aan (Offline)' : 'Offline (Local Vault Active)')}</span>
                  </span>
                </div>
                <div className="text-slate-400">|</div>
                <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                  <span>{isSo ? 'Diiwaanno Sugaya:' : 'Queued Records:'}</span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono">
                    {pendingCount}
                  </span>
                </div>
              </div>

              {pendingCount > 0 && isOnline && (
                <button
                  onClick={async () => {
                    const res = await triggerSync();
                    setSyncFeedback(isSo ? `Waa la sync-gareeyay ${res.syncedCount} bukaan!` : `Successfully synced ${res.syncedCount} records!`);
                    setTimeout(() => setSyncFeedback(null), 3500);
                  }}
                  disabled={isOfflineSyncing}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={13} className={isOfflineSyncing ? 'animate-spin' : ''} />
                  <span>{isOfflineSyncing ? (isSo ? 'Waa la sync-gareynayaa...' : 'Syncing...') : (isSo ? 'Sync Hadda (Push)' : 'Sync Now (Push)')}</span>
                </button>
              )}
            </div>

            {/* Queue List Content */}
            <div className="p-6 overflow-y-auto max-h-[50vh] space-y-3">
              {offlineQueue.length === 0 ? (
                <div className="text-center py-12 px-4 space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                    <CheckCircle2 size={32} />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-white">
                      {isSo ? 'Dhammaan Diiwaannadu Waa Diyaar & La Mideeyay' : 'All Clinical Records are Synchronized'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
                      {isSo
                        ? 'Majiraan diiwaanno bukaan oo ku harsan queue-ga offline-ka. Dhammaan galalka cusub iyo wax-ka-beddelada waxay si nabad ah ugu jiraan database-ka dhexe.'
                        : 'No pending records in local device queue. All patient intakes, vitals, and triage updates are committed to the central database.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>{isSo ? 'Diiwaannada Sugaya Isku-xidhka (Pending Queue)' : 'Pending Offline Items'}</span>
                    <span className="font-mono">{offlineQueue.length} {isSo ? 'Kiis' : 'Items'}</span>
                  </div>
                  {offlineQueue.map(item => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                            item.action === 'CREATE_PATIENT'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                              : item.action === 'UPDATE_PATIENT'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                          }`}>
                            {item.action === 'CREATE_PATIENT' ? (isSo ? 'Diiwaan Bukaan Cusub' : 'New Patient Intake') : (isSo ? 'Wax ka beddel' : 'Dossier Update')}
                          </span>
                          <span className="font-mono text-slate-400 font-bold">{item.patientCode}</span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 text-[10px] font-bold">
                            {item.status === 'syncing' ? (isSo ? 'Socda...' : 'Syncing...') : (isSo ? 'Sugaya' : 'Pending')}
                          </span>
                        </div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {item.patientName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Clock size={11} />
                            <span>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(item.createdAt).toLocaleDateString()}</span>
                          </span>
                          <span>•</span>
                          <span>Clinician: <strong>{item.clinicianName || 'Medical Officer'}</strong></span>
                        </div>
                        {item.errorMessage && (
                          <div className="text-rose-500 text-[11px] font-semibold pt-1">
                            ⚠️ {item.errorMessage}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => dismissOfflineItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          title={isSo ? 'Ka saar Queue-ga' : 'Dismiss Queue Item'}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-slate-500">
                {isSo
                  ? 'Service Worker-ku wuxuu si toos ah u daaran yahay marka internet-ku soo laabto.'
                  : 'Service Worker background sync triggers automatically upon network recovery.'}
              </div>
              <div className="flex items-center gap-2">
                {offlineQueue.length > 0 && (
                  <button
                    onClick={() => {
                      if (window.confirm(isSo ? 'Ma hubtaa inaad masaxdo dhammaan xogta sugaysa sync-ga?' : 'Clear all queued offline records?')) {
                        clearOfflineQueue();
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  >
                    {isSo ? 'Masax Queue-ga' : 'Clear Queue'}
                  </button>
                )}
                <button
                  onClick={() => setIsOfflineModalOpen(false)}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                >
                  {isSo ? 'Xir' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
