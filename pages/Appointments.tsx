import React, { useState, useMemo } from 'react';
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
  X
} from 'lucide-react';
import { useData } from '../services/dataService';
import { Appointment, PrescriptionItem, Patient, MedicalDoctor, MedicalTranslator } from '../types';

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

  const isSo = theme.language === 'so';

  const availableTabs = useMemo(() => {
    const tabs = [
      { id: 'Schedule & Queue', label: isSo ? 'Jadwalka Ballamaha & Safka' : 'Schedule & Queue', icon: Calendar },
      { id: 'Clinical SOAP Consult', label: isSo ? 'La-talinta Dhakhtarka (SOAP)' : 'Clinical SOAP Consult', icon: Stethoscope },
      { id: 'E-Prescriptions', label: isSo ? 'Warqadaha Daawada (E-Rx)' : 'E-Prescriptions', icon: Pill }
    ];
    return tabs.filter(tab => canAccessTab('appointments', tab.id));
  }, [canAccessTab, isSo]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Schedule & Queue');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedAptId, setSelectedAptId] = useState<string>(appointments[0]?.id || '');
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

  // New Appointment Form State
  const [newAptForm, setNewAptForm] = useState({
    patientId: patients[0]?.id || '',
    doctorId: doctors[0]?.id || '',
    translatorId: translators[0]?.id || '',
    date: new Date().toISOString().split('T')[0],
    time: '10:30 AM',
    type: 'Tele-Medicine Video' as Appointment['type'],
    roomOrLink: 'Medi-Bridge Tele-Consult Room #1'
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
      status: 'Scheduled',
      roomOrLink: newAptForm.roomOrLink,
      doctorDigitalStamp: doc.digitalStampCode,
      prescriptions: [],
      consultationFee: doc.consultationFee
    };
    addAppointment(created);
    setShowNewModal(false);
    addNotification({
      title: isSo ? 'Ballan Cusub Waa La Qabtay' : 'New Consultation Scheduled',
      message: `${created.patientName} with ${created.doctorName} on ${created.date} at ${created.time}`,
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400">
            <Calendar size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {isSo ? 'Ballamaha Bukaanka, SOAP & Warqadaha Daawada' : 'Appointments, Clinical SOAP & E-Prescriptions'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isSo
                ? 'Jadwalka la-talinta dhakhaatiirta, diiwaanka SOAP (ICD-10), iyo warqadaha daawada rasmiga ah'
                : 'Schedule specialist consultations, document structured SOAP notes with ICD-10 indexing, and issue stamped e-prescriptions'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-xl">
          {availableTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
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

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">{isSo ? 'Koodhka & Waqtiga' : 'Code & Date/Time'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Bukaanka' : 'Patient'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Dhakhtarka Takhasuska' : 'Specialist Doctor'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Turjubaanka' : 'Medical Interpreter'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Nooca & Goobta' : 'Consult Mode & Room'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Xaaladda' : 'Status'}</th>
                  <th className="py-3.5 px-4 text-right">{isSo ? 'Ficil' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredAppointments.map(apt => (
                  <tr key={apt.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {apt.appointmentCode}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock size={12} />
                        <span>{apt.date} • {apt.time}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{apt.patientName}</div>
                      {apt.icd10Code && (
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          ICD-10: {apt.icd10Code}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{apt.doctorName}</div>
                      <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">{apt.specialty}</div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {apt.translatorName || (isSo ? 'Looma Baahna' : 'Direct / None')}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <Video size={13} className="text-indigo-500" />
                        <span>{apt.type}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{apt.roomOrLink}</div>
                    </td>

                    <td className="py-3.5 px-4">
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

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {canAccessTab('appointments', 'Clinical SOAP Consult') && (
                          <button
                            onClick={() => {
                              handleSelectAppointmentForConsult(apt);
                              setActiveTab('Clinical SOAP Consult');
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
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
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                          >
                            E-Rx ({apt.prescriptions?.length || 0})
                          </button>
                        )}
                        {perms.write && (
                          <button
                            onClick={() => deleteAppointment(apt.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Nooca La-talinta' : 'Consultation Mode'}
                  </label>
                  <select
                    value={newAptForm.type}
                    onChange={e => setNewAptForm({ ...newAptForm, type: e.target.value as Appointment['type'] })}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Tele-Medicine Video">Tele-Medicine Video</option>
                    <option value="In-Person Clinic">In-Person Clinic</option>
                    <option value="International Board Review">International Board Review</option>
                    <option value="Follow-Up">Follow-Up</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {isSo ? 'Qolka ama Linkiga' : 'Clinic Room / Tele-Link'}
                  </label>
                  <input
                    type="text"
                    value={newAptForm.roomOrLink}
                    onChange={e => setNewAptForm({ ...newAptForm, roomOrLink: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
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
