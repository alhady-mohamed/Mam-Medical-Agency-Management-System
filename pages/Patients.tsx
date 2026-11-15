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
  Check,
  KeyRound,
  Upload,
  FileImage,
  FilePlus2,
  Download,
  Camera,
  FolderOpen,
  Lock,
  Plus,
  FlaskConical
} from 'lucide-react';
import { useData } from '../services/dataService';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  Patient,
  CaseStatus,
  TriagePriority,
  InterpreterConsultState,
  PatientAttachmentCategory,
  PatientMedicalAttachment
} from '../types';
import { getInitialsAvatar } from '../constants';
import {
  processPatientUploadFile,
  resolveAttachmentDataUrl,
  deleteLocalAttachmentBlob,
  formatFileSize
} from '../services/patientFileStorage';

const DIAGNOSTIC_MODALITIES: PatientAttachmentCategory[] = [
  'Laboratory - Hematology',
  'Laboratory - Biochemistry',
  'Radiology - MRI / CT',
  'Cardiology - Echo / ECG',
  'Pathology & Biopsy',
  'Doctor Photo & Prescription'
];

const INTERPRETER_CONSULT_STATES: InterpreterConsultState[] = [
  'Waiting for Doctor',
  'In Consultation',
  'Completed'
];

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

  // Interpreter Case Triage Portal State
  const [interpreterCodeInput, setInterpreterCodeInput] = useState('');
  const [activeInterpreterCode, setActiveInterpreterCode] = useState('');
  const [interpreterCodeError, setInterpreterCodeError] = useState<string | null>(null);
  const [showAllCoordinatorCases, setShowAllCoordinatorCases] = useState(false);
  const [triageSearchQuery, setTriageSearchQuery] = useState('');

  // Interpreter Patient Working Page State
  const [activeInterpreterPatientId, setActiveInterpreterPatientId] = useState<string | null>(null);
  const [workingTranslationNotes, setWorkingTranslationNotes] = useState('');
  const [workingCaseStatus, setWorkingCaseStatus] = useState<CaseStatus>('In Translation');
  const [workingConsultState, setWorkingConsultState] = useState<InterpreterConsultState>('Waiting for Doctor');
  const [isAddUploadOpen, setIsAddUploadOpen] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<PatientAttachmentCategory>('Laboratory - Hematology');
  const [uploadFileFormat, setUploadFileFormat] = useState<'image' | 'document'>('image');
  const [stagedUploadFiles, setStagedUploadFiles] = useState<File[]>([]);
  const [uploadDescription, setUploadDescription] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);
  const [attachmentFilter, setAttachmentFilter] = useState<'All' | 'Images' | 'PDFs'>('All');
  const [uploadFeedback, setUploadFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<{ attachment: PatientMedicalAttachment; url: string } | null>(null);
  const interpreterFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const matchedInterpreter = useMemo(() => {
    const clean = activeInterpreterCode.trim().toLowerCase();
    if (!clean) return null;
    return (
      translators.find(
        t =>
          (t.translatorCode || '').trim().toLowerCase() === clean ||
          (t.id || '').trim().toLowerCase() === clean
      ) || null
    );
  }, [translators, activeInterpreterCode]);

  const activeInterpreterPatient = useMemo(
    () => patients.find(p => p.id === activeInterpreterPatientId) || null,
    [patients, activeInterpreterPatientId]
  );

  const getConsultStateLabel = (state?: InterpreterConsultState) => {
    switch (state) {
      case 'In Consultation':
        return tr('In Consultation (U Galay)', 'U Galay', 'في المعاينة مع الطبيب', 'ከሐኪም ጋር በምክክር ላይ');
      case 'Completed':
        return tr('Completed (Dhameeyay)', 'Dhameeyay', 'مكتمل', 'ተጠናቋል');
      default:
        return tr('Waiting for Doctor (Sugaya Dhakhtarkii)', 'Sugaya Dhakhtarkii', 'بانتظار الطبيب', 'ሐኪም በመጠባበቅ ላይ');
    }
  };

  const getConsultStateBadge = (state?: InterpreterConsultState) => {
    const resolved = state || 'Waiting for Doctor';
    const styles: Record<InterpreterConsultState, string> = {
      'Waiting for Doctor': 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
      'In Consultation': 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30',
      'Completed': 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
    };
    return (
      <span className={`px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap ${styles[resolved]}`}>
        {getConsultStateLabel(resolved)}
      </span>
    );
  };

  const handleInterpreterCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = interpreterCodeInput.trim();
    if (!cleaned) {
      setInterpreterCodeError(
        tr(
          'Please enter your interpreter code.',
          'Fadlan geli code-kaaga turjubaanka.',
          'يرجى إدخال رمز المترجم الخاص بك.',
          'እባክዎ የአስተርጓሚ ኮድዎን ያስገቡ።'
        )
      );
      return;
    }

    const found = translators.find(
      t =>
        (t.translatorCode || '').trim().toLowerCase() === cleaned.toLowerCase() ||
        (t.id || '').trim().toLowerCase() === cleaned.toLowerCase()
    );

    if (!found) {
      setInterpreterCodeError(
        tr(
          `No interpreter found matching code "${cleaned}".`,
          `Lama helin turjubaan leh code-ka "${cleaned}". Hubi lambarkaaga oo isku day mar kale.`,
          `لم يتم العثور على مترجم بالرمز "${cleaned}".`,
          `በ"${cleaned}" ኮድ የተመዘገበ አስተርጓሚ አልተገኘም።`
        )
      );
      setActiveInterpreterCode('');
      return;
    }

    setInterpreterCodeError(null);
    setActiveInterpreterCode(found.translatorCode || cleaned);
    setShowAllCoordinatorCases(false);
  };

  const handleClearInterpreterCode = () => {
    setInterpreterCodeInput('');
    setActiveInterpreterCode('');
    setInterpreterCodeError(null);
    setTriageSearchQuery('');
  };

  const openInterpreterWorkspace = (patient: Patient) => {
    setSelectedPatient(null);
    setTriagePatient(null);
    setActiveInterpreterPatientId(patient.id);
    setWorkingTranslationNotes(patient.interpreterTranslationNotes || '');
    setWorkingCaseStatus(patient.caseStatus);
    setWorkingConsultState(patient.interpreterConsultState || 'Waiting for Doctor');
    setIsAddUploadOpen(false);
    setUploadCategory('Laboratory - Hematology');
    setUploadFileFormat('image');
    setStagedUploadFiles([]);
    setUploadDescription('');
    setAttachmentFilter('All');
    setUploadFeedback(null);
    setPreviewAttachment(null);
  };

  const closeInterpreterWorkspace = () => {
    setActiveInterpreterPatientId(null);
    setIsAddUploadOpen(false);
    setStagedUploadFiles([]);
    setUploadDescription('');
    setPreviewAttachment(null);
    setUploadFeedback(null);
  };

  const handleStageFilesForUpload = (files: FileList | File[] | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    if (incoming.length === 0) return;

    const validFiles = incoming.filter(file => {
      if (uploadFileFormat === 'image') {
        return file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
      }
      return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    });

    if (validFiles.length === 0) {
      setUploadFeedback({
        type: 'error',
        message:
          uploadFileFormat === 'image'
            ? (isSo ? 'Fadlan dooro sawir sax ah (JPG, PNG, WEBP).' : 'Please select valid image files (JPG, PNG, WEBP).')
            : (isSo ? 'Fadlan dooro warqad PDF sax ah (.pdf).' : 'Please select valid PDF documents (.pdf).')
      });
      return;
    }

    setUploadFeedback(null);
    setStagedUploadFiles(prev => [...prev, ...validFiles]);
    if (interpreterFileInputRef.current) {
      interpreterFileInputRef.current.value = '';
    }
  };

  const handleConfirmUploadSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterpreterPatient) return;
    if (stagedUploadFiles.length === 0) {
      setUploadFeedback({
        type: 'error',
        message: isSo
          ? 'Fadlan marka hore dooro sawir ama warqad PDF ah.'
          : 'Please select an image or PDF document to upload.'
      });
      return;
    }

    setIsUploadingFile(true);
    setUploadFeedback(null);

    try {
      let updatedAttachments = [...(activeInterpreterPatient.medicalAttachments || [])];
      let cloudSyncedCount = 0;
      let localOnlyCount = 0;

      for (const file of stagedUploadFiles) {
        const { attachment, storedInCloud } = await processPatientUploadFile({
          file,
          category: uploadCategory,
          notes: uploadDescription,
          existingAttachments: updatedAttachments,
          uploadedByCode: matchedInterpreter?.translatorCode || activeInterpreterCode || 'COORD',
          uploadedByName: matchedInterpreter ? getTransName(matchedInterpreter) : 'Triage / Interpreter'
        });
        updatedAttachments = [attachment, ...updatedAttachments];
        if (storedInCloud) cloudSyncedCount++;
        else localOnlyCount++;
      }

      const updatedPatient: Patient = {
        ...activeInterpreterPatient,
        medicalAttachments: updatedAttachments
      };
      updatePatient(updatedPatient);

      const count = stagedUploadFiles.length;
      setStagedUploadFiles([]);
      setUploadDescription('');
      setIsAddUploadOpen(false);
      if (interpreterFileInputRef.current) {
        interpreterFileInputRef.current.value = '';
      }

      const msg =
        localOnlyCount > 0
          ? tr(
              `Uploaded ${count} file(s) under ${uploadCategory}. Large PDFs (${localOnlyCount}) cached locally for instant preview.`,
              `Waa la soo geliyay ${count} fayl (${uploadCategory}) — ${cloudSyncedCount} Cloud, ${localOnlyCount} kaydka qalabka ah.`,
              `تم رفع ${count} ملف ضمن ${uploadCategory}.`,
              `${count} ፋይል(ሎች) በ${uploadCategory} ስር ተጭነዋል።`
            )
          : tr(
              `Successfully uploaded ${count} file(s) under ${uploadCategory}.`,
              `Si guul leh ayaa loogu daray ${count} fayl (${uploadCategory}).`,
              `تم رفع ${count} ملف بنجاح ضمن ${uploadCategory}.`,
              `${count} ፋይል(ሎች) በተሳካ ሁኔታ ተጭነዋል።`
            );

      setUploadFeedback({ type: 'success', message: msg });
      addNotification({
        title: tr('Diagnostic File Uploaded', 'Faylka Baadhitaanka Waa La Soo Geliyay', 'تم رفع الملف التشخيصي', 'የምርመራ ፋይል ተጭኗል'),
        message: `${getPatName(activeInterpreterPatient)} • ${uploadCategory} (+${count})`,
        type: 'success'
      });
    } catch (err: any) {
      setUploadFeedback({
        type: 'error',
        message: err?.message || (isSo ? 'Faylka lama soo gelin karin.' : 'Upload failed. Please verify the file format.')
      });
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handlePreviewAttachment = async (att: PatientMedicalAttachment) => {
    const resolved = await resolveAttachmentDataUrl(att);
    if (!resolved) {
      setUploadFeedback({
        type: 'error',
        message: isSo
          ? 'Faylkan weyn waxaa lagu kaydiyay qalabkii markii hore laga soo geliyay.'
          : 'This large attachment is stored in the local vault of the browser where it was originally uploaded.'
      });
      return;
    }
    setPreviewAttachment({ attachment: att, url: resolved });
  };

  const handleDownloadAttachment = async (att: PatientMedicalAttachment) => {
    const resolved = await resolveAttachmentDataUrl(att);
    if (!resolved) {
      setUploadFeedback({
        type: 'error',
        message: isSo
          ? 'Faylkan lama soo dejin karo sababtoo ah qalab kale ayuu ku kaydsan yahay.'
          : 'File binary is cached on the original upload device.'
      });
      return;
    }
    const link = document.createElement('a');
    link.href = resolved;
    link.download = att.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteAttachment = async (att: PatientMedicalAttachment) => {
    if (!activeInterpreterPatient) return;
    if (att.localBlobKey) {
      await deleteLocalAttachmentBlob(att.localBlobKey);
    }
    const remaining = (activeInterpreterPatient.medicalAttachments || []).filter(item => item.id !== att.id);
    updatePatient({
      ...activeInterpreterPatient,
      medicalAttachments: remaining
    });
    if (previewAttachment?.attachment.id === att.id) {
      setPreviewAttachment(null);
    }
    setUploadFeedback({
      type: 'success',
      message: isSo ? `Faylka "${att.fileName}" waa la tirtiray.` : `Removed "${att.fileName}".`
    });
  };

  const handleSaveInterpreterWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterpreterPatient) return;

    const mappedStatus: CaseStatus =
      workingConsultState === 'Completed' && workingCaseStatus === 'Pending Triage'
        ? 'Completed'
        : workingCaseStatus;

    const updated: Patient = {
      ...activeInterpreterPatient,
      caseStatus: mappedStatus,
      interpreterConsultState: workingConsultState,
      interpreterTranslationNotes: workingTranslationNotes
    };
    updatePatient(updated);
    addNotification({
      title: tr('Interpreter Case Work Saved', 'Shaqada Turjubaanka Waa La Kaydiyay', 'تم حفظ عمل المترجم', 'የአስተርጓሚው ስራ ተቀምጧል'),
      message: `${getPatName(updated)} (${updated.patientCode}) · ${getConsultStateLabel(workingConsultState)}`,
      type: 'success'
    });
    setUploadFeedback({
      type: 'success',
      message: tr(
        `Saved consultation state (${getConsultStateLabel(workingConsultState)}) and clinical notes.`,
        `Waa la kaydiyay xaaladda (${getConsultStateLabel(workingConsultState)}) iyo qoraalka turjubaanka.`,
        `تم حفظ حالة المعاينة والملاحظات السريرية بنجاح.`,
        `የምክክር ሁኔታው እና ማስታወሻዎቹ ተቀምጠዋል።`
      )
    });
  };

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

  const listViewVisible = !selectedPatient && !triagePatient && !activeInterpreterPatient;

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

      {/* TAB 2: CASE TRIAGE & INTERPRETER WORKSPACE */}
      {activeTab === 'Case Triage & Assignment' && (() => {
        const visiblePatients = matchedInterpreter
          ? patients.filter(p => p.assignedTranslatorId === matchedInterpreter.id)
          : showAllCoordinatorCases
          ? patients
          : [];

        const filteredTriagePatients = visiblePatients.filter(p => {
          const q = triageSearchQuery.trim().toLowerCase();
          if (!q) return true;
          return (
            getPatName(p).toLowerCase().includes(q) ||
            (p.patientCode || '').toLowerCase().includes(q) ||
            getPatComplaint(p).toLowerCase().includes(q) ||
            getPatSpecialty(p).toLowerCase().includes(q)
          );
        });

        return (
          <div className="space-y-6">
            {/* Top Interpreter Access Code Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                    {tr(
                      'Interpreter Case Workspace & Triage Access',
                      'Qaybta Turjubaanka & Maaraynta Kiisaska Bukaanka',
                      'بوابة المترجم الطبي وفرز الحالات',
                      'የህክምና ተርጓሚ እና የታካሚ ልየታ መስሪያ'
                    )}
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    {tr(
                      'Enter Interpreter Code to View Assigned Patients',
                      'Geli Code-kaaga Turjubaanka si aad u Hesho Bukaannada Lagugu Qoondeeyay',
                      'أدخل رمز المترجم لعرض المرضى المسندين إليك',
                      'የተመደቡልዎትን ታካሚዎች ለማየት የአስተርጓሚ ኮድዎን ያስገቡ'
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tr(
                      'Enter your assigned code (e.g., MB-TRN-201, MB-TRN-202, MB-TRN-203) to open each patient workspace and upload doctor photos or PDF/image documents.',
                      'Geli lambarkaaga gaarka ah (tusaale: MB-TRN-201, MB-TRN-202, MB-TRN-203), kadib guji bukaan kasta si aad ugu shaqayso una soo geliso sawirrada dhakhtarka iyo waraaqaha PDF/Image.',
                      'أدخل رمزك المخصص ثم اضغط على أي مريض لفتح نافذة العمل ورفع صور الطبيب والوثائق بصيغة PDF أو صور.',
                      'የተሰጠዎትን ኮድ ያስገቡና በእያንዳንዱ ታካሚ ላይ ጠቅ በማድረግ የሐኪም ፎቶዎችን እና የPDF/ምስል ሰነዶችን ይጫኑ።'
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (matchedInterpreter) handleClearInterpreterCode();
                      setShowAllCoordinatorCases(prev => !prev);
                    }}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showAllCoordinatorCases && !matchedInterpreter
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {showAllCoordinatorCases && !matchedInterpreter
                      ? tr('Coordinator View: All Cases (On)', 'Muuqaalka Maamulka: Dhammaan Kiisaska (Furman)', 'عرض المنسق: جميع الحالات', 'የአስተባባሪ እይታ፡ ሁሉም ጉዳዮች')
                      : tr('Coordinator: Show All Cases', 'Maamulka: Eeg Dhammaan Kiisaska', 'عرض جميع الحالات للمنسق', 'ሁሉንም ጉዳዮች አሳይ')}
                  </button>
                </div>
              </div>

              {/* Code Input Form */}
              <form onSubmit={handleInterpreterCodeSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <KeyRound size={17} className="absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 text-purple-600 dark:text-purple-400 pointer-events-none" />
                  <input
                    type="text"
                    value={interpreterCodeInput}
                    onChange={e => {
                      setInterpreterCodeInput(e.target.value);
                      if (interpreterCodeError) setInterpreterCodeError(null);
                    }}
                    placeholder={tr(
                      'Enter Interpreter Code (e.g., MB-TRN-201)...',
                      'Halkan ku qor Code-ka Turjubaanka (tusaale: MB-TRN-201)...',
                      'أدخل رمز المترجم هنا (مثال: MB-TRN-201)...',
                      'የአስተርጓሚ ኮድ ያስገቡ (ለምሳሌ፡ MB-TRN-201)...'
                    )}
                    className="w-full pl-11 pr-4 rtl:pl-4 rtl:pr-11 py-3 text-sm font-mono font-bold tracking-wide bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Search size={15} />
                    <span>{tr('Load My Patients', 'Soo Saar Bukaannadayda', 'عرض مرضاي', 'ታካሚዎቼን አምጣ')}</span>
                  </button>
                  {(activeInterpreterCode || interpreterCodeInput) && (
                    <button
                      type="button"
                      onClick={handleClearInterpreterCode}
                      className="px-4 py-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {tr('Clear', 'Masax', 'مسح', 'አጽዳ')}
                    </button>
                  )}
                </div>
              </form>

              {interpreterCodeError && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>{interpreterCodeError}</span>
                </div>
              )}

              {/* Active Interpreter Identity Summary Bar */}
              {matchedInterpreter && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-purple-600/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center justify-center shrink-0">
                      <Languages size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                          {getTransName(matchedInterpreter)}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                          {matchedInterpreter.translatorCode}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                          {visiblePatients.length} {isSo ? 'Bukaan oo Lagugu Qoondeeyay' : 'Assigned Patients'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {matchedInterpreter.languagePairs.join(' · ')}
                        {matchedInterpreter.certificationLevel ? ` · ${matchedInterpreter.certificationLevel}` : ''}
                      </div>
                    </div>
                  </div>

                  {visiblePatients.length > 0 && (
                    <div className="relative w-full md:w-72 shrink-0">
                      <Search size={14} className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={triageSearchQuery}
                        onChange={e => setTriageSearchQuery(e.target.value)}
                        placeholder={isSo ? 'Ka dhex raadi bukaannadaada...' : 'Filter your assigned patients...'}
                        className="w-full pl-9 pr-3 rtl:pl-3 rtl:pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* State 1: Waiting for Interpreter Code Entry */}
            {!matchedInterpreter && !showAllCoordinatorCases && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 sm:p-14 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 mx-auto flex items-center justify-center">
                  <Lock size={24} />
                </div>
                <div className="max-w-lg mx-auto space-y-1.5">
                  <h4 className="text-base font-black text-slate-900 dark:text-white">
                    {tr(
                      'Interpreter Verification Required',
                      'Xaqiijinta Code-ka Turjubaanka Ayaa Loo Baahan Yahay',
                      'مطلوب التحقق من رمز المترجم',
                      'የአስተርጓሚ ኮድ ማረጋገጫ ያስፈልጋል'
                    )}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {tr(
                      'Enter your personal interpreter code in the box above to securely load the patients assigned to you and upload clinical photos or PDF reports.',
                      'Geli code-kaaga gaarka ah ee turjubaanka sanduuqa kore si ay kuugu soo baxaan bukaannada laguu xilsaaray, una furto daaqadda shaqada ee sawirrada iyo waraaqaha PDF/Image.',
                      'أدخل رمز المترجم الخاص بك في الحقل أعلاه لعرض حالات المرضى المسندين إليك والبدء برفع الصور والتقارير.',
                      'የተመደቡልዎትን ታካሚዎች ለማየት እና የሐኪም ፎቶዎችንና የPDF ሰነዶችን ለመጫን ከላይ ባለው ሳጥን ውስጥ ኮድዎን ያስገቡ።'
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  {translators.slice(0, 4).map(trn => (
                    <button
                      key={trn.id}
                      type="button"
                      onClick={() => {
                        setInterpreterCodeInput(trn.translatorCode);
                        setActiveInterpreterCode(trn.translatorCode);
                        setInterpreterCodeError(null);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-purple-50 hover:text-purple-700 dark:hover:bg-purple-950/50 dark:hover:text-purple-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      {trn.translatorCode} · {getTransName(trn)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* State 2: Assigned Interpreter Patients Grid OR Coordinator All-Cases Grid */}
            {(matchedInterpreter || showAllCoordinatorCases) && (
              <>
                {filteredTriagePatients.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
                    <FolderOpen size={28} className="mx-auto text-slate-400" />
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isSo ? 'Bukaan lagugu qoondeeyay lama helin' : 'No assigned patients found'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {matchedInterpreter
                        ? (isSo
                          ? `Turjubaanka ${getTransName(matchedInterpreter)} (${matchedInterpreter.translatorCode}) hadda bukaan looma xilsaarin ama raadintaadu waxba ma keenin.`
                          : `No patients are currently assigned to ${getTransName(matchedInterpreter)} (${matchedInterpreter.translatorCode}) matching this filter.`)
                        : (isSo ? 'Ma jiraan bukaanno buuxiya raadinta.' : 'No patient records match your filter.')}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredTriagePatients.map(patient => {
                      const doc = doctors.find(d => d.id === patient.assignedDoctorId);
                      const trans = translators.find(t => t.id === patient.assignedTranslatorId);
                      const attachments = patient.medicalAttachments || [];
                      const imgCount = attachments.filter(a => a.fileType === 'image').length;
                      const pdfCount = attachments.filter(a => a.fileType === 'pdf').length;

                      return (
                        <div
                          key={patient.id}
                          onClick={() => openInterpreterWorkspace(patient)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openInterpreterWorkspace(patient);
                            }
                          }}
                          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer group text-left rtl:text-right focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={patient.avatarUrl || getInitialsAvatar(getPatName(patient))}
                                  alt={getPatName(patient)}
                                  className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                                    {patient.patientCode}
                                  </div>
                                  <h4 className="text-base font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate">
                                    {getPatName(patient)}
                                  </h4>
                                </div>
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
                              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                                {imgCount} {isSo ? 'Sawir' : 'Images'} · {pdfCount} PDF
                              </div>
                            </div>

                            <div className="mt-3 space-y-2 text-xs">
                              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                                <span className="text-slate-400">{isSo ? 'Xaaladda Dhakhtarka:' : 'Doctor State:'}</span>
                                {getConsultStateBadge(patient.interpreterConsultState)}
                              </div>
                              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                                <span className="text-slate-400">{isSo ? 'Marxaladda Kiiska:' : 'Case Stage:'}</span>
                                {getStatusBadge(patient.caseStatus)}
                              </div>
                              <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                                <span className="text-slate-400">{isSo ? 'Dhakhtarka:' : 'Specialist Doctor:'}</span>
                                <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                                  {doc ? getDocName(doc) : (isSo ? 'Sugaya Dhakhtar' : 'Pending Assignment')}
                                </span>
                              </div>
                              <div className="flex items-center justify-between py-1">
                                <span className="text-slate-400">{isSo ? 'Turjubaanka:' : 'Medical Interpreter:'}</span>
                                <span className="font-bold text-purple-600 dark:text-purple-400 truncate max-w-[180px]">
                                  {trans ? `${getTransName(trans)} (${trans.translatorCode})` : getPatLangPair(patient)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => openInterpreterWorkspace(patient)}
                              className="flex-1 flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Upload size={14} />
                              <span>{isSo ? 'Fur Daaqadda & Soo Geli Faylal' : 'Open Workspace & Upload'}</span>
                            </button>
                            {showAllCoordinatorCases && !matchedInterpreter && (
                              <button
                                type="button"
                                onClick={() => openTriageModal(patient)}
                                title={isSo ? 'U-qoondee Dhakhtar & Turjubaan' : 'Assign Doctor & Interpreter'}
                                className="px-3 py-2.5 rounded-xl text-xs font-bold bg-blue-600/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <Activity size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })()}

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

                    {/* Uploaded Doctor Photos & Patient PDF/Image Documents */}
                    {(() => {
                      const dossierAttachments = (patients.find(p => p.id === selectedPatient.id)?.medicalAttachments) || selectedPatient.medicalAttachments || [];
                      if (dossierAttachments.length === 0) return null;
                      return (
                        <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-700/70 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                              <Camera size={14} />
                              <span>{isSo ? 'Sawirrada Dhakhtarka & Waraaqaha (PDF / Image)' : 'Doctor Photos & Uploaded Documents (PDF / Image)'}</span>
                            </span>
                            <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums">
                              {dossierAttachments.length} {isSo ? 'Fayl' : 'Files'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {dossierAttachments.map(att => (
                              <div key={att.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {att.fileType === 'image' && att.dataUrl ? (
                                    <img src={att.dataUrl} alt={att.fileName} className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
                                  ) : (
                                    <div className="w-10 h-10 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                                      <FileText size={18} />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 dark:text-white truncate text-xs">{att.fileName}</div>
                                    <div className="text-[10px] text-slate-500 truncate">
                                      {att.category} · {formatFileSize(att.fileSizeBytes)}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadAttachment(att)}
                                  className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                                  title={isSo ? 'Soo Deji' : 'Download'}
                                >
                                  <Download size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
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

      {/* FULL PAGE WORKSPACE: PROFESSIONAL INTERPRETER CLINICAL UPLOAD & CONSULTATION PORTAL */}
      {activeInterpreterPatient && (() => {
        const patDoc = doctors.find(d => d.id === activeInterpreterPatient.assignedDoctorId);
        const patTrans = translators.find(t => t.id === activeInterpreterPatient.assignedTranslatorId);
        const allAttachments = activeInterpreterPatient.medicalAttachments || [];
        const filteredAttachments = allAttachments.filter(att => {
          if (attachmentFilter === 'Images') return att.fileType === 'image';
          if (attachmentFilter === 'PDFs') return att.fileType === 'pdf';
          return true;
        });

        return (
          <div className="space-y-6 animate-in fade-in duration-300 pb-10">
            {/* Top Breadcrumb Navigation & Primary Add Button */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={closeInterpreterWorkspace}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ArrowLeft size={15} className={isAr ? 'rotate-180' : ''} />
                  <span>{tr('Back to Case Triage', 'Ku noqo Bukaannadaada', 'العودة إلى فرز الحالات', 'ወደ ልየታ ተመለስ')}</span>
                </button>
                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 truncate">
                  <span>/</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {tr('Interpreter Workspace', 'Qaybta Shaqada Turjubaanka', 'مساحة عمل المترجم', 'የአስተርጓሚ መስሪያ ገጽ')}
                  </span>
                  <span>/</span>
                  <span className="font-mono font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                    {activeInterpreterPatient.patientCode}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const p = activeInterpreterPatient;
                    closeInterpreterWorkspace();
                    setSelectedPatient(p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye size={14} />
                  <span>{tr('View Dossier', 'Eeg Gal-caafimaadka', 'عرض الملف', 'መዝገብ ይመልከቱ')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddUploadOpen(prev => !prev);
                    setUploadFeedback(null);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus size={15} />
                  <span>{tr('Add Upload', 'Ku Dar Fayl (Add)', 'إضافة ملف', 'ፋይል ጨምር')}</span>
                </button>
              </div>
            </div>

            {/* Executive Patient & Consult State Header */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 text-white p-5 sm:p-7 border-b border-slate-800">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <img
                      src={activeInterpreterPatient.avatarUrl || getInitialsAvatar(getPatName(activeInterpreterPatient))}
                      alt={getPatName(activeInterpreterPatient)}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-purple-400/40 shadow-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded-md bg-purple-500/20 border border-purple-400/30 font-mono font-bold text-purple-200 tabular-nums">
                          {activeInterpreterPatient.patientCode}
                        </span>
                        {getPriorityBadge(getPatPriority(activeInterpreterPatient))}
                        {getStatusBadge(workingCaseStatus)}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white mt-2 tracking-tight">
                        {getPatName(activeInterpreterPatient)}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span>{activeInterpreterPatient.age} {isSo ? 'Jir' : 'Yrs'} · {activeInterpreterPatient.gender}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-blue-300 font-semibold">{getPatSpecialty(activeInterpreterPatient)}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-purple-300 font-semibold">{getPatLangPair(activeInterpreterPatient)}</span>
                        {patDoc && (
                          <>
                            <span className="text-slate-500">·</span>
                            <span>{isSo ? 'Dhakhtarka:' : 'Doctor:'} {getDocName(patDoc)}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Quick Consultation State Badge & Add Trigger */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2.5 shrink-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Consultation State', 'Xaaladda Bukaanka', 'حالة المعاينة', 'የምክክር ሁኔታ')}
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm px-3.5 py-2 rounded-xl border border-white/15 text-xs font-extrabold text-white">
                      {getConsultStateLabel(workingConsultState)}
                    </div>
                    {patTrans && (
                      <div className="text-[11px] font-mono text-purple-300 tabular-nums">
                        {getTransName(patTrans)} · {patTrans.translatorCode}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Feedback Banner */}
              {uploadFeedback && !(isAddUploadOpen && uploadFeedback.type === 'error') && (
                <div className="px-5 sm:px-7 pt-5">
                  <div
                    className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 border ${
                      uploadFeedback.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {uploadFeedback.type === 'success' ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertTriangle size={16} className="shrink-0" />}
                      <span>{uploadFeedback.message}</span>
                    </div>
                    <button type="button" onClick={() => setUploadFeedback(null)} className="p-1 rounded-lg hover:bg-black/5 cursor-pointer">
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* MAIN 12-COLUMN PAGE BODY */}
              <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* LEFT COLUMN (5/12): Consultation State Dropdown, Workflow Stage, Patient Brief & Translation Notes */}
                <form onSubmit={handleSaveInterpreterWork} className="lg:col-span-5 space-y-5">
                  {/* Consultation State & Stage Controls */}
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-2">
                      <Activity size={16} />
                      <span>{tr('Consultation State & Case Status', 'Xaaladda Bukaanka & Heerka Kiiska', 'حالة المعاينة ومسار الملف', 'የምክክር ሁኔታ እና የጉዳይ ደረጃ')}</span>
                    </h4>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                        {tr(
                          'Doctor Consultation State *',
                          'Xaaladda La-kulanka Dhakhtarka *',
                          'حالة المعاينة مع الطبيب *',
                          'የሐኪም ምክክር ሁኔታ *'
                        )}
                      </label>
                      <select
                        value={workingConsultState}
                        onChange={e => setWorkingConsultState(e.target.value as InterpreterConsultState)}
                        className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        {INTERPRETER_CONSULT_STATES.map(st => (
                          <option key={st} value={st}>
                            {getConsultStateLabel(st)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                        {tr('Overall Triage Stage', 'Marxaladda Guud ee Kiiska', 'المرحلة العامة للملف', 'አጠቃላይ የጉዳይ ደረጃ')}
                      </label>
                      <select
                        value={workingCaseStatus}
                        onChange={e => setWorkingCaseStatus(e.target.value as CaseStatus)}
                        className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        {CASE_STATUSES.map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                        {tr(
                          'Case Description & Interpreter Clinical Notes',
                          'Faahfaahinta Guud & Qoraalka Turjumaadda',
                          'الوصف العام وملاحظات المترجم السريرية',
                          'አጠቃላይ መግለጫ እና የአስተርጓሚ ማስታወሻ'
                        )}
                      </label>
                      <textarea
                        rows={5}
                        value={workingTranslationNotes}
                        onChange={e => setWorkingTranslationNotes(e.target.value)}
                        placeholder={tr(
                          'Enter overall translated medical findings, doctor consultation notes, and patient instructions...',
                          'Ku qor warbixinta la turjumay ee dhakhtarka, faahfaahinta xaaladda bukaanka, iyo tilmaamaha muhiimka ah...',
                          'أدخل ملخص الترجمة الطبية وملاحظات استشارة الطبيب...',
                          'የተተረጎመውን የህክምና ማጠቃለያ እና የምክክር ማስታወሻ እዚህ ይጻፉ...'
                        )}
                        className="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      <CheckCircle2 size={15} />
                      <span>{tr('Save State & Description Notes', 'Kaydi Xaaladda & Faahfaahinta', 'حفظ الحالة والملاحظات', 'ሁኔታውን እና ማስታወሻውን አስቀምጥ')}</span>
                    </button>
                  </div>

                  {/* Patient Clinical Brief */}
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2.5">
                      <h4 className="font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <HeartPulse size={15} className="text-blue-600 dark:text-blue-400" />
                        <span>{tr('Patient Clinical Snapshot', 'Xogta Caafimaadka Bukaanka', 'ملخص الحالة السريرية', 'የታካሚው ክሊኒካዊ መረጃ')}</span>
                      </h4>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                        {activeInterpreterPatient.bloodGroup}
                      </span>
                    </div>

                    <div>
                      <div className="text-[11px] font-bold uppercase text-slate-400">
                        {tr('Chief Complaint', 'Cabashada Bukaanka', 'الشكوى الرئيسية', 'ዋና ቅሬታ')}
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                        {getPatComplaint(activeInterpreterPatient)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-bold uppercase text-slate-400">
                        {tr('Medical History', 'Taariikhda Xanuunka', 'التاريخ المرضي', 'የህክምና ታሪክ')}
                      </div>
                      <p className="mt-1 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {getPatSummary(activeInterpreterPatient) || (isSo ? 'Xog dheeri ah lama qorin.' : 'No clinical summary recorded.')}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70">
                        <div className="text-[10px] font-bold uppercase text-slate-400">{isSo ? 'Telefoonka' : 'Phone'}</div>
                        <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{activeInterpreterPatient.phone}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70">
                        <div className="text-[10px] font-bold uppercase text-rose-500">{isSo ? 'Xasaasiyadda' : 'Allergies'}</div>
                        <div className="font-bold text-rose-600 dark:text-rose-400 mt-0.5 truncate">
                          {activeInterpreterPatient.allergies || (isSo ? 'Majiro' : 'None Known')}
                        </div>
                      </div>
                    </div>
                  </div>
                </form>

                {/* RIGHT COLUMN (7/12): Uploaded Diagnostic Images & Documents + Inline Previewer */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <FolderOpen size={17} className="text-purple-600 dark:text-purple-400" />
                          <span>{tr('Uploaded Diagnostic Images & PDF Documents', 'Sawirrada & Waraaqaha La Soo Geliyay', 'الصور والوثائق الطبية المرفوعة', 'የተጫኑ የምርመራ ምስሎች እና PDF ሰነዶች')}</span>
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {allAttachments.length} {isSo ? 'Fayl ayaa ku keydsan bukaankan' : 'files attached to this clinical dossier'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg text-[11px] font-bold">
                          {(['All', 'Images', 'PDFs'] as const).map(f => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setAttachmentFilter(f)}
                              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                attachmentFilter === f
                                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {f === 'All'
                                ? `${isSo ? 'Dhammaan' : 'All'} (${allAttachments.length})`
                                : f === 'Images'
                                ? `${isSo ? 'Sawirro' : 'Images'} (${allAttachments.filter(a => a.fileType === 'image').length})`
                                : `PDF (${allAttachments.filter(a => a.fileType === 'pdf').length})`}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAddUploadOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus size={14} />
                          <span>{tr('Add', 'Ku Dar', 'إضافة', 'ጨምር')}</span>
                        </button>
                      </div>
                    </div>

                    {filteredAttachments.length === 0 ? (
                      <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center">
                          <FilePlus2 size={22} />
                        </div>
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {isSo ? 'Weli wax fayl ah looma soo gelin bukaankan' : 'No diagnostic images or documents uploaded yet'}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                            {isSo
                              ? 'Riix badhanka "Ku Dar Fayl (Add)" si aad u doorato Diagnostic Modality, Sawir ama Document PDF ah, iyo faahfaahinta.'
                              : 'Click the "+ Add Upload" button to choose a Diagnostic Modality, select Image or PDF Document, attach the file, and enter a description.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAddUploadOpen(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white transition-colors cursor-pointer"
                        >
                          <Plus size={14} />
                          <span>{tr('Add First Diagnostic File', 'Ku Dar Faylkii Ugu Horreeyay', 'إضافة أول ملف تشخيصي', 'የመጀመሪያውን ፋይል ጨምር')}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredAttachments.map(att => (
                          <div
                            key={att.id}
                            className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                {att.fileType === 'image' && att.dataUrl ? (
                                  <img
                                    src={att.dataUrl}
                                    alt={att.fileName}
                                    onClick={() => handlePreviewAttachment(att)}
                                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer hover:opacity-90"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewAttachment(att)}
                                    className="w-14 h-14 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0 cursor-pointer hover:bg-rose-500/20"
                                  >
                                    <FileText size={22} />
                                  </button>
                                )}
                                <div className="min-w-0">
                                  <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                    {att.fileName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 tabular-nums">
                                    <span className="font-bold text-purple-600 dark:text-purple-400">{att.category}</span>
                                    <span>·</span>
                                    <span>{att.fileType === 'image' ? 'Image' : 'PDF Document'}</span>
                                    <span>·</span>
                                    <span className="font-mono">{formatFileSize(att.fileSizeBytes)}</span>
                                    <span>·</span>
                                    <span>{new Date(att.uploadedAt).toLocaleDateString()}</span>
                                    {att.uploadedByCode && (
                                      <>
                                        <span>·</span>
                                        <span className="font-mono">{att.uploadedByCode}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handlePreviewAttachment(att)}
                                  title={isSo ? 'Eeg / Furi' : 'Preview'}
                                  className="p-2 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  <Eye size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadAttachment(att)}
                                  title={isSo ? 'Soo Deji' : 'Download'}
                                  className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  <Download size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAttachment(att)}
                                  title={isSo ? 'Tirtir' : 'Delete'}
                                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>

                            {att.notes && (
                              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                                {att.notes}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Image & PDF Previewer */}
                    {previewAttachment && (
                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-800 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {previewAttachment.attachment.fileName} · {previewAttachment.attachment.category}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleDownloadAttachment(previewAttachment.attachment)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[11px] hover:bg-blue-700 cursor-pointer"
                            >
                              <Download size={12} />
                              <span>{isSo ? 'Soo Deji' : 'Download'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewAttachment(null)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>

                        {previewAttachment.attachment.fileType === 'image' ? (
                          <div className="rounded-xl bg-slate-100 dark:bg-slate-950 p-2 flex items-center justify-center">
                            <img
                              src={previewAttachment.url}
                              alt={previewAttachment.attachment.fileName}
                              className="max-h-96 w-auto rounded-lg object-contain"
                            />
                          </div>
                        ) : (
                          <iframe
                            src={previewAttachment.url}
                            title={previewAttachment.attachment.fileName}
                            className="w-full h-96 rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Page Footer Bar */}
              <div className="px-5 sm:px-7 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {tr(
                      'Diagnostic images, PDF documents, and consultation states are saved directly to the patient dossier.',
                      'Sawirrada baadhitaanka, waraaqaha PDF, iyo xaaladda bukaanka si toos ah ayaa loogu kaydiyaa gal-caafimaadka.',
                      'يتم حفظ الصور التشخيصية ومستندات PDF وحالة المعاينة مباشرة في ملف المريض.',
                      'የምርመራ ምስሎች፣ የPDF ሰነዶች እና የምክክር ሁኔታዎች በቀጥታ በታካሚው መዝገብ ውስጥ ይቀመጣሉ።'
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closeInterpreterWorkspace}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                >
                  {tr('Return to Case Triage', 'Ku Noqo Liiska Bukaannadaada', 'العودة إلى فرز الحالات', 'ወደ ልየታ ዝርዝር ተመለስ')}
                </button>
              </div>
            </div>

            {/* POP-UP MODAL: ADD DIAGNOSTIC PHOTO OR DOCUMENT */}
            {isAddUploadOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="interpreter-upload-modal-title"
                onClick={e => {
                  if (e.target === e.currentTarget && !isUploadingFile) {
                    setIsAddUploadOpen(false);
                  }
                }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
              >
                <form
                  onSubmit={handleConfirmUploadSection}
                  className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
                >
                  {/* Pop-up Header */}
                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                        <FilePlus2 size={19} />
                      </div>
                      <div className="min-w-0">
                        <h3 id="interpreter-upload-modal-title" className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                          {tr('Add Diagnostic Photo or Document', 'Ku Dar Sawir ama Waraaq Baadhitaan', 'إضافة صورة أو وثيقة تشخيصية', 'የምርመራ ፎቶ ወይም ሰነድ ጨምር')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {activeInterpreterPatient.patientCode} · {getPatName(activeInterpreterPatient)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isUploadingFile}
                      onClick={() => setIsAddUploadOpen(false)}
                      className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      aria-label="Close upload modal"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Pop-up Scrollable Body */}
                  <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
                    {uploadFeedback?.type === 'error' && (
                      <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle size={15} className="shrink-0" />
                          <span>{uploadFeedback.message}</span>
                        </div>
                        <button type="button" onClick={() => setUploadFeedback(null)} className="p-1 rounded-lg hover:bg-black/5 cursor-pointer">
                          <X size={13} />
                        </button>
                      </div>
                    )}

                    {/* Step 1 & Step 2: Diagnostic Modality Dropdown + Image/Document 2-Option Selector */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('1. Diagnostic Modality / Category *', '1. Nooca Baadhitaanka (Diagnostic Modality / Category) *', '1. فئة / نوع الفحص التشخيصي *', '1. የምርመራ ዓይነት / ምድብ *')}
                        </label>
                        <div className="relative">
                          <FlaskConical size={15} className="absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 text-purple-600 dark:text-purple-400 pointer-events-none" />
                          <select
                            value={uploadCategory}
                            onChange={e => setUploadCategory(e.target.value as PatientAttachmentCategory)}
                            className="w-full pl-10 pr-4 rtl:pl-4 rtl:pr-10 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          >
                            {DIAGNOSTIC_MODALITIES.map(mod => (
                              <option key={mod} value={mod}>{mod}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('2. Choose File Option (Image or Document) *', '2. Kala Dooro: Sawir ama Document *', '2. اختر النوع (صورة أو مستند PDF) *', '2. የፋይል ዓይነት ይምረጡ (ምስል ወይም ሰነድ) *')}
                        </label>
                        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() => {
                              if (uploadFileFormat !== 'image') {
                                setUploadFileFormat('image');
                                setStagedUploadFiles([]);
                                setUploadFeedback(null);
                              }
                            }}
                            className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                              uploadFileFormat === 'image'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <FileImage size={15} />
                            <span>{tr('Image (Sawir)', 'Sawir (Image)', 'صورة (Image)', 'ምስል (Image)')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (uploadFileFormat !== 'document') {
                                setUploadFileFormat('document');
                                setStagedUploadFiles([]);
                                setUploadFeedback(null);
                              }
                            }}
                            className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                              uploadFileFormat === 'document'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <FileText size={15} />
                            <span>{tr('Document (PDF)', 'Waraaq (Document)', 'مستند (PDF)', 'ሰነድ (PDF)')}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Step 3: File Dropzone & Staged Files */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        {uploadFileFormat === 'image'
                          ? tr('3. Upload Image File(s) (JPG, PNG, WEBP) *', '3. Soo Geli Sawirrada (JPG, PNG, WEBP) *', '3. رفع ملفات الصور *', '3. የምስል ፋይሎችን ይጫኑ *')
                          : tr('3. Upload PDF Document(s) (.pdf) *', '3. Soo Geli Waraaqaha Document-ka (PDF) *', '3. رفع مستندات PDF *', '3. የPDF ሰነዶችን ይጫኑ *')}
                      </label>
                      <div
                        onDragOver={e => {
                          e.preventDefault();
                          setIsDragOverUpload(true);
                        }}
                        onDragLeave={() => setIsDragOverUpload(false)}
                        onDrop={e => {
                          e.preventDefault();
                          setIsDragOverUpload(false);
                          handleStageFilesForUpload(e.dataTransfer.files);
                        }}
                        onClick={() => interpreterFileInputRef.current?.click()}
                        className={`rounded-2xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
                          isDragOverUpload
                            ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/30'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-purple-400 dark:hover:border-purple-500'
                        }`}
                      >
                        <input
                          ref={interpreterFileInputRef}
                          type="file"
                          multiple
                          accept={uploadFileFormat === 'image' ? 'image/*' : '.pdf,application/pdf'}
                          onChange={e => handleStageFilesForUpload(e.target.files)}
                          className="hidden"
                        />
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-purple-600/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                            <Upload size={19} />
                          </div>
                          <div className="text-left rtl:text-right">
                            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              {uploadFileFormat === 'image'
                                ? tr('Click to select or drag & drop Doctor/Scan Images here', 'Guji ama soo jiid Sawirrada Dhakhtarka / Raajada', 'اضغط لاختيار أو اسحب الصور هنا', 'ምስሎችን ለመምረጥ ጠቅ ያድርጉ')
                                : tr('Click to select or drag & drop PDF Documents here', 'Guji ama soo jiid Waraaqaha PDF-ka', 'اضغط لاختيار أو اسحب مستندات PDF هنا', 'የPDF ሰነዶችን ለመምረጥ ጠቅ ያድርጉ')}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {uploadCategory} · {uploadFileFormat === 'image' ? 'JPG / PNG / WEBP' : 'PDF Document (.pdf)'}
                            </div>
                          </div>
                        </div>
                      </div>

                      {stagedUploadFiles.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {stagedUploadFiles.map((file, idx) => (
                            <div
                              key={`${file.name}-${idx}`}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-purple-300 dark:border-purple-700 text-xs font-semibold text-slate-800 dark:text-slate-100"
                            >
                              {uploadFileFormat === 'image' ? <Camera size={13} className="text-purple-600" /> : <FileText size={13} className="text-rose-600" />}
                              <span className="truncate max-w-[200px]">{file.name}</span>
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums">({formatFileSize(file.size)})</span>
                              <button
                                type="button"
                                onClick={() => setStagedUploadFiles(prev => prev.filter((_, i) => i !== idx))}
                                className="p-0.5 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Step 4: Large Description Textbox */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        {tr('4. Clinical Description & Interpreter Notes', '4. Faahfaahinta & Sharaxaadda Faylka (Description)', '4. الوصف الطبي وملاحظات المترجم', '4. የፋይሉ ዝርዝር መግለጫ')}
                      </label>
                      <textarea
                        rows={4}
                        value={uploadDescription}
                        onChange={e => setUploadDescription(e.target.value)}
                        placeholder={tr(
                          'Write a detailed description of the uploaded image or PDF document, doctor findings, translation remarks, or instructions...',
                          'Halkan ku qor faahfaahin buuxda oo ku saabsan sawirka ama warqadda PDF-ka, natiijada dhakhtarka, iyo wax kasta oo turjumaad u baahan...',
                          'اكتب وصفاً تفصيلياً للصورة أو المستند المرفق، ملاحظات الطبيب أو الترجمة...',
                          'ስለ ተጫነው ምስል ወይም PDF ሰነድ ዝርዝር መግለጫ እና የአስተርጓሚ ማስታወሻ እዚህ ይጻፉ...'
                        )}
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  {/* Pop-up Footer Actions */}
                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={isUploadingFile}
                      onClick={() => {
                        setIsAddUploadOpen(false);
                        setStagedUploadFiles([]);
                        setUploadDescription('');
                      }}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                    >
                      {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                    </button>
                    <button
                      type="submit"
                      disabled={isUploadingFile}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      {isUploadingFile ? <RefreshCw size={15} className="animate-spin" /> : <Upload size={15} />}
                      <span>
                        {isUploadingFile
                          ? tr('Uploading...', 'Waa la soo gelinayaa...', 'جاري الرفع...', 'በመጫን ላይ...')
                          : tr('Upload & Save Attachment', 'Soo Geli & Kaydi Faylka', 'رفع وحفظ المرفق', 'ፋይሉን ጫን እና አስቀምጥ')}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};
