import React, { useState, useMemo } from 'react';
import {
  FlaskConical,
  Plus,
  Search,
  Printer,
  Languages,
  Eye,
  Trash2,
  X
} from 'lucide-react';
import { useData } from '../services/dataService';
import { DiagnosticReport, LabParameter, Patient, MedicalDoctor, MedicalTranslator } from '../types';

const getPatName = (p: Patient) =>
  p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Patient';

const getDocName = (d: MedicalDoctor) =>
  d.fullName || `${d.title ? d.title + ' ' : ''}${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Doctor';

const getTransName = (t: MedicalTranslator) =>
  t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter';

export const Diagnostics: React.FC = () => {
  const {
    diagnosticReports,
    patients,
    doctors,
    translators,
    addDiagnosticReport,
    deleteDiagnosticReport,
    canAccessTab,
    getTabPermissions,
    theme,
    universityInfo,
    addNotification
  } = useData();

  const isSo = theme.language === 'so';

  const availableTabs = useMemo(() => {
    const tabs = [
      { id: 'Lab & Radiology Results', label: isSo ? 'Jawaabaha Shaybaarka & Raajada' : 'Lab & Radiology Results', icon: FlaskConical },
      { id: 'Order New Test', label: isSo ? 'Diiwaan-geli Baadhitaan Cusub' : 'Order / Record New Test', icon: Plus },
      { id: 'Translated Reports', label: isSo ? 'Warbixinada La Turjumay' : 'Translated Reports', icon: Languages }
    ];
    return tabs.filter(tab => canAccessTab('diagnostics', tab.id));
  }, [canAccessTab, isSo]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Lab & Radiology Results');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedReport, setSelectedReport] = useState<DiagnosticReport | null>(null);

  // New Diagnostic Report Form State
  const [reportForm, setReportForm] = useState({
    patientId: patients[0]?.id || '',
    orderingDoctorId: doctors[0]?.id || '',
    translatorId: translators[0]?.id || '',
    category: 'Laboratory - Biochemistry' as DiagnosticReport['category'],
    testTitle: '',
    clinicalIndication: '',
    sampleDate: new Date().toISOString().split('T')[0],
    radiologyFindings: '',
    conclusionDiagnosis: '',
    translatedSummarySo: '',
    status: 'Completed' as DiagnosticReport['status']
  });

  const [labParams, setLabParams] = useState<LabParameter[]>([
    { parameterName: 'Hemoglobin (Hb)', resultValue: '13.8', unit: 'g/dL', referenceRange: '13.0 - 17.0', flag: 'Normal' },
    { parameterName: 'Fasting Blood Glucose', resultValue: '142', unit: 'mg/dL', referenceRange: '70 - 100', flag: 'High' }
  ]);

  const [newParam, setNewParam] = useState<LabParameter>({
    parameterName: '',
    resultValue: '',
    unit: 'mg/dL',
    referenceRange: '',
    flag: 'Normal'
  });

  const handleAddParam = () => {
    const name = (newParam.parameterName || newParam.parameter || '').trim();
    if (!name || !newParam.resultValue.trim()) return;
    setLabParams([...labParams, { ...newParam, parameterName: name, parameter: name }]);
    setNewParam({ parameterName: '', resultValue: '', unit: 'mg/dL', referenceRange: '', flag: 'Normal' });
  };

  const handleCreateReport = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find(p => p.id === reportForm.patientId);
    const doc = doctors.find(d => d.id === reportForm.orderingDoctorId);
    const tr = translators.find(t => t.id === reportForm.translatorId);
    if (!pat || !doc || !reportForm.testTitle.trim()) return;

    const nextNum = diagnosticReports.length + 705;
    const created: DiagnosticReport = {
      id: `LAB-${nextNum}`,
      reportCode: `DIAG-2025-0${nextNum}`,
      patientId: pat.id,
      patientName: getPatName(pat),
      patientCode: pat.patientCode,
      orderingDoctorId: doc.id,
      orderingDoctorName: getDocName(doc),
      category: reportForm.category,
      testTitle: reportForm.testTitle,
      sampleDate: reportForm.sampleDate,
      sampleOrExamDate: reportForm.sampleDate,
      resultDate: new Date().toISOString().split('T')[0],
      status: reportForm.status,
      clinicalIndication: reportForm.clinicalIndication,
      clinicalSummary: reportForm.clinicalIndication,
      parameters: labParams,
      radiologyFindings: reportForm.radiologyFindings || undefined,
      conclusionDiagnosis: reportForm.conclusionDiagnosis,
      translatedSummarySo: reportForm.translatedSummarySo || undefined,
      translatedSummary: reportForm.translatedSummarySo || undefined,
      translatorId: tr?.id,
      translatorName: tr ? getTransName(tr) : undefined,
      verifiedByStamp: doc.digitalStampCode,
      doctorDigitalSignature: doc.digitalStampCode
    };
    addDiagnosticReport(created);
    addNotification({
      title: isSo ? 'Jawaabta Baadhitaanka Waa La Soo Saaray' : 'Diagnostic Report Published',
      message: `${created.reportCode} (${created.testTitle}) for ${created.patientName}`,
      type: 'success'
    });
    setActiveTab('Lab & Radiology Results');
  };

  const filteredReports = useMemo(() => {
    return diagnosticReports.filter(r => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        r.patientName.toLowerCase().includes(q) ||
        r.patientCode.toLowerCase().includes(q) ||
        r.reportCode.toLowerCase().includes(q) ||
        r.testTitle.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'All' || r.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [diagnosticReports, searchQuery, categoryFilter]);

  const getFlagBadge = (flag: LabParameter['flag']) => {
    switch (flag) {
      case 'Critical':
        return <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 font-black text-[10px]">CRITICAL</span>;
      case 'High':
        return <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold text-[10px]">HIGH ↑</span>;
      case 'Low':
        return <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-600 dark:text-blue-400 font-bold text-[10px]">LOW ↓</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">NORMAL</span>;
    }
  };

  const perms = getTabPermissions('diagnostics', activeTab);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-600/10 text-rose-600 dark:text-rose-400">
            <FlaskConical size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {isSo ? 'Jawaabaha Baadhitaanada Bukaanka (Lab & Raajada)' : 'Patient Diagnostic & Lab Results (Jawaabaha Baadhitaanada)'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isSo
                ? 'Natiijooyinka shaybaarka dhiigga, raajada (MRI/CT/Echo), qiimeynta dhakhtarka, iyo turjumaadda Af-Soomaaliga'
                : 'Quantitative hematology & biochemistry panels, radiology imaging conclusions, and verified Somali patient translations'}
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
                    ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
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

      {/* TAB 1: LAB & RADIOLOGY RESULTS */}
      {activeTab === 'Lab & Radiology Results' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isSo ? 'Raadi magaca bukaanka, koodhka DIAG-2025, ama nooca baadhitaanka...' : 'Search by patient name, DIAG-2025 code, or diagnostic test title...'}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="px-3 py-2.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
              >
                <option value="All">{isSo ? 'Dhammaan Qeybaha Shaybaarka' : 'All Diagnostic Categories'}</option>
                <option value="Laboratory - Hematology">Laboratory - Hematology</option>
                <option value="Laboratory - Biochemistry">Laboratory - Biochemistry</option>
                <option value="Radiology - MRI / CT">Radiology - MRI / CT</option>
                <option value="Cardiology - Echo / ECG">Cardiology - Echo / ECG</option>
                <option value="Pathology & Biopsy">Pathology & Biopsy</option>
              </select>

              {canAccessTab('diagnostics', 'Order New Test') && (
                <button
                  onClick={() => setActiveTab('Order New Test')}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm"
                >
                  <Plus size={15} />
                  <span>{isSo ? 'Geli Jawaab Cusub' : 'Record New Result'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">{isSo ? 'Koodhka & Taariikhda' : 'Report ID & Date'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Bukaanka' : 'Patient'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Baadhitaanka & Qeybta' : 'Diagnostic Test & Modality'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Dhakhtarka Dalbaday' : 'Ordering Specialist'}</th>
                  <th className="py-3.5 px-4">{isSo ? 'Xaaladda & Turjumaadda' : 'Status & Translation'}</th>
                  <th className="py-3.5 px-4 text-right">{isSo ? 'Ficil' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredReports.map(rep => {
                  const hasCritical = rep.parameters.some(p => p.flag === 'Critical');
                  return (
                    <tr key={rep.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                          {rep.reportCode}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{rep.resultDate}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">{rep.patientName}</div>
                        <div className="font-mono text-xs text-slate-500">{rep.patientCode}</div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="text-xs font-bold text-blue-600 dark:text-blue-400">{rep.category}</div>
                        <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{rep.testTitle}</div>
                        <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{rep.conclusionDiagnosis}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {rep.orderingDoctorName}
                        </div>
                        <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                          {rep.verifiedByStamp || rep.doctorDigitalSignature}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                              rep.status === 'Critical Alert' || hasCritical
                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                : rep.status === 'Translated & Verified'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            }`}
                          >
                            {rep.status}
                          </span>
                          {(rep.translatedSummarySo || rep.translatedSummary) && (
                            <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-1">
                              <Languages size={12} />
                              <span>Af-Soomaali Diyaar Ah</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedReport(rep)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-blue-600 transition-colors"
                          >
                            <Eye size={14} />
                            <span>{isSo ? 'Akhri Jawaabta' : 'View Report'}</span>
                          </button>
                          {perms.write && (
                            <button
                              onClick={() => deleteDiagnosticReport(rep.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 size={15} />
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

      {/* TAB 2: ORDER / RECORD NEW DIAGNOSTIC TEST */}
      {activeTab === 'Order New Test' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 className="text-lg font-black text-slate-900 dark:text-white mb-1">
            {isSo ? 'Diiwaan-geli Jawaab Baadhitaan Cusub (Lab / Radiology)' : 'Record New Diagnostic Lab & Imaging Report'}
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            {isSo
              ? 'Geli cabbirrada shaybaarka, natiijada raajada, gunaanadka dhakhtarka, iyo turjumaadda Af-Soomaaliga'
              : 'Enter quantitative lab parameters, radiology findings, specialist diagnosis conclusion, and Somali translation'}
          </p>

          <form onSubmit={handleCreateReport} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Dooro Bukaanka *' : 'Select Patient *'}
                </label>
                <select
                  value={reportForm.patientId}
                  onChange={e => setReportForm({ ...reportForm, patientId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>
                      {getPatName(p)} ({p.patientCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Dhakhtarka Baadhitaanka *' : 'Ordering / Certifying Specialist *'}
                </label>
                <select
                  value={reportForm.orderingDoctorId}
                  onChange={e => setReportForm({ ...reportForm, orderingDoctorId: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>
                      {getDocName(d)} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Qeybta Baadhitaanka *' : 'Diagnostic Modality / Category *'}
                </label>
                <select
                  value={reportForm.category}
                  onChange={e => setReportForm({ ...reportForm, category: e.target.value as DiagnosticReport['category'] })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Laboratory - Hematology">Laboratory - Hematology</option>
                  <option value="Laboratory - Biochemistry">Laboratory - Biochemistry</option>
                  <option value="Radiology - MRI / CT">Radiology - MRI / CT</option>
                  <option value="Cardiology - Echo / ECG">Cardiology - Echo / ECG</option>
                  <option value="Pathology & Biopsy">Pathology & Biopsy</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Cinwaanka Baadhitaanka (Test Title) *' : 'Diagnostic Test Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={reportForm.testTitle}
                  onChange={e => setReportForm({ ...reportForm, testTitle: e.target.value })}
                  placeholder="e.g., Comprehensive Renal & Cardiac Biomarker Panel"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Sababta Caafimaad (Clinical Indication) *' : 'Clinical Indication *'}
                </label>
                <input
                  type="text"
                  required
                  value={reportForm.clinicalIndication}
                  onChange={e => setReportForm({ ...reportForm, clinicalIndication: e.target.value })}
                  placeholder="e.g., Pre-operative evaluation & staging"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Lab Parameters Builder */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="text-xs font-black uppercase text-slate-500">
                {isSo ? 'Cabbirrada Shaybaarka (Quantitative Lab Parameters)' : 'Quantitative Lab Biomarkers & Reference Ranges'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  placeholder="Parameter (e.g. Troponin-I)"
                  value={newParam.parameterName || ''}
                  onChange={e => setNewParam({ ...newParam, parameterName: e.target.value })}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Result (e.g. 1.45)"
                  value={newParam.resultValue}
                  onChange={e => setNewParam({ ...newParam, resultValue: e.target.value })}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
                <input
                  type="text"
                  placeholder="Unit (ng/mL)"
                  value={newParam.unit}
                  onChange={e => setNewParam({ ...newParam, unit: e.target.value })}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Ref Range (< 0.04)"
                  value={newParam.referenceRange}
                  onChange={e => setNewParam({ ...newParam, referenceRange: e.target.value })}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
                <div className="flex gap-1.5">
                  <select
                    value={newParam.flag}
                    onChange={e => setNewParam({ ...newParam, flag: e.target.value as LabParameter['flag'] })}
                    className="flex-1 px-2 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Low">Low</option>
                    <option value="Critical">Critical</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddParam}
                    className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                {labParams.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <span className="font-bold text-slate-800 dark:text-slate-200">{p.parameterName || p.parameter}</span>
                    <div className="flex items-center gap-4 font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {p.resultValue} {p.unit}
                      </span>
                      <span className="text-slate-400">Ref: {p.referenceRange}</span>
                      {getFlagBadge(p.flag)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Gunaanadka Caafimaad ee Dhakhtarka (Conclusion Diagnosis) *' : 'Specialist Conclusion Diagnosis *'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={reportForm.conclusionDiagnosis}
                  onChange={e => setReportForm({ ...reportForm, conclusionDiagnosis: e.target.value })}
                  placeholder="Definitive diagnostic interpretation..."
                  className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Turjumaadda Af-Soomaaliga ee Bukaanka' : 'Somali Patient Summary Translation'}
                </label>
                <textarea
                  rows={3}
                  value={reportForm.translatedSummarySo}
                  onChange={e => setReportForm({ ...reportForm, translatedSummarySo: e.target.value })}
                  placeholder="Faahfaahinta jawaabta baadhitaanka oo Af-Soomaali cad ah..."
                  className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm"
              >
                {isSo ? 'Daabac & Keydi Jawaabta Baadhitaanka' : 'Publish Official Diagnostic Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: TRANSLATED REPORTS (SOMALI / BILINGUAL DOSSIERS) */}
      {activeTab === 'Translated Reports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {diagnosticReports.map(rep => (
            <div
              key={rep.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                      {rep.reportCode} • {rep.patientCode}
                    </span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                      {rep.patientName} — {rep.testTitle}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedReport(rep)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    {isSo ? 'Warbixin Buuxda' : 'Full Report'}
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                  <div className="font-bold uppercase text-slate-400 mb-1">English / Specialist Conclusion</div>
                  <p className="text-slate-800 dark:text-slate-200 font-medium">{rep.conclusionDiagnosis}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs">
                  <div className="font-bold uppercase text-purple-600 dark:text-purple-400 mb-1">
                    {isSo ? 'Turjumaadda Af-Soomaaliga (Somali Patient Translation)' : 'Verified Somali Patient Translation'}
                  </div>
                  <p className="text-slate-900 dark:text-white font-semibold leading-relaxed">
                    {rep.translatedSummarySo || rep.translatedSummary || 'Turjumaadda weli waa lagu guda jiraa...'}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>Interpreter: {rep.translatorName || 'Assigned CMI'}</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  Stamp: {rep.verifiedByStamp || rep.doctorDigitalSignature}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: OFFICIAL DIAGNOSTIC REPORT VIEW & PRINT */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b-2 border-slate-900 dark:border-slate-700 pb-4">
              <div>
                <div className="text-xs font-mono font-bold text-rose-600 uppercase">
                  {universityInfo.name || 'Medi-Bridge Enterprise'} • Official Diagnostic Dossier
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                  {selectedReport.testTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  Report Code: {selectedReport.reportCode} • Sample Date: {selectedReport.sampleDate || selectedReport.sampleOrExamDate} • Result Date: {selectedReport.resultDate}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold"
                >
                  <Printer size={14} />
                  <span>{isSo ? 'Daabac' : 'Print'}</span>
                </button>
                <button
                  onClick={() => setSelectedReport(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
              <div>
                <div className="text-slate-400 uppercase font-bold text-[10px]">Patient Name</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{selectedReport.patientName}</div>
              </div>
              <div>
                <div className="text-slate-400 uppercase font-bold text-[10px]">Patient ID</div>
                <div className="font-mono font-bold text-blue-600 dark:text-blue-400 mt-0.5">{selectedReport.patientCode}</div>
              </div>
              <div>
                <div className="text-slate-400 uppercase font-bold text-[10px]">Ordering Specialist</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{selectedReport.orderingDoctorName}</div>
              </div>
              <div>
                <div className="text-slate-400 uppercase font-bold text-[10px]">Digital Stamp</div>
                <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {selectedReport.verifiedByStamp || selectedReport.doctorDigitalSignature}
                </div>
              </div>
            </div>

            {selectedReport.parameters && selectedReport.parameters.length > 0 && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase font-bold">
                      <th className="py-2.5 px-4">Biomarker / Parameter</th>
                      <th className="py-2.5 px-4">Observed Result</th>
                      <th className="py-2.5 px-4">Reference Interval</th>
                      <th className="py-2.5 px-4 text-right">Clinical Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {selectedReport.parameters.map((param, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                          {param.parameterName || param.parameter}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                          {param.resultValue} {param.unit}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-500">{param.referenceRange}</td>
                        <td className="py-2.5 px-4 text-right">{getFlagBadge(param.flag)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedReport.radiologyFindings && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
                <div className="font-bold uppercase text-slate-400">Radiology & Imaging Findings</div>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{selectedReport.radiologyFindings}</p>
              </div>
            )}

            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs space-y-1">
              <div className="font-bold uppercase text-blue-600 dark:text-blue-400">
                Definitive Diagnostic Conclusion
              </div>
              <p className="text-slate-900 dark:text-white font-bold leading-relaxed">
                {selectedReport.conclusionDiagnosis}
              </p>
            </div>

            {(selectedReport.translatedSummarySo || selectedReport.translatedSummary) && (
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs space-y-1">
                <div className="font-bold uppercase text-purple-600 dark:text-purple-400">
                  Jawaabta Baadhitaanka oo Af-Soomaali Ah (Certified Somali Translation — {selectedReport.translatorName})
                </div>
                <p className="text-slate-900 dark:text-white font-semibold leading-relaxed">
                  {selectedReport.translatedSummarySo || selectedReport.translatedSummary}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
