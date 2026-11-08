import React, { useState, useMemo } from 'react';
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
  ArrowLeftRight
} from 'lucide-react';
import { useData } from '../services/dataService';
import { MedicalDoctor, MedicalTranslator, DiagnosticReport } from '../types';
import { getInitialsAvatar } from '../constants';

const getDocName = (d: MedicalDoctor) =>
  d.fullName || `${d.title ? d.title + ' ' : ''}${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Doctor';

const getTransName = (t: MedicalTranslator) =>
  t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter';

const getTransCert = (t: MedicalTranslator) =>
  t.certificationNumber || t.certificationLevel || 'CMI-CERT';

const getReportTranslated = (r?: DiagnosticReport | null) =>
  r?.translatedSummarySo || r?.translatedSummary || '';

export const DoctorsTranslators: React.FC = () => {
  const {
    doctors,
    translators,
    diagnosticReports,
    addDoctor,
    deleteDoctor,
    addTranslator,
    deleteTranslator,
    updateDiagnosticReport,
    canAccessTab,
    getTabPermissions,
    theme,
    addNotification
  } = useData();

  const isSo = theme.language === 'so';

  const availableTabs = useMemo(() => {
    const tabs = [
      { id: 'Specialist Doctors', label: isSo ? 'Dhakhaatiirta Takhasuska' : 'Specialist Doctors', icon: Stethoscope },
      { id: 'Medical Translators', label: isSo ? 'Turjubaannada Caafimaadka' : 'Medical Translators', icon: Languages },
      { id: 'Translation Workspace', label: isSo ? 'Goobta Turjumaadda Warbixinada' : 'Translation Workspace', icon: ArrowLeftRight }
    ];
    return tabs.filter(tab => canAccessTab('doctors-translators', tab.id));
  }, [canAccessTab, isSo]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Specialist Doctors');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [showAddTranslatorModal, setShowAddTranslatorModal] = useState(false);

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

  // Add Doctor Form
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
    availability: 'Mon - Fri (09:00 - 17:00)'
  });

  // Add Translator Form
  const [transForm, setTransForm] = useState({
    fullName: '',
    certificationNumber: 'CMI-SO-2025-88',
    languagePairs: 'Somali <-> Turkish, Somali <-> English',
    medicalDomains: 'Cardiology, Oncology, Radiology',
    email: '',
    phone: '+252 61 ',
    ratePerWord: 0.08,
    consultationRate: 45
  });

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

  const handleCreateDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.fullName.trim()) return;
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
      availability: docForm.availability,
      status: 'Available',
      activeCasesCount: 0,
      rating: 4.9,
      avatarUrl: getInitialsAvatar(docForm.fullName)
    };
    addDoctor(newDoc);
    setShowAddDoctorModal(false);
    addNotification({
      title: isSo ? 'Dhakhtar Cusub Waa Lagu Daray' : 'Specialist Doctor Added',
      message: `${newDoc.fullName} (${newDoc.specialty}) registered to Medi-Bridge Board.`,
      type: 'success'
    });
  };

  const handleCreateTranslator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transForm.fullName.trim()) return;
    const nextNum = translators.length + 305;
    const newTr: MedicalTranslator = {
      id: `TRN-${nextNum}`,
      translatorCode: `TR-MB-${nextNum}`,
      fullName: transForm.fullName,
      certificationNumber: transForm.certificationNumber,
      languagePairs: transForm.languagePairs.split(',').map(s => s.trim()).filter(Boolean),
      medicalDomains: transForm.medicalDomains.split(',').map(s => s.trim()).filter(Boolean),
      email: transForm.email,
      phone: transForm.phone,
      ratePerWord: Number(transForm.ratePerWord),
      consultationRate: Number(transForm.consultationRate),
      completedTranslations: 0,
      status: 'Available',
      avatarUrl: getInitialsAvatar(transForm.fullName)
    };
    addTranslator(newTr);
    setShowAddTranslatorModal(false);
    addNotification({
      title: isSo ? 'Turjubaan Caafimaad Waa Lagu Daray' : 'Medical Interpreter Added',
      message: `${newTr.fullName} (${newTr.certificationNumber}) added to registry.`,
      type: 'success'
    });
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400">
            <Stethoscope size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {isSo ? 'Dhakhaatiirta Takhasuska & Turjubaannada Caafimaadka' : 'Specialist Doctors & Certified Medical Interpreters'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isSo
                ? 'Guddiga dhakhaatiirta caalamiga ah, turjubaannada luuqadaha caafimaadka, iyo goobta turjumaadda warbixinada'
                : 'International medical board specialists, certified bilingual interpreters, and side-by-side clinical translation workspace'}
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
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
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
                onClick={() => setShowAddDoctorModal(true)}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                <Plus size={15} />
                <span>{isSo ? 'Ku Dar Dhakhtar Takhasus' : 'Add Specialist Doctor'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDoctors.map(doc => {
              const docName = getDocName(doc);
              return (
              <div
                key={doc.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={doc.avatarUrl || getInitialsAvatar(docName)}
                        alt={docName}
                        className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                      />
                      <div>
                        <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {doc.doctorCode} • {doc.specialty}
                        </span>
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                          {docName}
                        </h3>
                        <p className="text-xs text-slate-500">{doc.subSpecialty || doc.specialty}</p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        doc.status === 'Available'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <Building2 size={14} className="text-blue-500 shrink-0" />
                      <span className="font-semibold">{doc.hospitalAffiliation} ({doc.country})</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                      <Globe size={14} className="text-purple-500 shrink-0" />
                      <span>Languages: {doc.languages.join(', ')}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                      <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                      <span className="font-mono">Stamp: {doc.digitalStampCode}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400">{isSo ? 'Khidmadda La-talinta:' : 'Consult Fee:'} </span>
                    <span className="font-mono font-black text-slate-900 dark:text-white">${doc.consultationFee}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-slate-600 dark:text-slate-300">
                      {doc.activeCasesCount ?? 3} {isSo ? 'Bukaan' : 'Active Cases'}
                    </span>
                    {perms.write && (
                      <button
                        onClick={() => deleteDoctor(doc.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );})}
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
                onClick={() => setShowAddTranslatorModal(true)}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                <Plus size={15} />
                <span>{isSo ? 'Ku Dar Turjubaan Caafimaad' : 'Add Medical Interpreter'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredTranslators.map(tr => {
              const trName = getTransName(tr);
              const trCert = getTransCert(tr);
              return (
              <div
                key={tr.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={tr.avatarUrl || getInitialsAvatar(trName)}
                        alt={trName}
                        className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                      />
                      <div>
                        <span className="font-mono text-[11px] font-bold text-purple-600 dark:text-purple-400">
                          {tr.translatorCode} • {trCert}
                        </span>
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                          {trName}
                        </h3>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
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
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Domains:</span>{' '}
                    {(tr.medicalDomains || ['Cardiology', 'Oncology', 'Radiology']).join(', ')}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400">Rates: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      ${tr.consultationRate ?? tr.sessionRate ?? 45}/consult • ${tr.ratePerWord}/word
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-emerald-600">
                      {tr.completedTranslations ?? tr.completedCases ?? 18} files
                    </span>
                    {perms.write && (
                      <button
                        onClick={() => deleteTranslator(tr.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );})}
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

      {/* MODAL: ADD DOCTOR */}
      {showAddDoctorModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {isSo ? 'Ku Dar Dhakhtar Takhasus Cusub' : 'Register New Specialist Doctor'}
              </h3>
              <button onClick={() => setShowAddDoctorModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateDoctor} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name *</label>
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
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Specialty *</label>
                  <input
                    type="text"
                    required
                    value={docForm.specialty}
                    onChange={e => setDocForm({ ...docForm, specialty: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Sub-Specialty</label>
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
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Hospital Affiliation</label>
                  <input
                    type="text"
                    value={docForm.hospitalAffiliation}
                    onChange={e => setDocForm({ ...docForm, hospitalAffiliation: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Consultation Fee ($)</label>
                  <input
                    type="number"
                    value={docForm.consultationFee}
                    onChange={e => setDocForm({ ...docForm, consultationFee: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Digital Stamp Code</label>
                  <input
                    type="text"
                    value={docForm.digitalStampCode}
                    onChange={e => setDocForm({ ...docForm, digitalStampCode: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Spoken Languages</label>
                  <input
                    type="text"
                    value={docForm.languages}
                    onChange={e => setDocForm({ ...docForm, languages: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddDoctorModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white"
                >
                  Save Specialist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD TRANSLATOR */}
      {showAddTranslatorModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {isSo ? 'Ku Dar Turjubaan Caafimaad Cusub' : 'Register Certified Medical Interpreter'}
              </h3>
              <button onClick={() => setShowAddTranslatorModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTranslator} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name *</label>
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
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">CMI License Number</label>
                  <input
                    type="text"
                    value={transForm.certificationNumber}
                    onChange={e => setTransForm({ ...transForm, certificationNumber: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Consult Rate ($)</label>
                  <input
                    type="number"
                    value={transForm.consultationRate}
                    onChange={e => setTransForm({ ...transForm, consultationRate: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  Language Pairs (comma-separated)
                </label>
                <input
                  type="text"
                  value={transForm.languagePairs}
                  onChange={e => setTransForm({ ...transForm, languagePairs: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddTranslatorModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white"
                >
                  Save Interpreter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
