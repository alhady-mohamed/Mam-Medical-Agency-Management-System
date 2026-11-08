import React, { useState, useMemo } from 'react';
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
  CreditCard
} from 'lucide-react';
import { useData } from '../services/dataService';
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
    addPatient,
    updatePatient,
    deletePatient,
    canAccessTab,
    getTabPermissions,
    theme,
    addNotification
  } = useData();

  const isSo = theme.language === 'so';

  const availableTabs = useMemo(() => {
    const tabs = [
      { id: 'Patient Registry', label: isSo ? 'Diiwaanka Bukaannada' : 'Patient Registry', icon: Users },
      { id: 'Case Triage & Assignment', label: isSo ? 'Kala-soocidda & U-qoondeynta' : 'Case Triage & Assignment', icon: Activity },
      { id: 'New Patient Intake', label: isSo ? 'Diiwaan-gelin Bukaan Cusub' : 'New Patient Intake', icon: UserPlus }
    ];
    return tabs.filter(tab => canAccessTab('patients', tab.id));
  }, [canAccessTab, isSo]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Patient Registry');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [triagePatient, setTriagePatient] = useState<Patient | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

  // Triage assignment state
  const [assignDoctorId, setAssignDoctorId] = useState('');
  const [assignTranslatorId, setAssignTranslatorId] = useState('');
  const [assignStatus, setAssignStatus] = useState<CaseStatus>('Assigned');
  const [assignPriority, setAssignPriority] = useState<TriagePriority>('Urgent');
  const [assignHospital, setAssignHospital] = useState('');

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
    setTriagePatient(patient);
    setAssignDoctorId(patient.assignedDoctorId || '');
    setAssignTranslatorId(patient.assignedTranslatorId || '');
    setAssignStatus(patient.caseStatus === 'Pending Triage' ? 'Assigned' : patient.caseStatus);
    setAssignPriority(getPatPriority(patient));
    setAssignHospital(getPatDestination(patient));
  };

  const handleSaveTriage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!triagePatient) return;

    const updated: Patient = {
      ...triagePatient,
      assignedDoctorId: assignDoctorId || undefined,
      assignedTranslatorId: assignTranslatorId || undefined,
      caseStatus: assignStatus,
      priority: assignPriority,
      triagePriority: assignPriority,
      destinationHospital: assignHospital,
      destinationCountry: assignHospital
    };
    updatePatient(updated);
    addNotification({
      title: isSo ? 'Kala-soocidda Bukaanka Waa La Xaqiijiyay' : 'Patient Triage Updated',
      message: `${getPatName(updated)} (${updated.patientCode}) -> ${updated.caseStatus}`,
      type: 'success'
    });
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
        countryCity: formData.city
      };
      updatePatient(updated);
      addNotification({
        title: isSo ? 'Xogta Bukaanka Waa La Cusboonaysiiyay' : 'Patient Dossier Updated',
        message: `${getPatName(updated)} (${updated.patientCode})`,
        type: 'success'
      });
      setEditingPatient(null);
      setActiveTab('Patient Registry');
      return;
    }

    const nextNum = patients.length + 105;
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
      avatarUrl: getInitialsAvatar(formData.fullName)
    };
    addPatient(newPatient);
    addNotification({
      title: isSo ? 'Bukaan Cusub Waa La Diiwaan-geliyay' : 'New Patient Registered',
      message: `${getPatName(newPatient)} (${newPatient.patientCode}) added to Triage Queue.`,
      type: 'success'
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
              <HeartPulse size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {isSo ? 'Diiwaanka Bukaannada & Kala-soocidda Caafimaadka' : 'Patient Registry & Clinical Triage'}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {isSo
                  ? 'Maamulka galalka bukaannada, u-qoondeynta dhakhaatiirta takhasuska ah, iyo turjubaannada caafimaadka'
                  : 'Enterprise medical case intake, specialist doctor matching, and bilingual interpreter assignment'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-xl">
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
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isSo ? 'Wadarta Bukaannada' : 'Total Patients'}
            </p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1 font-mono">{patients.length}</p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
              {isSo ? 'Galalka Caafimaadka Firfircoon' : 'Active PHI Dossiers'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Users size={26} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isSo ? 'Xaaladaha Degdegga Ah' : 'Emergency Cases'}
            </p>
            <p className="text-3xl font-black text-rose-600 dark:text-rose-400 mt-1 font-mono">{emergencyCount}</p>
            <p className="text-xs text-rose-500 mt-1 font-medium">
              {isSo ? 'Mudnaanta 1aad ee Dhakhtarka' : 'Immediate Specialist Priority'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <AlertTriangle size={26} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isSo ? 'Sugaya Kala-soocid / Turjumaad' : 'Triage & Translation'}
            </p>
            <p className="text-3xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">{pendingTriageCount}</p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 font-medium">
              {isSo ? 'Diyaarinta Warbixinta' : 'Dossier Preparation'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Languages size={26} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isSo ? 'Qiimeynta Dhakhtarka / Dhammaaday' : 'Medical Review / Completed'}
            </p>
            <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {underReviewCount + completedCount}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              {completedCount} {isSo ? 'La Dhammaystiray' : 'Discharged / Cleared'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={26} />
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

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
              >
                <option value="All">{isSo ? 'Dhammaan Xaaladaha' : 'All Case Statuses'}</option>
                {CASE_STATUSES.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              <select
                value={specialtyFilter}
                onChange={e => setSpecialtyFilter(e.target.value)}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
              >
                <option value="All">{isSo ? 'Dhammaan Takhasusyada' : 'All Specialties'}</option>
                {SPECIALTIES.map(sp => (
                  <option key={sp} value={sp}>{sp}</option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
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
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                >
                  <UserPlus size={15} />
                  <span>{isSo ? 'Bukaan Cusub' : 'New Patient'}</span>
                </button>
              )}
            </div>
          </div>

          {/* High-Density Patient Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">{isSo ? 'Bukaanka & Koodhka' : 'Patient & ID'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Cabashada & Takhasuska' : 'Chief Complaint & Specialty'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Mudnaanta & Xaaladda' : 'Priority & Status'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Dhakhtarka & Turjubaanka' : 'Assigned Specialist & Interpreter'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Cisbitaalka Loo Dirayo' : 'Referral Destination'}</th>
                  <th className="py-3.5 px-4 text-right">{isSo ? 'Ficil' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredPatients.map(patient => {
                  const assignedDoc = doctors.find(d => d.id === patient.assignedDoctorId);
                  const assignedTrans = translators.find(tr => tr.id === patient.assignedTranslatorId);
                  return (
                    <tr
                      key={patient.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={patient.avatarUrl || getInitialsAvatar(getPatName(patient))}
                            alt={getPatName(patient)}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                          />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{getPatName(patient)}</div>
                            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                              <span>{patient.patientCode}</span>
                              <span>•</span>
                              <span>{patient.age}y / {patient.gender}</span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-[10px]">
                                {patient.bloodGroup}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-blue-600 dark:text-blue-400 text-xs uppercase tracking-wide">
                          {getPatSpecialty(patient)}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                          {getPatComplaint(patient)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1.5">
                          {getPriorityBadge(getPatPriority(patient))}
                          {getStatusBadge(patient.caseStatus)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-medium">
                            <Stethoscope size={13} className="text-blue-500 shrink-0" />
                            <span>{assignedDoc ? getDocName(assignedDoc) : (isSo ? 'Lama Qoondeyn' : 'Unassigned')}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <Languages size={13} className="text-purple-500 shrink-0" />
                            <span>
                              {assignedTrans
                                ? `${getTransName(assignedTrans)} (${getPatLangPair(patient)})`
                                : getPatLangPair(patient)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Plane size={13} className="text-indigo-500 shrink-0" />
                          <span>{getPatDestination(patient)}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {getPatCity(patient)} → {patient.destinationCountry || 'Turkey'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedPatient(patient)}
                            title={isSo ? 'Eeg Gal-ka Bukaanka' : 'Inspect Clinical Dossier'}
                            className="p-2 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Eye size={16} />
                          </button>
                          {perms.update && (
                            <button
                              onClick={() => openTriageModal(patient)}
                              title={isSo ? 'Kala-sooc & U-qoondee Dhakhtar' : 'Triage & Assign Specialist'}
                              className="p-2 rounded-lg text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Activity size={16} />
                            </button>
                          )}
                          {perms.update && (
                            <button
                              onClick={() => startEditPatient(patient)}
                              title={isSo ? 'Wax ka beddel' : 'Edit Patient'}
                              className="p-2 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Edit3 size={16} />
                            </button>
                          )}
                          {perms.write && (
                            <button
                              onClick={() => deletePatient(patient.id)}
                              title={isSo ? 'Tirtir' : 'Delete Record'}
                              className="p-2 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Trash2 size={16} />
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
                        <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                          {patient.patientCode}
                        </span>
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
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
              >
                {editingPatient
                  ? (isSo ? 'Keydi Isbeddelka Bukaanka' : 'Save Patient Updates')
                  : (isSo ? 'Diiwaan-geli Bukaanka Cusub' : 'Register Patient & Queue for Triage')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PATIENT DOSSIER VIEW */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={selectedPatient.avatarUrl || getInitialsAvatar(getPatName(selectedPatient))}
                  alt={getPatName(selectedPatient)}
                  className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {selectedPatient.patientCode}
                    </span>
                    {getPriorityBadge(getPatPriority(selectedPatient))}
                    {getStatusBadge(selectedPatient.caseStatus)}
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                    {getPatName(selectedPatient)}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedPatient.age} yrs • {selectedPatient.gender} • Blood Group: {selectedPatient.bloodGroup} • Passport: {selectedPatient.passportNumber || 'N/A'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPatient(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
                <div className="font-bold uppercase text-slate-400">Clinical Presentation</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {getPatSpecialty(selectedPatient)}: {getPatComplaint(selectedPatient)}
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {getPatSummary(selectedPatient)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
                <div className="font-bold uppercase text-slate-400">Vitals & Medical Alerts</div>
                <div className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  {selectedPatient.vitalSignsSummary || 'Standard Vitals Logged'}
                </div>
                <div>
                  <span className="text-slate-400">Allergies: </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">{selectedPatient.allergies || 'None'}</span>
                </div>
                <div>
                  <span className="text-slate-400">Chronic Conditions: </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedPatient.chronicConditions || 'None'}</span>
                </div>
                <div>
                  <span className="text-slate-400">Referral Hospital: </span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">{getPatDestination(selectedPatient)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => {
                  const p = selectedPatient;
                  setSelectedPatient(null);
                  openTriageModal(p);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700"
              >
                {isSo ? 'U-qoondee Dhakhtar / Turjubaan' : 'Open Triage & Assignment'}
              </button>
              <button
                onClick={() => setSelectedPatient(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                {isSo ? 'Xir' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TRIAGE & SPECIALIST ASSIGNMENT */}
      {triagePatient && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                  {triagePatient.patientCode} • {getPatSpecialty(triagePatient)}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {isSo ? 'Kala-soocidda & U-qoondeynta Kiiska' : 'Case Triage & Specialist Assignment'}
                </h3>
              </div>
              <button onClick={() => setTriagePatient(null)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveTriage} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Xaaladda Marxaladda Bukaanka (Case Lifecycle)' : 'Case Workflow Status'}
                </label>
                <select
                  value={assignStatus}
                  onChange={e => setAssignStatus(e.target.value as CaseStatus)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  {CASE_STATUSES.map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Mudnaanta Caafimaadka (Triage Priority)' : 'Clinical Triage Priority'}
                </label>
                <select
                  value={assignPriority}
                  onChange={e => setAssignPriority(e.target.value as TriagePriority)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Routine">Routine</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Emergency">Emergency</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Dhakhtarka Takhasuska Ah (Primary Specialist Doctor)' : 'Assign Primary Specialist Doctor'}
                </label>
                <select
                  value={assignDoctorId}
                  onChange={e => setAssignDoctorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">{isSo ? '-- Dooro Dhakhtar Takhasus --' : '-- Select Specialist Doctor --'}</option>
                  {doctors.map(doc => (
                    <option key={doc.id} value={doc.id}>
                      {getDocName(doc)} — {doc.specialty} ({doc.hospitalAffiliation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Turjubaanka Caafimaadka (Certified Medical Interpreter)' : 'Assign Certified Medical Interpreter'}
                </label>
                <select
                  value={assignTranslatorId}
                  onChange={e => setAssignTranslatorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">{isSo ? '-- Dooro Turjubaan Caafimaad --' : '-- Select Medical Interpreter --'}</option>
                  {translators.map(tr => (
                    <option key={tr.id} value={tr.id}>
                      {getTransName(tr)} ({tr.languagePairs.join(', ')})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Cisbitaalka Loo Dirayo' : 'Destination Referral Hospital'}
                </label>
                <input
                  type="text"
                  value={assignHospital}
                  onChange={e => setAssignHospital(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setTriagePatient(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {isSo ? 'Jooji' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSo ? 'Xaqiiji Qoondeynta' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
