import React, { useState, useMemo } from 'react';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  FlaskConical,
  Plus,
  Search,
  Printer,
  Languages,
  Eye,
  Trash2,
  X,
  Edit3,
  Stethoscope,
  Users,
  Calendar,
  ShieldCheck,
  FileText,
  AlertTriangle,
  Activity,
  Phone
} from 'lucide-react';
import { useData } from '../services/dataService';
import { DiagnosticReport, LabParameter, Patient, MedicalDoctor, MedicalTranslator } from '../types';
import { getInitialsAvatar } from '../constants';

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
    updateDiagnosticReport,
    deleteDiagnosticReport,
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
        id: 'Lab & Radiology Results', 
        label: tr('Laboratory & Imaging Results', 'Natiijooyinka Shaybaarka & Raajada', 'نتائج المختبر والأشعة', 'የላብራቶሪ እና የምስል ውጤቶች'), 
        icon: FlaskConical 
      },
      { 
        id: 'Order New Test', 
        label: tr('Record / Order Test', 'Diiwaan-geli Baaritaan Cusub', 'طلب / تسجيل فحص جديد', 'አዲስ ምርመራ መመዝገቢያ'), 
        icon: Plus 
      },
      { 
        id: 'Translated Reports', 
        label: tr('Verified Translated Reports', 'Warbixinnada La Turjumay', 'التقارير الطبية المترجمة', 'የተተረጎሙ የህክምና ሪፖርቶች'), 
        icon: Languages 
      }
    ];
    return tabs.filter(tab => canAccessTab('diagnostics', tab.id));
  }, [canAccessTab, lang]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Lab & Radiology Results');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedReport, setSelectedReport] = useState<DiagnosticReport | null>(null);
  const [editingReport, setEditingReport] = useState<DiagnosticReport | null>(null);

  // New / Edit Diagnostic Report Form State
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

  const startEditReport = (rep: DiagnosticReport) => {
    setEditingReport(rep);
    setReportForm({
      patientId: rep.patientId || patients[0]?.id || '',
      orderingDoctorId: rep.orderingDoctorId || doctors[0]?.id || '',
      translatorId: rep.translatorId || translators[0]?.id || '',
      category: rep.category || 'Laboratory - Biochemistry',
      testTitle: rep.testTitle || '',
      clinicalIndication: rep.clinicalIndication || rep.clinicalSummary || '',
      sampleDate: rep.sampleDate || rep.sampleOrExamDate || new Date().toISOString().split('T')[0],
      radiologyFindings: rep.radiologyFindings || '',
      conclusionDiagnosis: rep.conclusionDiagnosis || '',
      translatedSummarySo: rep.translatedSummarySo || rep.translatedSummary || '',
      status: rep.status || 'Completed'
    });
    setLabParams(rep.parameters || []);
    setActiveTab('Order New Test');
  };

  const resetReportForm = () => {
    setEditingReport(null);
    setReportForm({
      patientId: patients[0]?.id || '',
      orderingDoctorId: doctors[0]?.id || '',
      translatorId: translators[0]?.id || '',
      category: 'Laboratory - Biochemistry',
      testTitle: '',
      clinicalIndication: '',
      sampleDate: new Date().toISOString().split('T')[0],
      radiologyFindings: '',
      conclusionDiagnosis: '',
      translatedSummarySo: '',
      status: 'Completed'
    });
    setLabParams([
      { parameterName: 'Hemoglobin (Hb)', resultValue: '13.8', unit: 'g/dL', referenceRange: '13.0 - 17.0', flag: 'Normal' },
      { parameterName: 'Fasting Blood Glucose', resultValue: '142', unit: 'mg/dL', referenceRange: '70 - 100', flag: 'High' }
    ]);
  };

  const handleAddParam = () => {
    const name = (newParam.parameterName || newParam.parameter || '').trim();
    if (!name || !newParam.resultValue.trim()) return;
    setLabParams([...labParams, { ...newParam, parameterName: name, parameter: name }]);
    setNewParam({ parameterName: '', resultValue: '', unit: 'mg/dL', referenceRange: '', flag: 'Normal' });
  };

  const handleRemoveParam = (idx: number) => {
    setLabParams(prev => prev.filter((_, i) => i !== idx));
  };

  const handleCreateOrUpdateReport = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find(p => p.id === reportForm.patientId);
    const doc = doctors.find(d => d.id === reportForm.orderingDoctorId);
    const tr = translators.find(t => t.id === reportForm.translatorId);
    if (!pat || !doc || !reportForm.testTitle.trim()) return;

    if (editingReport) {
      const updated: DiagnosticReport = {
        ...editingReport,
        patientId: pat.id,
        patientName: getPatName(pat),
        patientCode: pat.patientCode,
        orderingDoctorId: doc.id,
        orderingDoctorName: getDocName(doc),
        category: reportForm.category,
        testTitle: reportForm.testTitle,
        sampleDate: reportForm.sampleDate,
        sampleOrExamDate: reportForm.sampleDate,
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
        verifiedByStamp: doc.digitalStampCode || editingReport.verifiedByStamp,
        doctorDigitalSignature: doc.digitalStampCode || editingReport.doctorDigitalSignature
      };
      updateDiagnosticReport(updated);
      addNotification({
        title: isSo ? 'Jawaabta Baadhitaanka Waa La Cusboonaysiiyay' : 'Diagnostic Report Updated',
        message: `${updated.reportCode} (${updated.testTitle}) for ${updated.patientName}`,
        type: 'success'
      });
      resetReportForm();
      setActiveTab('Lab & Radiology Results');
      return;
    }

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
    resetReportForm();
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

  // KPI summary counts for Diagnostics
  const totalReportsCount = diagnosticReports.length;
  const criticalReportsCount = diagnosticReports.filter(r => r.parameters?.some(p => p.flag === 'Critical')).length;
  const radiologyCount = diagnosticReports.filter(r => r.category?.includes('Radiology') || r.category?.includes('Cardiology')).length;
  const translatedCount = diagnosticReports.filter(r => !!(r.translatedSummarySo || r.translatedSummary)).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-900 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-rose-600/10 text-rose-600 dark:text-rose-400 shrink-0 ring-2 sm:ring-4 ring-rose-500/10 mt-0.5 sm:mt-0">
              <FlaskConical size={22} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  {tr('Diagnostic Laboratory & Imaging', 'Shaybaarka & Raajada', 'المختبر والأشعة التشخيصية', 'ላብራቶሪ እና ምስል')}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                  <ShieldCheck size={11} className="text-emerald-500" />
                  <span>Verified Clinical Results</span>
                </span>
              </div>
              <h1 className="text-base sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
                {tr(
                  'Diagnostic Laboratory & Radiology Imaging Hub',
                  'Xarunta Natiijooyinka Shaybaarka & Raajada',
                  'مركز التحاليل المخبرية والأشعة التشخيصية',
                  'የላብራቶሪ ምርመራ እና የራዲዮሎጂ ማዕከል'
                )}
              </h1>
              <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
                {tr(
                  'Quantitative hematology & clinical biochemistry panels, MRI / CT scans, specialist doctor conclusions, and verified bilingual Somali interpretations.',
                  'Natiijooyinka dhiigga, kiimikada bayoolojiga, sawirrada raajada (MRI / CT), faallada dhakhtarka takhasuska leh, iyo turjumaadda afka bukaanka.',
                  'نتائج تحاليل الدم والكيمياء الحيوية، فحوصات الأشعة المقطعية والرنين المغناطيسي، تقييمات الأطباء الاستشاريين، والترجمة السريرية المعتمدة.',
                  'የደም እና ባዮኬሚስትሪ ምርመራዎች፣ የ MRI እና CT ስካን ምስሎች፣ የስፔሻሊስት ሐኪሞች አስተያየት እና የተረጋገጠ ትርጉም።'
                )}
              </p>
            </div>
          </div>
          <HeaderBannerImage badgeText={tr('Diagnostic Lab & Imaging', 'Shaybaarka & Raajada', 'المختبر والأشعة', 'ላብራቶሪ እና ምስል')} />
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-slate-100/80 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-inner w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative z-10">
          {availableTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id !== 'Order New Test') setEditingReport(null);
                  setActiveTab(tab.id);
                }}
                style={isActive ? { backgroundColor: theme.primaryColor || '#e11d48', boxShadow: `0 4px 14px ${(theme.primaryColor || '#e11d48')}40` } : {}}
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

      {/* KPI Metrics Strip - Responsive across Mobile, Tablet, Laptop & Desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Reports */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-3 min-w-0 group">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Wadarta Baadhitaanada' : 'Total Diagnostic Reports'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1 font-mono tracking-tight tabular-nums">
              {totalReportsCount}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse"></span>
              <span className="truncate">{isSo ? 'Warbixinnada Diiwaangashan' : 'Verified Clinical Panels'}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl sm:rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0 group-hover:scale-105 transition-transform">
            <FlaskConical size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 2: Critical Alerts */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-3 min-w-0 group">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Digniinaha Critical-ka Ah' : 'Critical Value Alerts'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 mt-1 font-mono tracking-tight tabular-nums">
              {criticalReportsCount}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-rose-500 dark:text-rose-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
              <span className="truncate">{isSo ? 'Fiiro Gaar ah' : 'Immediate Clinician Action'}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl sm:rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 shrink-0 group-hover:scale-105 transition-transform">
            <AlertTriangle size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 3: Radiology & Cardiology */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-3 min-w-0 group">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Raajada & Echo/ECG' : 'Radiology & Echo Scans'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-sky-600 dark:text-sky-400 mt-1 font-mono tracking-tight tabular-nums">
              {radiologyCount}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0"></span>
              <span className="truncate">{isSo ? 'Sawirrada & Dhakhtarka' : 'Imaging Findings'}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl sm:rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0 group-hover:scale-105 transition-transform">
            <Activity size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>

        {/* Card 4: Somali Translated Reports */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-3 min-w-0 group">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 truncate">
              {isSo ? 'Diiwaannada La Turjumay' : 'Somali Translations'}
            </p>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono tracking-tight tabular-nums">
              {translatedCount}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
              <span className="truncate">{isSo ? 'Af-Soomaali Shahaado Leh' : 'Verified Interpreter Notes'}</span>
            </div>
          </div>
          <div className="p-3 rounded-xl sm:rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-105 transition-transform">
            <Languages size={22} className="sm:w-6 sm:h-6" />
          </div>
        </div>
      </div>

      {/* TAB 1: LAB & RADIOLOGY RESULTS */}
      {activeTab === 'Lab & Radiology Results' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Filters Toolbar */}
          <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isSo ? 'Raadi magaca bukaanka, koodhka DIAG-2025, ama nooca baadhitaanka...' : 'Search by patient name, DIAG-2025 code, or diagnostic test title...'}
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-semibold bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2 w-full lg:w-auto">
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="w-full lg:w-auto px-3 py-2.5 text-xs font-bold bg-slate-50 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/30 transition-all cursor-pointer"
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
                  type="button"
                  onClick={() => {
                    resetReportForm();
                    setActiveTab('Order New Test');
                  }}
                  className="w-full sm:col-span-1 lg:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all cursor-pointer shrink-0"
                >
                  <Plus size={15} />
                  <span>{isSo ? 'Geli Jawaab Cusub' : 'Record New Result'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Concise General Diagnostic & Lab Results Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Koodhka Jawaabta' : 'Report ID'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Bukaanka' : 'Patient'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Baadhitaanka & Qeybta' : 'Diagnostic Test & Modality'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Dhakhtarka & Taariikhda' : 'Specialist & Date'}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Xaaladda Jawaabta' : 'Result Status'}</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">{isSo ? 'Xogta & Ficil' : 'Dossier & Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredReports.map(rep => {
                  const hasCritical = rep.parameters.some(p => p.flag === 'Critical');
                  const matchedPat = patients.find(p => p.id === rep.patientId || p.patientCode === rep.patientCode);
                  return (
                    <tr
                      key={rep.id}
                      onClick={() => setSelectedReport(rep)}
                      className="hover:bg-rose-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                    >
                      {/* Col 1: Report Code */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-mono text-xs font-bold">
                          {rep.reportCode}
                        </span>
                      </td>

                      {/* Col 2: Patient General Identity */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={matchedPat?.avatarUrl || getInitialsAvatar(rep.patientName)}
                            alt={rep.patientName}
                            className="w-8 h-8 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                              {rep.patientName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500">{rep.patientCode}</div>
                          </div>
                        </div>
                      </td>

                      {/* Col 3: Concise Test Title & Category */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900 dark:text-white text-xs">
                          {rep.testTitle}
                        </div>
                        <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                          {rep.category}
                        </div>
                      </td>

                      {/* Col 4: Ordering Specialist & Result Date */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {rep.orderingDoctorName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Calendar size={11} className="text-slate-400 shrink-0" />
                          <span>{rep.resultDate}</span>
                        </div>
                      </td>

                      {/* Col 5: Status & Quick Indicators */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2.5 py-1 rounded-md text-xs font-bold ${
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
                            <span
                              title={isSo ? 'Turjumaad Af-Soomaali ah waa diyaar' : 'Somali Translation Available'}
                              className="p-1 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                            >
                              <Languages size={13} />
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Col 6: View Full Dossier & Quick Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedReport(rep)}
                            title={isSo ? 'Eeg Jawaabta Baadhitaanka oo Dhamaystiran' : 'View Full Diagnostic Dossier'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600/10 text-rose-600 hover:bg-rose-600 hover:text-white dark:bg-rose-500/15 dark:text-rose-400 dark:hover:bg-rose-600 dark:hover:text-white transition-all"
                          >
                            <Eye size={14} />
                            <span>{isSo ? 'Eeg Xogta' : 'View'}</span>
                          </button>
                          {perms.update && (
                            <button
                              onClick={() => startEditReport(rep)}
                              title={isSo ? 'Wax ka beddel Jawaabta' : 'Edit Diagnostic Report'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Edit3 size={15} />
                            </button>
                          )}
                          {perms.write && (
                            <button
                              onClick={() => deleteDiagnosticReport(rep.id)}
                              title={isSo ? 'Tirtir Jawaabta' : 'Delete Diagnostic Report'}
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
                {filteredReports.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {isSo ? 'Ma jirto jawaab baadhitaan oo u dhiganta raadintaada.' : 'No diagnostic reports match your filter criteria.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ORDER / RECORD NEW OR EDIT DIAGNOSTIC TEST */}
      {activeTab === 'Order New Test' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {editingReport
                ? (isSo ? `Wax ka beddel Jawaabta Baadhitaanka (${editingReport.reportCode})` : `Edit Diagnostic Report (${editingReport.reportCode})`)
                : (isSo ? 'Diiwaan-geli Jawaab Baadhitaan Cusub (Lab / Radiology)' : 'Record New Diagnostic Lab & Imaging Report')}
            </h2>
            {editingReport && (
              <button
                type="button"
                onClick={() => {
                  resetReportForm();
                  setActiveTab('Lab & Radiology Results');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                {isSo ? 'Jooji Wax-ka-beddelka' : 'Cancel Edit'}
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500 mb-6">
            {isSo
              ? 'Geli cabbirrada shaybaarka, natiijada raajada, gunaanadka dhakhtarka, iyo turjumaadda Af-Soomaaliga'
              : 'Enter quantitative lab parameters, radiology findings, specialist diagnosis conclusion, and Somali translation'}
          </p>

          <form onSubmit={handleCreateOrUpdateReport} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Xaaladda Jawaabta' : 'Report Status'}
                </label>
                <select
                  value={reportForm.status}
                  onChange={e => setReportForm({ ...reportForm, status: e.target.value as DiagnosticReport['status'] })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Completed">Completed</option>
                  <option value="Translated & Verified">Translated & Verified</option>
                  <option value="Critical Alert">Critical Alert</option>
                  <option value="In Analysis">In Analysis</option>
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
                      <button
                        type="button"
                        onClick={() => handleRemoveParam(idx)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  {isSo ? 'Natiijada Raajada (Radiology / Imaging Findings)' : 'Radiology / Imaging Findings'}
                </label>
                <textarea
                  rows={3}
                  value={reportForm.radiologyFindings}
                  onChange={e => setReportForm({ ...reportForm, radiologyFindings: e.target.value })}
                  placeholder="MRI / CT / Echo findings if applicable..."
                  className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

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
                {editingReport
                  ? (isSo ? 'Keydi Isbeddelka Jawaabta' : 'Save Diagnostic Report Changes')
                  : (isSo ? 'Daabac & Keydi Jawaabta Baadhitaanka' : 'Publish Official Diagnostic Report')}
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
              onClick={() => setSelectedReport(rep)}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm hover:border-rose-500/40 transition-all cursor-pointer flex flex-col justify-between gap-4"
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
                    onClick={e => {
                      e.stopPropagation();
                      setSelectedReport(rep);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/10 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-600 hover:text-white transition-colors"
                  >
                    <Eye size={13} />
                    <span>{isSo ? 'Eeg Xogta' : 'View Full'}</span>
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

      {/* MODAL: COMPREHENSIVE DIAGNOSTIC & LAB REPORT DOSSIER VIEW */}
      {selectedReport && (() => {
        const matchedPat = patients.find(
          p => p.id === selectedReport.patientId || p.patientCode === selectedReport.patientCode
        );
        const matchedDoc = doctors.find(
          d => d.id === selectedReport.orderingDoctorId || getDocName(d) === selectedReport.orderingDoctorName
        );
        const matchedTrans = translators.find(
          t => t.id === selectedReport.translatorId || (selectedReport.translatorName && getTransName(t) === selectedReport.translatorName)
        );
        const hasCritical = (selectedReport.parameters || []).some(p => p.flag === 'Critical');

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
            onClick={() => setSelectedReport(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Top Executive Diagnostic Report Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 text-white p-4 sm:p-6 rounded-t-2xl border-b border-slate-800">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pr-10 sm:pr-0">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-300 shrink-0 shadow-lg">
                      <FlaskConical size={24} className="sm:w-7 sm:h-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/30 font-mono text-[11px] sm:text-xs font-bold text-rose-300">
                          {selectedReport.reportCode}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[11px] sm:text-xs font-bold">
                          {selectedReport.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-bold ${
                            selectedReport.status === 'Critical Alert' || hasCritical
                              ? 'bg-rose-500/30 text-rose-200 border border-rose-400/40'
                              : selectedReport.status === 'Translated & Verified'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-white/10 text-slate-200'
                          }`}
                        >
                          {selectedReport.status}
                        </span>
                        {hasCritical && (
                          <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] sm:text-[11px] font-black flex items-center gap-1">
                            <AlertTriangle size={11} />
                            <span>{isSo ? 'DIGNIIN CRITICAL AH' : 'CRITICAL BIOMARKER'}</span>
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white mt-1 sm:mt-1.5 break-words">
                        {selectedReport.testTitle}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>
                          {isSo ? 'Bukaanka:' : 'Patient:'} <strong className="text-white">{selectedReport.patientName}</strong> ({selectedReport.patientCode})
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span>
                          {isSo ? 'Muunadda:' : 'Sample:'} <strong>{selectedReport.sampleDate || selectedReport.sampleOrExamDate || selectedReport.resultDate}</strong>
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span>
                          {isSo ? 'Jawaabta:' : 'Result:'} <strong className="text-emerald-300">{selectedReport.resultDate}</strong>
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedReport(null)}
                    className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                    title={isSo ? 'Xir' : 'Close'}
                  >
                    <X size={18} className="sm:w-5 sm:h-5" />
                  </button>
                </div>
              </div>

              {/* Body Content: Structured 4-Section Diagnostic Dossier */}
              <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                {/* SECTION 1: PATIENT, ORDERING DOCTOR & CERTIFYING INTERPRETER */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-3 flex items-center gap-2">
                    <Users size={15} />
                    <span>{isSo ? '1. Xogta Bukaanka, Dhakhtarka Baadhitaanka & Turjubaanka' : '1. Patient Identity, Ordering Specialist & Certifying Interpreter'}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    {/* Patient Card */}
                    <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400">
                        {isSo ? 'Xogta Bukaanka' : 'Patient Details'}
                      </div>
                      <div className="flex items-center gap-2.5 pt-0.5">
                        <img
                          src={matchedPat?.avatarUrl || getInitialsAvatar(selectedReport.patientName)}
                          alt={selectedReport.patientName}
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">{selectedReport.patientName}</div>
                          <div className="font-mono text-[10px] sm:text-[11px] text-rose-600 dark:text-rose-400 truncate">{selectedReport.patientCode}</div>
                        </div>
                      </div>
                      {matchedPat && (
                        <div className="pt-1.5 space-y-0.5 text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 border-t border-slate-200/70 dark:border-slate-700/60">
                          <div className="truncate">
                            {matchedPat.age} {isSo ? 'Jir' : 'Yrs'} • {matchedPat.gender === 'Male' ? (isSo ? 'Lab' : 'Male') : (isSo ? 'Dheddig' : 'Female')} • <strong className="text-rose-600 dark:text-rose-400">{matchedPat.bloodGroup}</strong>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500 truncate">
                            <Phone size={11} className="shrink-0" />
                            <span className="truncate">{matchedPat.phone}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Ordering Specialist Doctor */}
                    <div className="p-3.5 sm:p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/50 space-y-1.5">
                      <div className="text-[10px] sm:text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                        <Stethoscope size={13} />
                        <span>{isSo ? 'Dhakhtarka Dalbaday / Xaqiijiyay' : 'Ordering & Verifying Specialist'}</span>
                      </div>
                      <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">{selectedReport.orderingDoctorName}</div>
                      <div className="text-blue-600 dark:text-blue-400 font-semibold text-[11px] sm:text-xs truncate">
                        {matchedDoc?.specialty || selectedReport.category}
                      </div>
                      {matchedDoc && (
                        <div className="text-slate-500 dark:text-slate-400 text-[11px] sm:text-xs truncate">
                          {matchedDoc.hospitalAffiliation} ({matchedDoc.country})
                        </div>
                      )}
                      <div className="pt-1 flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-emerald-600 dark:text-emerald-400 border-t border-blue-200/50 dark:border-blue-900/40">
                        <span className="truncate">{selectedReport.verifiedByStamp || selectedReport.doctorDigitalSignature || 'STAMP-MB-VERIFIED'}</span>
                        <ShieldCheck size={14} className="shrink-0" />
                      </div>
                    </div>

                    {/* Certifying Medical Interpreter */}
                    <div className="p-3.5 sm:p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/50 space-y-1.5 sm:col-span-2 lg:col-span-1">
                      <div className="text-[10px] sm:text-[11px] font-bold uppercase text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                        <Languages size={13} />
                        <span>{isSo ? 'Turjubaanka Caafimaadka' : 'Certifying Medical Interpreter'}</span>
                      </div>
                      <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                        {selectedReport.translatorName || (matchedTrans ? getTransName(matchedTrans) : (isSo ? 'Turjubaan CMI' : 'Assigned CMI Interpreter'))}
                      </div>
                      <div className="text-purple-600 dark:text-purple-400 font-semibold text-[11px] sm:text-xs truncate">
                        {matchedTrans?.languagePairs?.join(', ') || 'Somali <-> English / Turkish'}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 pt-1 border-t border-purple-200/50 dark:border-purple-900/40 text-[10px] sm:text-[11px]">
                        {isSo ? 'Shahaadada:' : 'CMI Cert:'} <strong className="font-mono">{matchedTrans?.certificationNumber || 'CMI-VERIFIED'}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: CLINICAL INDICATION & QUANTITATIVE BIOMARKER PARAMETERS */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-3 flex items-center gap-2">
                    <Activity size={15} />
                    <span>{isSo ? '2. Sababta Caafimaad & Cabbirrada Shaybaarka (Biomarkers)' : '2. Clinical Indication & Quantitative Laboratory Biomarkers'}</span>
                  </h4>

                  <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-xs mb-3">
                    <span className="font-bold uppercase text-slate-400 text-[10px] sm:text-[11px] block mb-0.5">
                      {isSo ? 'Sababta Caafimaad ee Baadhitaanka (Clinical Indication):' : 'Clinical Indication & History:'}
                    </span>
                    <p className="font-semibold text-slate-900 dark:text-white text-xs sm:text-sm">
                      {selectedReport.clinicalIndication || selectedReport.clinicalSummary || (isSo ? 'Baadhitaan caafimaad oo guud.' : 'Routine diagnostic evaluation.')}
                    </p>
                  </div>

                  {selectedReport.parameters && selectedReport.parameters.length > 0 ? (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs min-w-[500px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] sm:text-[11px]">
                            <th className="py-2.5 sm:py-3 px-3 sm:px-4">{isSo ? 'Cabbirka Shaybaarka (Biomarker)' : 'Biomarker / Test Parameter'}</th>
                            <th className="py-2.5 sm:py-3 px-3 sm:px-4">{isSo ? 'Natiijada La Helay (Result)' : 'Observed Result'}</th>
                            <th className="py-2.5 sm:py-3 px-3 sm:px-4">{isSo ? 'Heerka Dabiiciga (Ref Range)' : 'Normal Reference Interval'}</th>
                            <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-right">{isSo ? 'Qiimeynta (Flag)' : 'Clinical Flag'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {selectedReport.parameters.map((param, i) => (
                            <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="py-2.5 px-3 sm:px-4 font-bold text-slate-900 dark:text-white text-xs">
                                {param.parameterName || param.parameter}
                              </td>
                              <td className="py-2.5 px-3 sm:px-4 font-mono font-bold text-slate-900 dark:text-white text-xs">
                                {param.resultValue} <span className="text-slate-500 font-normal">{param.unit}</span>
                              </td>
                              <td className="py-2.5 px-3 sm:px-4 font-mono text-slate-500 text-[11px] sm:text-xs">{param.referenceRange}</td>
                              <td className="py-2.5 px-3 sm:px-4 text-right">{getFlagBadge(param.flag)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center text-xs text-slate-400">
                      {isSo ? 'Warbixintan waa mid raajo/sawir (Radiology/Imaging) ah.' : 'Imaging / narrative diagnostic study (no quantitative blood parameters).'}
                    </div>
                  )}
                </div>

                {/* SECTION 3: RADIOLOGY FINDINGS & DEFINITIVE SPECIALIST CONCLUSION */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-3 flex items-center gap-2">
                    <FileText size={15} />
                    <span>{isSo ? '3. Natiijada Raajada / Sawirka & Gunaanadka Dhakhtarka' : '3. Radiology / Imaging Findings & Specialist Conclusion Diagnosis'}</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 text-xs">
                    <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="font-bold uppercase text-slate-400 text-[10px] sm:text-[11px]">
                        {isSo ? 'Faahfaahinta Sawirrada Raajada & Shaybaarka:' : 'Radiology & Laboratory Observations:'}
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed text-xs sm:text-sm">
                        {selectedReport.radiologyFindings || selectedReport.clinicalSummary || selectedReport.clinicalIndication || (isSo ? 'Cabbirrada shaybaarka kore ayaa muujinaya xogta baadhitaanka.' : 'Refer to quantitative biomarker panel above.')}
                      </p>
                    </div>

                    <div className="p-3.5 sm:p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 space-y-1.5">
                      <div className="font-bold uppercase text-blue-600 dark:text-blue-400 text-[10px] sm:text-[11px]">
                        {isSo ? 'Gunaanadka & Ogaanshaha Rasmiga ah ee Dhakhtarka:' : 'Definitive Specialist Conclusion Diagnosis:'}
                      </div>
                      <p className="text-slate-900 dark:text-white font-bold leading-relaxed text-xs sm:text-sm">
                        {selectedReport.conclusionDiagnosis}
                      </p>
                    </div>
                  </div>
                </div>

                {/* SECTION 4: CERTIFIED SOMALI PATIENT TRANSLATION */}
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-3 flex items-center gap-2">
                    <Languages size={15} />
                    <span>{isSo ? '4. Turjumaadda Rasmiga ah ee Bukaanka & Qoyska (Af-Soomaali)' : '4. Certified Somali Patient Translation (Jawaabta oo Af-Soomaali Ah)'}</span>
                  </h4>
                  <div className="p-3.5 sm:p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold uppercase text-purple-600 dark:text-purple-400 text-[10px] sm:text-[11px]">
                        {isSo ? 'Fahminta Jawaabta ee Af-Soomaaliga:' : 'Verified Patient-Facing Somali Interpretation:'}
                      </span>
                      <span className="font-mono text-[10px] sm:text-[11px] text-purple-700 dark:text-purple-300 font-semibold truncate">
                        {selectedReport.translatorName || 'Certified Medical Interpreter'}
                      </span>
                    </div>
                    <p className="text-slate-900 dark:text-white font-semibold leading-relaxed text-xs sm:text-sm">
                      {selectedReport.translatedSummarySo ||
                        selectedReport.translatedSummary ||
                        (isSo
                          ? 'Warbixintan weli lama soo gelin turjumaaddeeda Af-Soomaaliga. Waxaad ku dari kartaa qaybta Wax-ka-beddelka.'
                          : 'Somali patient translation is pending. Click Edit Report to attach or update the translation.')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-800/50 rounded-b-2xl border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-slate-500 min-w-0">
                  <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">
                    {isSo ? 'Shaambadda Xaqiijinta:' : 'Verified Digital Stamp:'}{' '}
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      {selectedReport.verifiedByStamp || selectedReport.doctorDigitalSignature || 'STAMP-MB-VERIFIED'}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  {perms.update && (
                    <button
                      onClick={() => {
                        const rep = selectedReport;
                        setSelectedReport(null);
                        startEditReport(rep);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/20 transition-colors cursor-pointer"
                    >
                      <Edit3 size={14} />
                      <span>{isSo ? 'Wax ka beddel' : 'Edit Report'}</span>
                    </button>
                  )}
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>{isSo ? 'Daabac Warbixinta' : 'Print Report'}</span>
                  </button>
                  <button
                    onClick={() => setSelectedReport(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {isSo ? 'Xir' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
