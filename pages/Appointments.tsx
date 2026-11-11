import React, { useState, useMemo } from 'react';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  Calendar,
  Clock,
  Stethoscope,
  Video,
  Plus,
  Pill,
  Search,
  Printer,
  ShieldCheck,
  Trash2,
  X,
  Eye,
  FileText,
  Users,
  Languages,
  MapPin,
  Phone,
  HeartPulse,
  Edit3
} from 'lucide-react';
import { useData } from '../services/dataService';
import { Appointment, PrescriptionItem, Patient, MedicalDoctor, MedicalTranslator } from '../types';
import { getInitialsAvatar } from '../constants';

const getPatName = (p: Patient) =>
  p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Patient';

const getDocName = (d: MedicalDoctor) =>
  d.fullName || `${d.title ? d.title + ' ' : ''}${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Doctor';

const getTransName = (t: MedicalTranslator) =>
  t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter';

export const Appointments: React.FC = () => {
  const {
    appointments,
    patients,
    doctors,
    translators,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    canAccessTab,
    getTabPermissions,
    theme,
    universityInfo,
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
        id: 'Schedule & Queue', 
        label: tr('Care Schedule & Queue', 'Jadwalka Ballamaha & Safka', 'جدول المواعيد وقائمة الانتظار', 'የቀጠሮዎች ሰሌዳ እና ተራ'), 
        icon: Calendar 
      },
      { 
        id: 'Clinical SOAP Consult', 
        label: tr('Clinical Consult & SOAP', 'Baaritaanka & Qoraalka SOAP', 'الاستشارة السريرية وتقارير SOAP', 'የክሊኒካል ምክክር እና SOAP'), 
        icon: Stethoscope 
      },
      { 
        id: 'E-Prescriptions', 
        label: tr('E-Prescriptions & Care Regimen', 'Warqadaha Daawada (E-Rx)', 'الوصفات الطبية الإلكترونية', 'የኤሌክትሮኒክ መድኃኒት ማዘዣ'), 
        icon: Pill 
      }
    ];
    return tabs.filter(tab => canAccessTab('appointments', tab.id));
  }, [canAccessTab, lang]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Schedule & Queue');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedAptId, setSelectedAptId] = useState<string>(appointments[0]?.id || '');
  const [viewingAppointment, setViewingAppointment] = useState<Appointment | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  const selectedAppointment = useMemo(
    () => appointments.find(a => a.id === selectedAptId) || appointments[0] || null,
    [appointments, selectedAptId]
  );

  // SOAP Form State
  const [soapSubjective, setSoapSubjective] = useState(selectedAppointment?.soapSubjective || '');
  const [soapObjective, setSoapObjective] = useState(selectedAppointment?.soapObjective || '');
  const [soapAssessment, setSoapAssessment] = useState(selectedAppointment?.soapAssessment || '');
  const [soapPlan, setSoapPlan] = useState(selectedAppointment?.soapPlan || '');
  const [icd10Code, setIcd10Code] = useState(selectedAppointment?.icd10Code || '');
  const [consultStatus, setConsultStatus] = useState<Appointment['status']>(selectedAppointment?.status || 'In Consultation');

  // New Prescription item form
  const [newMed, setNewMed] = useState<PrescriptionItem>({
    medicationName: '',
    dosage: '',
    route: 'Oral',
    frequency: 'Twice Daily (BID)',
    duration: '14 Days',
    instructions: ''
  });

  // New Clinical Encounter / Treatment Care Form State
  const [newAptForm, setNewAptForm] = useState({
    patientId: patients[0]?.id || '',
    doctorId: doctors[0]?.id || '',
    translatorId: translators[0]?.id || '',
    date: new Date().toISOString().split('T')[0],
    time: '10:30 AM',
    type: 'Diagnostic Workup & Clinical Evaluation' as Appointment['type'],
    clinicalScope: 'Diagnostic Workup' as NonNullable<Appointment['clinicalScope']>,
    treatmentPlanSummary: '',
    followUpTimeline: 'Weekly follow-up and monitoring',
    roomOrLink: 'Medi-Bridge Hospital Wing A / Diagnostic Suite #2'
  });

  const handleSelectAppointmentForConsult = (apt: Appointment) => {
    setSelectedAptId(apt.id);
    setSoapSubjective(apt.soapSubjective || '');
    setSoapObjective(apt.soapObjective || '');
    setSoapAssessment(apt.soapAssessment || '');
    setSoapPlan(apt.soapPlan || '');
    setIcd10Code(apt.icd10Code || '');
    setConsultStatus(apt.status);
  };

  const handleSaveSOAP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    const doc = doctors.find(d => d.id === selectedAppointment.doctorId);
    const updated: Appointment = {
      ...selectedAppointment,
      soapSubjective,
      soapObjective,
      soapAssessment,
      soapPlan,
      icd10Code,
      status: consultStatus,
      doctorDigitalStamp: doc?.digitalStampCode || selectedAppointment.doctorDigitalStamp || 'STAMP-MB-VERIFIED'
    };
    updateAppointment(updated);
    addNotification({
      title: isSo ? 'Diiwaanka SOAP Waa La Keydiyay' : 'Clinical SOAP Record Saved',
      message: `${updated.appointmentCode} (${updated.patientName}) — ICD-10: ${updated.icd10Code || 'Logged'}`,
      type: 'success'
    });
  };

  const handleAddPrescriptionItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment || !newMed.medicationName.trim() || !newMed.dosage.trim()) return;
    const doc = doctors.find(d => d.id === selectedAppointment.doctorId);
    const updatedRx = [...(selectedAppointment.prescriptions || []), newMed];
    const updated: Appointment = {
      ...selectedAppointment,
      prescriptions: updatedRx,
      doctorDigitalStamp: doc?.digitalStampCode || selectedAppointment.doctorDigitalStamp || 'STAMP-MB-VERIFIED'
    };
    updateAppointment(updated);
    setNewMed({
      medicationName: '',
      dosage: '',
      route: 'Oral',
      frequency: 'Twice Daily (BID)',
      duration: '14 Days',
      instructions: ''
    });
    addNotification({
      title: isSo ? 'Daawo Cusub Waa Lagu Daray Warqadda' : 'E-Prescription Item Added',
      message: `${newMed.medicationName} ${newMed.dosage} prescribed for ${selectedAppointment.patientName}`,
      type: 'success'
    });
  };

  const handleRemovePrescriptionItem = (idx: number) => {
    if (!selectedAppointment) return;
    const updatedRx = (selectedAppointment.prescriptions || []).filter((_, i) => i !== idx);
    updateAppointment({
      ...selectedAppointment,
      prescriptions: updatedRx
    });
  };

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find(p => p.id === newAptForm.patientId);
    const doc = doctors.find(d => d.id === newAptForm.doctorId);
    const tr = translators.find(t => t.id === newAptForm.translatorId);
    if (!pat || !doc) return;

    const nextNum = appointments.length + 505;
    const created: Appointment = {
      id: `APT-${nextNum}`,
      appointmentCode: `APT-2025-0${nextNum}`,
      patientId: pat.id,
      patientName: getPatName(pat),
      doctorId: doc.id,
      doctorName: getDocName(doc),
      specialty: doc.specialty,
      translatorId: tr?.id,
      translatorName: tr ? getTransName(tr) : undefined,
      date: newAptForm.date,
      time: newAptForm.time,
      type: newAptForm.type,
      clinicalScope: newAptForm.clinicalScope,
      treatmentPlanSummary: newAptForm.treatmentPlanSummary,
      followUpTimeline: newAptForm.followUpTimeline,
      status: 'Scheduled',
      roomOrLink: newAptForm.roomOrLink,
      doctorDigitalStamp: doc.digitalStampCode,
      prescriptions: [],
      consultationFee: doc.consultationFee,
      medicalCareFee: doc.consultationFee
    };
    addAppointment(created);
    setShowNewModal(false);
    addNotification({
      title: isSo ? 'Daryeel Caafimaad / Ballan Cusub Waa La Diiwaan-geliyay' : 'Clinical Encounter & Care Scheduled',
      message: `${created.patientName} with ${created.doctorName} — ${created.type}`,
      type: 'success'
    });
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter(a => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q) ||
        a.appointmentCode.toLowerCase().includes(q) ||
        a.specialty.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [appointments, searchQuery, statusFilter]);

  const perms = getTabPermissions('appointments', activeTab);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-900 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 shrink-0 ring-2 sm:ring-4 ring-indigo-500/10 mt-0.5 sm:mt-0">
              <Calendar size={22} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                  {tr('Clinical Consultations', 'Ballamaha & Daryeelka', 'الاستشارات والمواعيد الطبية', 'የህክምና ምክክር እና ቀጠሮ')}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                  <ShieldCheck size={11} className="text-emerald-500" />
                  <span>ICD-10 Indexed</span>
                </span>
              </div>
              <h1 className="text-base sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
                {tr(
                  'Clinical Consultations, Treatment, SOAP & Follow-Up',
                  'Ballamaha Caafimaadka, Daweynta, SOAP & Dabagalka',
                  'الاستشارات الطبية وخطة العلاج وملاحظات SOAP والمتابعة',
                  'የህክምና ምክክር፣ ሕክምና፣ የ SOAP ማስታወሻ እና ክትትል'
                )}
              </h1>
              <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
                {tr(
                  'Facilitating direct patient encounters with international doctors, SOAP clinical documentation, verified electronic prescriptions, and scheduled recovery reviews.',
                  'Isku-xirka bukaanka iyo dhakhaatiirta takhasuska ah, diiwaangelinta qoraalka SOAP, qorista warqadaha daawada (E-Rx), iyo dabagalka xaaladda bukaanka.',
                  'تنسيق الاستشارات المباشرة بين المريض والطبيب الاستشاري، توثيق تقارير SOAP السريرية، إصدار الوصفات الإلكترونية المعتمدة ومتابعة الخطة العلاجية.',
                  'የታካሚዎች እና የስፔሻሊስት ሐኪሞች ምክክር፣ የ SOAP ሰነድ አያያዝ፣ የኤሌክትሮኒክ መድኃኒት ማዘዣ እና የታካሚዎች የድህረ-ህክምና ክትትል።'
                )}
              </p>
            </div>
          </div>
          <HeaderBannerImage badgeText={tr('Clinical Encounters', 'Ballamaha Dhakhtarka', 'المواعيد الطبية', 'የህክምና ቀጠሮ')} />
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-slate-100/80 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-inner w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative z-10">
          {availableTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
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

      {/* TAB 1: SCHEDULE & QUEUE */}
      {activeTab === 'Schedule & Queue' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isSo ? 'Raadi ballan, bukaan ama dhakhtar...' : 'Search by appointment code, patient, doctor, or specialty...'}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
              >
                <option value="All">{isSo ? 'Dhammaan Xaaladaha' : 'All Statuses'}</option>
                <option value="Scheduled">Scheduled</option>
                <option value="In Consultation">In Consultation</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              {perms.write && (
                <button
                  onClick={() => setShowNewModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm"
                >
                  <Plus size={15} />
                  <span>{isSo ? 'Qabo Ballan Cusub' : 'Book Appointment'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Concise General Appointment Schedule Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Koodhka Ballanta' : 'Appointment ID'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Bukaanka' : 'Patient'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Dhakhtarka & Takhasuska' : 'Specialist Doctor'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Taariikhda & Waqtiga' : 'Date & Time'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Nooca La-talinta' : 'Consult Type'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Xaaladda' : 'Status'}</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">{isSo ? 'Xogta & Ficil' : 'Details & Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredAppointments.map(apt => {
                  const matchedPat = patients.find(p => p.id === apt.patientId || getPatName(p) === apt.patientName);
                  return (
                    <tr
                      key={apt.id}
                      onClick={() => setViewingAppointment(apt)}
                      className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                    >
                      {/* Col 1: Appointment Code */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-mono text-xs font-bold">
                          {apt.appointmentCode}
                        </span>
                      </td>

                      {/* Col 2: Patient General Identity */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={matchedPat?.avatarUrl || getInitialsAvatar(apt.patientName)}
                            alt={apt.patientName}
                            className="w-8 h-8 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {apt.patientName}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {matchedPat?.patientCode || apt.patientId}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Col 3: Specialist Doctor & Specialty */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                          {apt.doctorName}
                        </div>
                        <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                          {apt.specialty}
                        </div>
                      </td>

                      {/* Col 4: Date & Time */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Calendar size={12} className="text-indigo-500 shrink-0" />
                          <span>{apt.date}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock size={11} className="text-slate-400 shrink-0" />
                          <span>{apt.time}</span>
                        </div>
                      </td>

                      {/* Col 5: Consult Type */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                          <Video size={12} className="text-indigo-500 shrink-0" />
                          <span>{apt.type}</span>
                        </span>
                      </td>

                      {/* Col 6: Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                            apt.status === 'Completed'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : apt.status === 'In Consultation'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : apt.status === 'Cancelled'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {apt.status}
                        </span>
                      </td>

                      {/* Col 7: View Full Appointment Dossier & Quick Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewingAppointment(apt)}
                            title={isSo ? 'Eeg Xogta Ballanta oo Dhamaystiran' : 'View Full Appointment Details'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600/10 text-indigo-600 hover:bg-indigo-600 hover:text-white dark:bg-indigo-500/15 dark:text-indigo-400 dark:hover:bg-indigo-600 dark:hover:text-white transition-all"
                          >
                            <Eye size={14} />
                            <span>{isSo ? 'Eeg Xogta' : 'View'}</span>
                          </button>
                          {canAccessTab('appointments', 'Clinical SOAP Consult') && (
                            <button
                              onClick={() => {
                                handleSelectAppointmentForConsult(apt);
                                setActiveTab('Clinical SOAP Consult');
                              }}
                              title={isSo ? 'Fur Diiwaanka SOAP' : 'Open SOAP Workspace'}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300"
                            >
                              SOAP
                            </button>
                          )}
                          {canAccessTab('appointments', 'E-Prescriptions') && (
                            <button
                              onClick={() => {
                                handleSelectAppointmentForConsult(apt);
                                setActiveTab('E-Prescriptions');
                              }}
                              title={isSo ? 'Fur Warqadda Daawada (E-Rx)' : 'Open E-Prescriptions'}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                            >
                              E-Rx ({apt.prescriptions?.length || 0})
                            </button>
                          )}
                          {perms.write && (
                            <button
                              onClick={() => deleteAppointment(apt.id)}
                              title={isSo ? 'Tirtir Ballanta' : 'Delete Appointment'}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAppointments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      {isSo ? 'Ma jirto ballan u dhiganta raadintaada.' : 'No appointments match your filter criteria.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CLINICAL SOAP CONSULTATION WORKSPACE */}
      {activeTab === 'Clinical SOAP Consult' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left selector column */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
              {isSo ? 'Dooro Ballanta Bukaanka' : 'Select Active Consultation'}
            </h3>
            <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {appointments.map(apt => {
                const active = selectedAppointment?.id === apt.id;
                return (
                  <button
                    key={apt.id}
                    onClick={() => handleSelectAppointmentForConsult(apt)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {apt.appointmentCode}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">{apt.status}</span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">{apt.patientName}</div>
                    <div className="text-xs text-slate-500">{apt.doctorName} • {apt.specialty}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right SOAP Editor */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            {selectedAppointment ? (
              <form onSubmit={handleSaveSOAP} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {selectedAppointment.appointmentCode} • {selectedAppointment.type}
                    </span>
                    <h2 className="text-xl font-black text-slate-900 dark:text-white">
                      {selectedAppointment.patientName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Specialist: {selectedAppointment.doctorName} ({selectedAppointment.specialty})
                      {selectedAppointment.translatorName ? ` • Interpreter: ${selectedAppointment.translatorName}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={consultStatus}
                      onChange={e => setConsultStatus(e.target.value as Appointment['status'])}
                      className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="In Consultation">In Consultation</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                      S — Subjective (Patient Symptoms & History)
                    </label>
                    <textarea
                      rows={4}
                      value={soapSubjective}
                      onChange={e => setSoapSubjective(e.target.value)}
                      placeholder="Patient's chief complaint, onset, duration, and bilingual interpreter notes..."
                      className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                      O — Objective (Physical Exam, Vitals, Lab & Imaging)
                    </label>
                    <textarea
                      rows={4}
                      value={soapObjective}
                      onChange={e => setSoapObjective(e.target.value)}
                      placeholder="Vital signs, physical exam findings, ECG/MRI/Echo/Biochemistry results..."
                      className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                      A — Assessment (Differential & Definitive Diagnosis)
                    </label>
                    <textarea
                      rows={4}
                      value={soapAssessment}
                      onChange={e => setSoapAssessment(e.target.value)}
                      placeholder="Primary clinical diagnosis, staging, and severity assessment..."
                      className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                      P — Plan (Treatment, Referral, Surgery & Follow-up)
                    </label>
                    <textarea
                      rows={4}
                      value={soapPlan}
                      onChange={e => setSoapPlan(e.target.value)}
                      placeholder="Medications, diagnostic orders, surgical evacuation plan, follow-up timeline..."
                      className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-2">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                      ICD-10 Diagnostic Index Code *
                    </label>
                    <input
                      type="text"
                      value={icd10Code}
                      onChange={e => setIcd10Code(e.target.value)}
                      placeholder="e.g., I25.10 - Atherosclerotic heart disease"
                      className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                        Doctor Digital Stamp Verification
                      </div>
                      <div className="font-mono text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                        {selectedAppointment.doctorDigitalStamp || 'STAMP-MB-VERIFIED'}
                      </div>
                    </div>
                    <ShieldCheck size={22} className="text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveTab('E-Prescriptions')}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    {isSo ? 'U Gudub Warqadda Daawada (E-Rx)' : 'Open E-Prescriptions'}
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                  >
                    {isSo ? 'Keydi & Xaqiiji SOAP' : 'Save & Sign SOAP Consultation'}
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-center text-slate-400 py-12">Select an appointment to document SOAP notes.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: E-PRESCRIPTIONS */}
      {activeTab === 'E-Prescriptions' && selectedAppointment && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              {isSo ? 'Ku Dar Daawo Cusub (Issue E-Prescription)' : 'Issue New Medication Prescription'}
            </h3>
            <p className="text-xs text-slate-500">
              Patient: <span className="font-bold text-slate-800 dark:text-slate-200">{selectedAppointment.patientName}</span> ({selectedAppointment.appointmentCode})
            </p>

            <form onSubmit={handleAddPrescriptionItem} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Magaca Daawada (Medication Name) *' : 'Medication Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newMed.medicationName}
                  onChange={e => setNewMed({ ...newMed, medicationName: e.target.value })}
                  placeholder="e.g., Clopidogrel (Plavix)"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Qiyaasta (Dosage) *' : 'Dosage *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newMed.dosage}
                    onChange={e => setNewMed({ ...newMed, dosage: e.target.value })}
                    placeholder="75 mg"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Habka Qaadashada (Route)' : 'Route'}
                  </label>
                  <select
                    value={newMed.route}
                    onChange={e => setNewMed({ ...newMed, route: e.target.value as PrescriptionItem['route'] })}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Oral">Oral (PO)</option>
                    <option value="IV">Intravenous (IV)</option>
                    <option value="IM">Intramuscular (IM)</option>
                    <option value="Subcutaneous">Subcutaneous (SC)</option>
                    <option value="Topical">Topical</option>
                    <option value="Inhalation">Inhalation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Inta Jeer (Frequency)' : 'Frequency'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newMed.frequency}
                    onChange={e => setNewMed({ ...newMed, frequency: e.target.value })}
                    placeholder="Once Daily (OD)"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Mudada (Duration)' : 'Duration'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newMed.duration}
                    onChange={e => setNewMed({ ...newMed, duration: e.target.value })}
                    placeholder="30 Days"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Tilmaamaha Bukaanka (Instructions)' : 'Clinical & Patient Instructions'}
                </label>
                <input
                  type="text"
                  value={newMed.instructions}
                  onChange={e => setNewMed({ ...newMed, instructions: e.target.value })}
                  placeholder="Take after meals with water"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
              >
                {isSo ? '+ Ku Dar Warqadda Daawada' : '+ Add Medication to E-Prescription'}
              </button>
            </form>
          </div>

          {/* Right Official Prescription Preview */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between border-b-2 border-slate-900 dark:border-slate-700 pb-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase">
                    {universityInfo.name || 'Medi-Bridge Enterprise'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Official Digital E-Prescription • {selectedAppointment.appointmentCode}
                  </p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold"
                >
                  <Printer size={14} />
                  <span>{isSo ? 'Daabac Warqadda' : 'Print Rx Slip'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 text-xs border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-400">Patient:</span>{' '}
                  <span className="font-bold text-slate-900 dark:text-white">{selectedAppointment.patientName}</span>
                </div>
                <div>
                  <span className="text-slate-400">Date:</span>{' '}
                  <span className="font-mono text-slate-800 dark:text-slate-200">{selectedAppointment.date}</span>
                </div>
                <div>
                  <span className="text-slate-400">Prescribing Specialist:</span>{' '}
                  <span className="font-bold text-slate-900 dark:text-white">{selectedAppointment.doctorName}</span>
                </div>
                <div>
                  <span className="text-slate-400">ICD-10 Diagnosis:</span>{' '}
                  <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                    {selectedAppointment.icd10Code || 'Clinical Evaluation'}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {(selectedAppointment.prescriptions || []).map((rx, index) => (
                  <div
                    key={index}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-emerald-600">Rx #{index + 1}</span>
                        <span className="font-black text-slate-900 dark:text-white text-sm">
                          {rx.medicationName} — {rx.dosage}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold">
                          {rx.route}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        <span className="font-semibold">Sig:</span> {rx.frequency} for {rx.duration}
                        {rx.instructions ? ` — ${rx.instructions}` : ''}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemovePrescriptionItem(index)}
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                {(!selectedAppointment.prescriptions || selectedAppointment.prescriptions.length === 0) && (
                  <p className="text-center text-slate-400 py-8 text-xs">
                    {isSo ? 'Weli daawo looma qorin ballantan.' : 'No medications prescribed for this consultation yet.'}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">Doctor Digital Stamp</div>
                <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {selectedAppointment.doctorDigitalStamp || 'STAMP-MB-VERIFIED'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase font-bold text-slate-400">Attending Physician</div>
                <div className="font-bold text-slate-900 dark:text-white">{selectedAppointment.doctorName}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: COMPREHENSIVE APPOINTMENT DOSSIER VIEW */}
      {viewingAppointment && (() => {
        const matchedPat = patients.find(
          p => p.id === viewingAppointment.patientId || getPatName(p) === viewingAppointment.patientName
        );
        const matchedDoc = doctors.find(
          d => d.id === viewingAppointment.doctorId || getDocName(d) === viewingAppointment.doctorName
        );
        const matchedTrans = translators.find(
          t => t.id === viewingAppointment.translatorId || (viewingAppointment.translatorName && getTransName(t) === viewingAppointment.translatorName)
        );
        const rxList = viewingAppointment.prescriptions || [];
        const consultFee = viewingAppointment.consultationFee ?? matchedDoc?.consultationFee ?? 150;

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setViewingAppointment(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              {/* Top Executive Appointment Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-t-2xl border-b border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0 shadow-lg">
                      <Calendar size={28} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/30 font-mono text-xs font-bold text-indigo-300">
                          {viewingAppointment.appointmentCode}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                            viewingAppointment.status === 'Completed'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : viewingAppointment.status === 'In Consultation'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                              : viewingAppointment.status === 'Cancelled'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                          }`}
                        >
                          {viewingAppointment.status}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-slate-200 text-xs font-semibold flex items-center gap-1">
                          <Video size={12} className="text-indigo-300" />
                          <span>{viewingAppointment.type}</span>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-mono text-xs font-bold">
                          ${consultFee}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white mt-1.5">
                        {viewingAppointment.patientName} — <span className="text-indigo-300">{viewingAppointment.specialty}</span>
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} className="text-indigo-400" />
                          <strong>{viewingAppointment.date}</strong>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock size={12} className="text-indigo-400" />
                          <strong>{viewingAppointment.time}</strong> ({viewingAppointment.durationMinutes || 45} mins)
                        </span>
                        <span>•</span>
                        <span>
                          {isSo ? 'Goobta / Linkiga:' : 'Room / Link:'} <strong className="text-white">{viewingAppointment.roomOrLink}</strong>
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setViewingAppointment(null)}
                    className="self-start sm:self-center p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors"
                    title={isSo ? 'Xir' : 'Close'}
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Body Content: Structured 3-Section Consultation Dossier */}
              <div className="p-6 space-y-6">
                {/* SECTION 1: PARTICIPANTS & CONSULTATION LOGISTICS */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-3 flex items-center gap-2">
                    <Users size={15} />
                    <span>{isSo ? '1. Xogta Bukaanka, Dhakhtarka & Turjubaanka Ballanta' : '1. Patient, Attending Specialist & Medical Interpreter'}</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    {/* Patient Card */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase text-slate-400">
                        {isSo ? 'Xogta Bukaanka' : 'Patient Profile'}
                      </div>
                      <div className="flex items-center gap-2.5 pt-0.5">
                        <img
                          src={matchedPat?.avatarUrl || getInitialsAvatar(viewingAppointment.patientName)}
                          alt={viewingAppointment.patientName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-sm text-slate-900 dark:text-white">{viewingAppointment.patientName}</div>
                          <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                            {matchedPat?.patientCode || viewingAppointment.patientId}
                          </div>
                        </div>
                      </div>
                      {matchedPat && (
                        <div className="pt-1.5 space-y-1 text-slate-600 dark:text-slate-300 border-t border-slate-200/70 dark:border-slate-700/60">
                          <div>
                            {matchedPat.age} {isSo ? 'Jir' : 'Yrs'} • {matchedPat.gender} • <strong className="text-rose-600 dark:text-rose-400">{matchedPat.bloodGroup}</strong>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Phone size={11} />
                            <span>{matchedPat.phone}</span>
                          </div>
                          {(matchedPat.chiefComplaint || matchedPat.primaryCondition) && (
                            <div className="text-[11px] text-slate-500 line-clamp-2">
                              <strong className="text-slate-700 dark:text-slate-200">{isSo ? 'Cabashada:' : 'Complaint:'}</strong> {matchedPat.chiefComplaint || matchedPat.primaryCondition}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Specialist Doctor Card */}
                    <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/50 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                        <Stethoscope size={13} />
                        <span>{isSo ? 'Dhakhtarka La-talinta' : 'Attending Specialist Doctor'}</span>
                      </div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">{viewingAppointment.doctorName}</div>
                      <div className="text-blue-600 dark:text-blue-400 font-semibold">{viewingAppointment.specialty}</div>
                      {matchedDoc && (
                        <div className="text-slate-500 dark:text-slate-400">
                          {matchedDoc.hospitalAffiliation} ({matchedDoc.country})
                        </div>
                      )}
                      <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-emerald-600 dark:text-emerald-400 border-t border-blue-200/50 dark:border-blue-900/40">
                        <span>{viewingAppointment.doctorDigitalStamp || matchedDoc?.digitalStampCode || 'STAMP-MB-VERIFIED'}</span>
                        <ShieldCheck size={14} />
                      </div>
                    </div>

                    {/* Medical Interpreter & Consult Room Card */}
                    <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/50 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                        <Languages size={13} />
                        <span>{isSo ? 'Turjubaanka & Goobta Ballanta' : 'Interpreter & Session Room'}</span>
                      </div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {viewingAppointment.translatorName || (isSo ? 'Toos / Turjubaan La\'aan' : 'Direct Consult (No Interpreter)')}
                      </div>
                      <div className="text-purple-600 dark:text-purple-400 font-semibold">
                        {viewingAppointment.languagePair || matchedTrans?.languagePairs?.join(', ') || (isSo ? 'Somali <-> English' : 'Bilingual Medical Session')}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 pt-1 border-t border-purple-200/50 dark:border-purple-900/40">
                        <div className="font-semibold">{viewingAppointment.type}</div>
                        <div className="text-[11px] text-slate-500 truncate">{viewingAppointment.roomOrLink}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: CLINICAL SOAP DOCUMENTATION & ICD-10 DIAGNOSIS */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                      <FileText size={15} />
                      <span>{isSo ? '2. Diiwaanka Caafimaadka ee SOAP & Ogaanshaha Cudurka (ICD-10)' : '2. Structured Clinical SOAP Notes & ICD-10 Diagnostic Index'}</span>
                    </h4>
                    <span className="px-3 py-1 rounded-lg bg-blue-600/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 font-mono text-xs font-bold">
                      ICD-10: {viewingAppointment.icd10Code || (isSo ? 'Weli lama gelin' : 'Pending Evaluation')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="font-black uppercase text-indigo-600 dark:text-indigo-400 text-[11px]">
                        S — Subjective ({isSo ? 'Cabashada & Calaamadaha Bukaanka' : 'Patient Symptoms & History'})
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                        {viewingAppointment.soapSubjective || (isSo ? 'Weli wax xog ah laguma qorin qaybta Subjective.' : 'No subjective symptoms documented yet.')}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="font-black uppercase text-blue-600 dark:text-blue-400 text-[11px]">
                        O — Objective ({isSo ? 'Baadhitaanka Jirka, Vitals & Shaybaarka' : 'Physical Exam, Vitals & Imaging'})
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                        {viewingAppointment.soapObjective || (isSo ? 'Weli wax xog ah laguma qorin qaybta Objective.' : 'No objective exam findings documented yet.')}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="font-black uppercase text-amber-600 dark:text-amber-400 text-[11px]">
                        A — Assessment ({isSo ? 'Qiimeynta & Ogaanshaha Cudurka' : 'Clinical Diagnosis & Staging'})
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                        {viewingAppointment.soapAssessment || (isSo ? 'Weli qiimeyn caafimaad laguma darin.' : 'No clinical assessment documented yet.')}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="font-black uppercase text-emerald-600 dark:text-emerald-400 text-[11px]">
                        P — Plan ({isSo ? 'Qorshaha Daweynta & Dabagalka' : 'Treatment, Referral & Follow-Up Plan'})
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                        {viewingAppointment.soapPlan || (isSo ? 'Weli qorshe daweyn laguma darin.' : 'No treatment plan documented yet.')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: E-PRESCRIPTIONS ISSUED IN THIS CONSULTATION */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                      <Pill size={15} />
                      <span>{isSo ? '3. Warqadda Daawada ee Ballantan (E-Prescriptions)' : '3. Prescribed Medications (Official E-Prescription)'}</span>
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                      {rxList.length} {isSo ? 'Daawo' : 'Medications'}
                    </span>
                  </div>

                  {rxList.length === 0 ? (
                    <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-center text-xs text-slate-400">
                      {isSo ? 'Weli wax daawo ah looma qorin ballantan.' : 'No medications have been prescribed for this appointment yet.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {rxList.map((rx, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 flex items-start justify-between gap-3"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px] font-bold">
                                Rx #{idx + 1}
                              </span>
                              <span className="font-black text-slate-900 dark:text-white text-sm">
                                {rx.medicationName} — {rx.dosage}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold">
                                {rx.route}
                              </span>
                            </div>
                            <div className="text-slate-600 dark:text-slate-300 mt-1.5">
                              <strong className="text-slate-800 dark:text-slate-200">{isSo ? 'Qaabka:' : 'Dosage Schedule:'}</strong> {rx.frequency} • {rx.duration}
                            </div>
                            {rx.instructions && (
                              <div className="text-[11px] text-slate-500 mt-0.5 italic">
                                "{rx.instructions}"
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 rounded-b-2xl border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {isSo ? 'Shaambadda Dhakhtarka:' : 'Digital Stamp:'}{' '}
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      {viewingAppointment.doctorDigitalStamp || 'STAMP-MB-VERIFIED'}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canAccessTab('appointments', 'Clinical SOAP Consult') && (
                    <button
                      onClick={() => {
                        const apt = viewingAppointment;
                        setViewingAppointment(null);
                        handleSelectAppointmentForConsult(apt);
                        setActiveTab('Clinical SOAP Consult');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors"
                    >
                      <Edit3 size={14} />
                      <span>{isSo ? 'Wax ka beddel SOAP' : 'Edit SOAP Consult'}</span>
                    </button>
                  )}
                  {canAccessTab('appointments', 'E-Prescriptions') && (
                    <button
                      onClick={() => {
                        const apt = viewingAppointment;
                        setViewingAppointment(null);
                        handleSelectAppointmentForConsult(apt);
                        setActiveTab('E-Prescriptions');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition-colors"
                    >
                      <Pill size={14} />
                      <span>{isSo ? 'Warqadda Daawada (E-Rx)' : 'Manage E-Prescription'}</span>
                    </button>
                  )}
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 transition-colors"
                  >
                    <Printer size={14} />
                    <span>{isSo ? 'Daabac' : 'Print'}</span>
                  </button>
                  <button
                    onClick={() => setViewingAppointment(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                  >
                    {isSo ? 'Xir' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL: BOOK NEW APPOINTMENT */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {isSo ? 'Qabo Ballan Dhakhtar Cusub' : 'Schedule New Medical Consultation'}
              </h3>
              <button onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateAppointment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Dooro Bukaanka *' : 'Select Patient *'}
                </label>
                <select
                  value={newAptForm.patientId}
                  onChange={e => setNewAptForm({ ...newAptForm, patientId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>
                      {getPatName(p)} ({p.patientCode} — {p.requiredSpecialty || p.specialtyRequired})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Dooro Dhakhtarka Takhasuska *' : 'Select Specialist Doctor *'}
                </label>
                <select
                  value={newAptForm.doctorId}
                  onChange={e => setNewAptForm({ ...newAptForm, doctorId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>
                      {getDocName(d)} — {d.specialty} (${d.consultationFee})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Dooro Turjubaanka Caafimaadka' : 'Assign Medical Interpreter'}
                </label>
                <select
                  value={newAptForm.translatorId}
                  onChange={e => setNewAptForm({ ...newAptForm, translatorId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">{isSo ? '-- Turjubaan La\'aan --' : '-- No Interpreter Required --'}</option>
                  {translators.map(t => (
                    <option key={t.id} value={t.id}>
                      {getTransName(t)} ({t.languagePairs.join(', ')})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Taariikhda' : 'Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={newAptForm.date}
                    onChange={e => setNewAptForm({ ...newAptForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Waqtiga' : 'Time Slot'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newAptForm.time}
                    onChange={e => setNewAptForm({ ...newAptForm, time: e.target.value })}
                    placeholder="10:30 AM"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Nooca Daryeelka & Ujeeddada Booqashada (Clinical Encounter Scope) *' : 'Clinical Service Scope & Encounter Type *'}
                  </label>
                  <select
                    value={newAptForm.type}
                    onChange={e => setNewAptForm({ ...newAptForm, type: e.target.value as Appointment['type'] })}
                    className="w-full px-3 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Diagnostic Workup & Clinical Evaluation">
                      {isSo ? '🔬 Baadhitaan & Qiimeyn Caafimaad (Diagnostic Workup & Evaluation)' : '🔬 Diagnostic Workup & Clinical Evaluation'}
                    </option>
                    <option value="Specialized Treatment & Surgery">
                      {isSo ? '💉 Daweyn & Qalliin Takhasus leh (Specialized Treatment & Surgery)' : '💉 Specialized Treatment & Surgery'}
                    </option>
                    <option value="In-Person Hospital Admission">
                      {isSo ? '🏥 Jiifis & Daaweyn Cisbitaalka Dhexdiisa (In-Patient Admission)' : '🏥 In-Person Hospital Admission'}
                    </option>
                    <option value="Post-Treatment Follow-Up & Monitoring">
                      {isSo ? '📋 Dabagal Caafimaad & La-socodka Xaaladda (Post-Treatment Follow-Up)' : '📋 Post-Treatment Follow-Up & Monitoring'}
                    </option>
                    <option value="In-Person Clinic">
                      {isSo ? '🩺 Booqasho Toos ah oo Dhakhtar (In-Person Clinical Exam)' : '🩺 In-Person Clinical Exam'}
                    </option>
                    <option value="Tele-Medicine Video">
                      {isSo ? '📹 La-talin Muuqaal ah & Turjumaad (Tele-Medicine Video)' : '📹 Tele-Medicine Video & Translation'}
                    </option>
                    <option value="International Board Review">
                      {isSo ? '🌍 Dib-u-eegista Guddiga Caafimaadka ee Caalamiga' : '🌍 International Referral Board Review'}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Qeybta Cisbitaalka / Qolka Qalliinka / Waadhka / Linkiga' : 'Hospital Wing / Operating Room / Ward / Tele-Link'}
                  </label>
                  <input
                    type="text"
                    value={newAptForm.roomOrLink}
                    onChange={e => setNewAptForm({ ...newAptForm, roomOrLink: e.target.value })}
                    placeholder="e.g., Surgery Suite #3, Oncology Ward 4B, or Tele-Link"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Comprehensive Care Coordination Note */}
              <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-900/40 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-indigo-900 dark:text-indigo-200">
                  <Stethoscope size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>{isSo ? 'Daryeelka Buuxa ee Bukaanka (Baadhitaan, Daweyn, Qalliin & La-socod)' : 'Full Continuum of Care (Diagnostics, Surgery, Ward & Follow-Up)'}</span>
                </div>
                <p className="text-[11px] text-indigo-700 dark:text-indigo-300 leading-relaxed">
                  {isSo
                    ? 'Turjubaanka caafimaadka iyo dhakhtarku waxay bukaanka wehelinayaan inta lagu guda jiro baadhitaannada shaybaarka iyo sawirrada (CT/MRI), qalliinka takhasuska ah, jiifiska cisbitaalka, iyo dabagalka joogtada ah ee xaaladdiisa.'
                    : 'The medical interpreter and specialist doctor accompany the patient through diagnostic labs/imaging, surgical interventions, inpatient recovery, and ongoing post-procedure monitoring.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mb-1">
                      {isSo ? 'Jadwalka Dabagalka & La-socodka Xaaladda' : 'Follow-Up & Monitoring Timeline'}
                    </label>
                    <input
                      type="text"
                      value={newAptForm.followUpTimeline}
                      onChange={e => setNewAptForm({ ...newAptForm, followUpTimeline: e.target.value })}
                      placeholder={isSo ? 'Tusaale: 7 Maalmood kadib qalliinka, dabagal bil kasta' : 'e.g., 7 days post-op, then monthly review'}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mb-1">
                      {isSo ? 'Qorshaha Daweynta & Ujeeddada Qalliinka' : 'Treatment & Surgical Procedure Scope'}
                    </label>
                    <input
                      type="text"
                      value={newAptForm.treatmentPlanSummary}
                      onChange={e => setNewAptForm({ ...newAptForm, treatmentPlanSummary: e.target.value })}
                      placeholder={isSo ? 'Tusaale: Coronary angioplasty, biopsy, ama physical therapy' : 'e.g., Diagnostic angiogram, stent placement, post-op rehab'}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {isSo ? 'Jooji' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {isSo ? 'Xaqiiji Ballanta' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
