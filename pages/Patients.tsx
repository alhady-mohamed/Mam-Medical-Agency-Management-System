import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  FlaskConical,
  Image as ImageIcon,
  ClipboardList
} from 'lucide-react';
import { useData } from '../services/dataService';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  Patient,
  CaseStatus,
  TriagePriority,
  InterpreterConsultState,
  PatientDepartmentVisit,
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

const AttachmentThumbnail: React.FC<{
  att: PatientMedicalAttachment;
  onClick?: () => void;
  sizeClass?: string;
}> = ({ att, onClick, sizeClass = 'w-14 h-14' }) => {
  const [resolvedUrl, setResolvedUrl] = React.useState<string | null>(att.dataUrl || null);

  React.useEffect(() => {
    let active = true;
    if (att.fileType === 'image') {
      if (att.dataUrl) {
        setResolvedUrl(att.dataUrl);
      } else if (att.localBlobKey) {
        resolveAttachmentDataUrl(att).then(url => {
          if (active && url) setResolvedUrl(url);
        });
      }
    }
    return () => {
      active = false;
    };
  }, [att.id, att.dataUrl, att.localBlobKey, att.fileType]);

  if (att.fileType === 'image' && resolvedUrl) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${sizeClass} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer hover:opacity-90 transition-opacity bg-slate-100 dark:bg-slate-800`}
        aria-label={`Preview ${att.fileName}`}
      >
        <img src={resolvedUrl} alt={att.fileName} className="w-full h-full object-cover" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${sizeClass} rounded-xl flex flex-col items-center justify-center shrink-0 cursor-pointer transition-colors border ${
        att.fileType === 'image'
          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 hover:bg-purple-500/20'
          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
      }`}
      aria-label={`Preview ${att.fileName}`}
    >
      {att.fileType === 'image' ? <FileImage size={20} /> : <FileText size={20} />}
    </button>
  );
};

const DIAGNOSTIC_MODALITIES: PatientAttachmentCategory[] = [
  'Doctor Photo & Clinical Notes',
  'Prescription & Medications',
  'Diagnostic Results & Answers',
  'Laboratory - Hematology',
  'Laboratory - Biochemistry',
  'Radiology - MRI / CT / X-Ray',
  'Cardiology - Echo / ECG',
  'Dental / Eye / Specialist Imaging',
  'Pathology & Biopsy',
  'Medical Document (PDF)'
];

const MEDICAL_DEPARTMENT_PRESETS = [
  { id: 'Cardiology & Cardiac Surgery', en: 'Cardiology & Cardiac Surgery', so: 'Wadnaha (Cardiology)', ar: 'أمراض القلب', am: 'የልብ ህክምና' },
  { id: 'Ophthalmology (Eye Care)', en: 'Ophthalmology (Eye Care)', so: 'Indhaha (Ophthalmology)', ar: 'طب وجراحة العيون', am: 'የዓይን ህክምና' },
  { id: 'Dental & Oral Surgery', en: 'Dental & Oral Surgery', so: 'Ilkaha & Afka (Dental)', ar: 'طب وجراحة الأسنان', am: 'የጥርስ ህክምና' },
  { id: 'ENT (Ear, Nose & Throat)', en: 'ENT (Ear, Nose & Throat)', so: 'Dhegta, Sanka & Cunaha (ENT)', ar: 'الأنف والأذن والحنجرة', am: 'የጆሮ፣ አፍንጫ እና ጉሮሮ' },
  { id: 'Orthopedics & Sports Medicine', en: 'Orthopedics & Spine', so: 'Lafaha & Kala-goysyada (Orthopedics)', ar: 'العظام والمفاصل', am: 'የአጥንት ህክምና' },
  { id: 'Neurology & Spine Surgery', en: 'Neurology & Spine Surgery', so: 'Maskaxda & Neerfaha (Neurology)', ar: 'الأمراض العصبية', am: 'የነርቭ ህክምና' },
  { id: 'Internal Medicine', en: 'Internal Medicine', so: 'Cudurrada Guud (Internal Medicine)', ar: 'الطب الباطني', am: 'የውስጥ ደዌ' },
  { id: 'Nephrology & Urology', en: 'Nephrology & Urology', so: 'Kelyaha & Kaadi-mareenka', ar: 'أمراض الكلى والمسالك', am: 'የኩላሊት ህክምና' },
  { id: 'Gastroenterology', en: 'Gastroenterology', so: 'Caloosha & Dheef-shiidka', ar: 'الجهاز الهضمي', am: 'የምግብ መፈጨት ህክምና' },
  { id: 'Dermatology', en: 'Dermatology', so: 'Maqaarka (Dermatology)', ar: 'الأمراض الجلدية', am: 'የቆዳ ህክምና' },
  { id: 'Pediatrics', en: 'Pediatrics', so: 'Carruurta (Pediatrics)', ar: 'طب الأطفال', am: 'የህጻናት ህክምና' },
  { id: 'Gynecology & Obstetrics', en: 'Gynecology & Obstetrics', so: 'Haweenka & Dhalmada', ar: 'النساء والولادة', am: 'የማህፀን እና ጽንስ' },
  { id: 'Oncology & Surgical Oncology', en: 'Oncology & Surgical Oncology', so: 'Kansarka (Oncology)', ar: 'الأورام', am: 'የካንሰር ህክምና' }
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
  const [patientViewTab, setPatientViewTab] = useState<'overview' | 'care' | 'clinical' | 'billing'>('overview');
  const [dossierPreviewAtt, setDossierPreviewAtt] = useState<{ attachment: PatientMedicalAttachment; url: string } | null>(null);
  const [triagePatient, setTriagePatient] = useState<Patient | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [showPatientFormModal, setShowPatientFormModal] = useState(false);

  useEffect(() => {
    setPatientViewTab('overview');
    setDossierPreviewAtt(null);
  }, [selectedPatient?.id]);

  // Interpreter Case Triage Portal State
  const [interpreterCodeInput, setInterpreterCodeInput] = useState('');
  const [activeInterpreterCode, setActiveInterpreterCode] = useState('');
  const [interpreterCodeError, setInterpreterCodeError] = useState<string | null>(null);
  const [showAllCoordinatorCases, setShowAllCoordinatorCases] = useState(false);
  const [triageSearchQuery, setTriageSearchQuery] = useState('');
  const [consultStateFilter, setConsultStateFilter] = useState<'All' | InterpreterConsultState>('All');

  // Interpreter Patient Working Page State
  const [activeInterpreterPatientId, setActiveInterpreterPatientId] = useState<string | null>(null);
  const [workingCaseStatus, setWorkingCaseStatus] = useState<CaseStatus>('In Translation');
  const [workingConsultState, setWorkingConsultState] = useState<InterpreterConsultState>('Waiting for Doctor');
  const [activeDepartmentTab, setActiveDepartmentTab] = useState<string>('All');
  const [isAddDepartmentOpen, setIsAddDepartmentOpen] = useState(false);
  const [newDeptSelection, setNewDeptSelection] = useState<string>('Dental & Oral Surgery');
  const [newDeptCustomName, setNewDeptCustomName] = useState('');
  const [newDeptDoctorName, setNewDeptDoctorName] = useState('');
  const [newDeptConsultState, setNewDeptConsultState] = useState<InterpreterConsultState>('Waiting for Doctor');
  const [newDeptNotes, setNewDeptNotes] = useState('');
  const [isAddUploadOpen, setIsAddUploadOpen] = useState(false);
  const [uploadDepartment, setUploadDepartment] = useState<string>('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<PatientAttachmentCategory>('Doctor Photo & Clinical Notes');
  const [uploadFileFormat, setUploadFileFormat] = useState<'mixed' | 'image' | 'document'>('mixed');
  const [stagedUploadFiles, setStagedUploadFiles] = useState<File[]>([]);
  const [uploadDescription, setUploadDescription] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);
  const [activeCaseGroupKey, setActiveCaseGroupKey] = useState<string | null>(null);
  const [caseModalFileFilter, setCaseModalFileFilter] = useState<'All' | 'Images' | 'PDFs'>('All');
  const [editingCaseGroup, setEditingCaseGroup] = useState<{
    groupKey: string;
    batchId?: string;
    attachmentIds: string[];
    title: string;
    department: string;
    category: PatientAttachmentCategory;
    notes: string;
  } | null>(null);
  const [stagedEditFiles, setStagedEditFiles] = useState<File[]>([]);
  const [isSavingCaseEdit, setIsSavingCaseEdit] = useState(false);
  const [deleteConfirmCaseGroup, setDeleteConfirmCaseGroup] = useState<{
    groupKey: string;
    title: string;
    attachments: PatientMedicalAttachment[];
  } | null>(null);
  const [isDeletingCaseGroup, setIsDeletingCaseGroup] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<{
    attachment: PatientMedicalAttachment;
    url: string;
    siblings?: PatientMedicalAttachment[];
  } | null>(null);
  const interpreterFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const editCaseFileInputRef = React.useRef<HTMLInputElement | null>(null);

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
    setConsultStateFilter('All');
  };

  const getDepartmentDisplayLabel = (deptName: string) => {
    const preset = MEDICAL_DEPARTMENT_PRESETS.find(
      p => p.id.toLowerCase() === deptName.trim().toLowerCase() || p.en.toLowerCase() === deptName.trim().toLowerCase()
    );
    if (!preset) return deptName;
    if (isSo) return preset.so;
    if (isAr) return preset.ar;
    if (isAm) return preset.am;
    return preset.en;
  };

  const getPatientDepartmentTracks = (patient: Patient): PatientDepartmentVisit[] => {
    const primarySpec = getPatSpecialty(patient);
    const assignedDoc = doctors.find(d => d.id === patient.assignedDoctorId);
    const baseTracks: PatientDepartmentVisit[] =
      patient.careDepartments && patient.careDepartments.length > 0
        ? [...patient.careDepartments]
        : [
            {
              id: `DEPT-PRIMARY-${patient.id}`,
              department: primarySpec,
              ...(assignedDoc && getDocName(assignedDoc) ? { doctorName: getDocName(assignedDoc) } : {}),
              consultState: patient.interpreterConsultState || 'Waiting for Doctor',
              addedAt: patient.registrationDate || patient.registeredDate || new Date().toISOString()
            }
          ];

    // Ensure any department referenced by uploaded files also appears as a track
    const seen = new Set(baseTracks.map(t => t.department.trim().toLowerCase()));
    for (const att of patient.medicalAttachments || []) {
      const attDept = (att.department || primarySpec).trim();
      if (attDept && !seen.has(attDept.toLowerCase())) {
        seen.add(attDept.toLowerCase());
        baseTracks.push({
          id: `DEPT-DERIVED-${attDept}`,
          department: attDept,
          consultState: 'Waiting for Doctor',
          addedAt: att.uploadedAt
        });
      }
    }
    return baseTracks;
  };

  const openInterpreterWorkspace = (patient: Patient) => {
    const primarySpec = getPatSpecialty(patient);
    const tracks = getPatientDepartmentTracks(patient);
    const initialDept = tracks[0]?.department || primarySpec;
    setSelectedPatient(null);
    setTriagePatient(null);
    setActiveInterpreterPatientId(patient.id);
    setWorkingCaseStatus(patient.caseStatus);
    setWorkingConsultState(tracks[0]?.consultState || patient.interpreterConsultState || 'Waiting for Doctor');
    setActiveDepartmentTab(initialDept);
    setUploadDepartment(initialDept);
    setIsAddDepartmentOpen(false);
    setNewDeptSelection('Dental & Oral Surgery');
    setNewDeptCustomName('');
    setNewDeptDoctorName('');
    setNewDeptConsultState('Waiting for Doctor');
    setNewDeptNotes('');
    setIsAddUploadOpen(false);
    setUploadTitle('');
    setUploadCategory('Doctor Photo & Clinical Notes');
    setUploadFileFormat('mixed');
    setStagedUploadFiles([]);
    setUploadDescription('');
    setActiveCaseGroupKey(null);
    setEditingCaseGroup(null);
    setStagedEditFiles([]);
    setDeleteConfirmCaseGroup(null);
    setUploadFeedback(null);
    setPreviewAttachment(null);
  };

  const closeInterpreterWorkspace = () => {
    setActiveInterpreterPatientId(null);
    setIsAddDepartmentOpen(false);
    setIsAddUploadOpen(false);
    setUploadTitle('');
    setUploadFileFormat('mixed');
    setStagedUploadFiles([]);
    setUploadDescription('');
    setActiveCaseGroupKey(null);
    setEditingCaseGroup(null);
    setStagedEditFiles([]);
    setDeleteConfirmCaseGroup(null);
    setPreviewAttachment(null);
    setUploadFeedback(null);
  };

  const isUploadFileImage = (file: File) =>
    file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);

  const isUploadFilePdf = (file: File) =>
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  const handleStageFilesForUpload = (files: FileList | File[] | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    if (incoming.length === 0) return;

    const validFiles = incoming.filter(file => {
      if (uploadFileFormat === 'image') return isUploadFileImage(file);
      if (uploadFileFormat === 'document') return isUploadFilePdf(file);
      return isUploadFileImage(file) || isUploadFilePdf(file);
    });

    if (validFiles.length === 0) {
      setUploadFeedback({
        type: 'error',
        message:
          uploadFileFormat === 'image'
            ? tr('Please select valid image files (JPG, PNG, WEBP).', 'Fadlan dooro sawir sax ah (JPG, PNG, WEBP).', 'يرجى اختيار ملفات صور صالحة (JPG, PNG, WEBP).', 'እባክዎ ትክክለኛ የምስል ፋይሎችን ይምረጡ።')
            : uploadFileFormat === 'document'
              ? tr('Please select valid PDF documents (.pdf).', 'Fadlan dooro warqad PDF sax ah (.pdf).', 'يرجى اختيار مستندات PDF صالحة (.pdf).', 'እባክዎ ትክክለኛ የPDF ሰነዶችን ይምረጡ።')
              : tr('Please select valid images (JPG, PNG, WEBP) or PDF documents (.pdf).', 'Fadlan dooro sawirro (JPG, PNG, WEBP) ama waraaqo PDF ah (.pdf).', 'يرجى اختيار صور أو مستندات PDF صالحة.', 'እባክዎ ትክክለኛ ምስሎችን ወይም PDF ሰነዶችን ይምረጡ።')
      });
      return;
    }

    setUploadFeedback(null);
    setStagedUploadFiles(prev => [...prev, ...validFiles]);
    if (interpreterFileInputRef.current) {
      interpreterFileInputRef.current.value = '';
    }
  };

  const handleAddDepartmentTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterpreterPatient) return;

    const chosenName =
      newDeptSelection === '__CUSTOM__'
        ? newDeptCustomName.trim()
        : newDeptSelection.trim();

    if (!chosenName) {
      setUploadFeedback({
        type: 'error',
        message: tr(
          'Please enter a department name.',
          'Fadlan geli magaca qaybta caafimaadka.',
          'يرجى إدخال اسم القسم الطبي.',
          'እባክዎ የህክምና ክፍል ስም ያስገቡ።'
        )
      });
      return;
    }

    const currentTracks = getPatientDepartmentTracks(activeInterpreterPatient);
    const existing = currentTracks.find(t => t.department.trim().toLowerCase() === chosenName.toLowerCase());
    if (existing) {
      setActiveDepartmentTab(existing.department);
      setUploadDepartment(existing.department);
      setIsAddDepartmentOpen(false);
      setNewDeptCustomName('');
      setNewDeptDoctorName('');
      setNewDeptNotes('');
      setUploadFeedback({
        type: 'success',
        message: tr(
          `Switched to ${getDepartmentDisplayLabel(existing.department)} workspace.`,
          `Waxaad u gudubtay qaybta ${getDepartmentDisplayLabel(existing.department)}.`,
          `تم الانتقال إلى قسم ${getDepartmentDisplayLabel(existing.department)}.`,
          `ወደ ${getDepartmentDisplayLabel(existing.department)} ክፍል ተቀይሯል።`
        )
      });
      return;
    }

    const newVisit: PatientDepartmentVisit = {
      id: `DEPT-${Date.now()}`,
      department: chosenName,
      ...(newDeptDoctorName.trim() ? { doctorName: newDeptDoctorName.trim() } : {}),
      consultState: newDeptConsultState,
      ...(newDeptNotes.trim() ? { notes: newDeptNotes.trim() } : {}),
      addedAt: new Date().toISOString(),
      addedByCode: matchedInterpreter?.translatorCode || activeInterpreterCode || 'COORD'
    };

    const updatedPatient: Patient = {
      ...activeInterpreterPatient,
      careDepartments: [...currentTracks, newVisit]
    };
    updatePatient(updatedPatient);

    setActiveDepartmentTab(newVisit.department);
    setUploadDepartment(newVisit.department);
    setWorkingConsultState(newVisit.consultState);
    setIsAddDepartmentOpen(false);
    setNewDeptCustomName('');
    setNewDeptDoctorName('');
    setNewDeptNotes('');
    setUploadFeedback({
      type: 'success',
      message: tr(
        `Added "${getDepartmentDisplayLabel(newVisit.department)}" department. You can now upload all photos, prescriptions, and PDF reports for this department.`,
        `Qaybta "${getDepartmentDisplayLabel(newVisit.department)}" waa la furay. Hadda waxaad soo gelin kartaa dhammaan sawirrada, daawooyinka, jawaabaha iyo waraaqaha PDF ee qaybtan.`,
        `تمت إضافة قسم "${getDepartmentDisplayLabel(newVisit.department)}". يمكنك الآن رفع الصور والوصفات والتقارير الخاصة بهذا القسم.`,
        `የ"${getDepartmentDisplayLabel(newVisit.department)}" ክፍል ተጨምሯል። አሁን ለዚህ ክፍል ፎቶዎችን እና የPDF ሰነዶችን መጫን ይችላሉ።`
      )
    });
    addNotification({
      title: tr('New Care Department Opened', 'Qayb Caafimaad oo Cusub Ayaa La Furay', 'تم فتح قسم علاجي جديد', 'አዲስ የህክምና ክፍል ተከፍቷል'),
      message: `${getPatName(updatedPatient)} • ${getDepartmentDisplayLabel(newVisit.department)}`,
      type: 'info'
    });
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

    const primarySpec = getPatSpecialty(activeInterpreterPatient);
    const targetDept = (uploadDepartment || (activeDepartmentTab !== 'All' ? activeDepartmentTab : primarySpec)).trim();

    setIsUploadingFile(true);
    setUploadFeedback(null);

    try {
      const existingList = [...(activeInterpreterPatient.medicalAttachments || [])];
      let runningAttachments = [...existingList];
      const uploadedBatch: PatientMedicalAttachment[] = [];
      const batchId = `CASE-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let cloudSyncedCount = 0;
      let localOnlyCount = 0;

      for (const file of stagedUploadFiles) {
        const { attachment, storedInCloud } = await processPatientUploadFile({
          file,
          batchId,
          department: targetDept,
          title: uploadTitle,
          category: uploadCategory,
          notes: uploadDescription,
          existingAttachments: runningAttachments,
          uploadedByCode: matchedInterpreter?.translatorCode || activeInterpreterCode || 'COORD',
          uploadedByName: matchedInterpreter ? getTransName(matchedInterpreter) : 'Triage / Interpreter'
        });
        uploadedBatch.push(attachment);
        runningAttachments = [...runningAttachments, attachment];
        if (storedInCloud) cloudSyncedCount++;
        else localOnlyCount++;
      }

      const updatedAttachments = [...uploadedBatch, ...existingList];

      const currentTracks = getPatientDepartmentTracks(activeInterpreterPatient);
      const hasTrack = currentTracks.some(t => t.department.trim().toLowerCase() === targetDept.toLowerCase());
      const updatedTracks = hasTrack
        ? currentTracks
        : [
            ...currentTracks,
            {
              id: `DEPT-${Date.now()}`,
              department: targetDept,
              consultState: 'Waiting for Doctor' as InterpreterConsultState,
              addedAt: new Date().toISOString(),
              addedByCode: matchedInterpreter?.translatorCode || activeInterpreterCode || 'COORD'
            }
          ];

      const updatedPatient: Patient = {
        ...activeInterpreterPatient,
        careDepartments: updatedTracks,
        medicalAttachments: updatedAttachments
      };
      updatePatient(updatedPatient);

      const count = stagedUploadFiles.length;
      setStagedUploadFiles([]);
      setUploadTitle('');
      setUploadFileFormat('mixed');
      setUploadDescription('');
      setActiveDepartmentTab(targetDept);
      setIsAddUploadOpen(false);
      if (interpreterFileInputRef.current) {
        interpreterFileInputRef.current.value = '';
      }

      const deptLabel = getDepartmentDisplayLabel(targetDept);
      const msg =
        localOnlyCount > 0
          ? tr(
              `Uploaded ${count} file(s) to ${deptLabel} (${uploadCategory}).`,
              `Waa la soo geliyay ${count} fayl qaybta ${deptLabel} (${uploadCategory}) — ${cloudSyncedCount} Cloud, ${localOnlyCount} kaydka qalabka ah.`,
              `تم رفع ${count} ملف إلى قسم ${deptLabel} (${uploadCategory}).`,
              `${count} ፋይል(ሎች) ወደ ${deptLabel} ተጭነዋል።`
            )
          : tr(
              `Successfully uploaded ${count} file(s) to ${deptLabel} (${uploadCategory}).`,
              `Si guul leh ayaa loogu daray ${count} fayl qaybta ${deptLabel} (${uploadCategory}).`,
              `تم رفع ${count} ملف بنجاح إلى قسم ${deptLabel} (${uploadCategory}).`,
              `${count} ፋይል(ሎች) በተሳካ ሁኔታ ወደ ${deptLabel} ተጭነዋል።`
            );

      setUploadFeedback({ type: 'success', message: msg });
      addNotification({
        title: tr('Diagnostic File Uploaded', 'Faylka Baadhitaanka Waa La Soo Geliyay', 'تم رفع الملف التشخيصي', 'የምርመራ ፋይል ተጭኗል'),
        message: `${getPatName(activeInterpreterPatient)} • ${deptLabel} · ${uploadCategory} (+${count})`,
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

  const handlePreviewAttachment = async (att: PatientMedicalAttachment, siblings?: PatientMedicalAttachment[]) => {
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
    setPreviewAttachment({ attachment: att, url: resolved, siblings });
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

  const handleDownloadAllAttachments = async (items: PatientMedicalAttachment[]) => {
    for (const att of items) {
      await handleDownloadAttachment(att);
      await new Promise(resolve => setTimeout(resolve, 180));
    }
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

  const openEditCaseModal = (group: {
    groupKey: string;
    title: string;
    department: string;
    category: PatientAttachmentCategory;
    notes: string;
    attachments: PatientMedicalAttachment[];
  }) => {
    const firstAtt = group.attachments[0];
    setEditingCaseGroup({
      groupKey: group.groupKey,
      batchId: firstAtt?.batchId || `CASE-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      attachmentIds: group.attachments.map(a => a.id),
      title: firstAtt?.title || '',
      department: group.department,
      category: group.category,
      notes: group.notes
    });
    setStagedEditFiles([]);
    setUploadFeedback(null);
  };

  const handleSaveCaseEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterpreterPatient || !editingCaseGroup) return;

    setIsSavingCaseEdit(true);
    setUploadFeedback(null);

    try {
      const targetIds = new Set(editingCaseGroup.attachmentIds);
      const cleanTitle = editingCaseGroup.title.trim();
      const cleanDept = editingCaseGroup.department.trim() || getPatSpecialty(activeInterpreterPatient);
      const cleanNotes = editingCaseGroup.notes.trim();
      const batchId = editingCaseGroup.batchId;

      const existingList = activeInterpreterPatient.medicalAttachments || [];
      const updatedExisting: PatientMedicalAttachment[] = existingList.map(item => {
        if (!targetIds.has(item.id)) return item;
        const { title: _oldTitle, notes: _oldNotes, batchId: _oldBatch, ...rest } = item;
        return {
          ...rest,
          ...(batchId ? { batchId } : {}),
          ...(cleanTitle ? { title: cleanTitle } : {}),
          department: cleanDept,
          category: editingCaseGroup.category,
          ...(cleanNotes ? { notes: cleanNotes } : {})
        };
      });

      let runningList = [...updatedExisting];
      const addedAttachments: PatientMedicalAttachment[] = [];

      for (const file of stagedEditFiles) {
        const { attachment } = await processPatientUploadFile({
          file,
          batchId,
          title: cleanTitle,
          department: cleanDept,
          category: editingCaseGroup.category,
          notes: cleanNotes,
          existingAttachments: runningList,
          uploadedByCode: matchedInterpreter?.translatorCode || activeInterpreterCode || 'COORD',
          uploadedByName: matchedInterpreter ? getTransName(matchedInterpreter) : 'Triage / Interpreter'
        });
        addedAttachments.push(attachment);
        runningList = [...runningList, attachment];
      }

      const finalAttachments = [...updatedExisting, ...addedAttachments];
      const currentTracks = getPatientDepartmentTracks(activeInterpreterPatient);
      const hasTrack = currentTracks.some(t => t.department.trim().toLowerCase() === cleanDept.toLowerCase());
      const updatedTracks = hasTrack
        ? currentTracks
        : [
            ...currentTracks,
            {
              id: `DEPT-${Date.now()}`,
              department: cleanDept,
              consultState: 'Waiting for Doctor' as InterpreterConsultState,
              addedAt: new Date().toISOString(),
              addedByCode: matchedInterpreter?.translatorCode || activeInterpreterCode || 'COORD'
            }
          ];

      updatePatient({
        ...activeInterpreterPatient,
        careDepartments: updatedTracks,
        medicalAttachments: finalAttachments
      });

      if (activeCaseGroupKey === editingCaseGroup.groupKey && batchId) {
        setActiveCaseGroupKey(`batch:${batchId}`);
      }

      setEditingCaseGroup(null);
      setStagedEditFiles([]);
      setUploadFeedback({
        type: 'success',
        message: tr(
          'Case record updated successfully.',
          'Xogta kiiska waa la cusboonaysiiyay.',
          'تم تحديث بيانات الحالة بنجاح.',
          'የጉዳዩ መረጃ በተሳካ ሁኔታ ተዘምኗል።'
        )
      });
    } catch (err: any) {
      setUploadFeedback({
        type: 'error',
        message: err?.message || (isSo ? 'Wax ka beddelka waa ku guuldaraystay.' : 'Failed to update case record.')
      });
    } finally {
      setIsSavingCaseEdit(false);
    }
  };

  const handleConfirmDeleteCaseGroup = async () => {
    if (!activeInterpreterPatient || !deleteConfirmCaseGroup) return;
    setIsDeletingCaseGroup(true);
    try {
      const idsToDelete = new Set(deleteConfirmCaseGroup.attachments.map(a => a.id));
      for (const att of deleteConfirmCaseGroup.attachments) {
        if (att.localBlobKey) {
          await deleteLocalAttachmentBlob(att.localBlobKey);
        }
      }
      const remaining = (activeInterpreterPatient.medicalAttachments || []).filter(item => !idsToDelete.has(item.id));
      updatePatient({
        ...activeInterpreterPatient,
        medicalAttachments: remaining
      });

      if (activeCaseGroupKey === deleteConfirmCaseGroup.groupKey) {
        setActiveCaseGroupKey(null);
      }
      if (previewAttachment && idsToDelete.has(previewAttachment.attachment.id)) {
        setPreviewAttachment(null);
      }

      const deletedTitle = deleteConfirmCaseGroup.title;
      setDeleteConfirmCaseGroup(null);
      setUploadFeedback({
        type: 'success',
        message: tr(
          `Deleted case "${deletedTitle}" and its files.`,
          `Kiiska "${deletedTitle}" iyo faylashiisii waa la tirtiray.`,
          `تم حذف الحالة "${deletedTitle}" وملفاتها.`,
          `ጉዳዩ "${deletedTitle}" እና ፋይሎቹ ተሰርዘዋል።`
        )
      });
    } finally {
      setIsDeletingCaseGroup(false);
    }
  };

  const handleConsultStateChange = (newState: InterpreterConsultState, targetDeptName?: string) => {
    setWorkingConsultState(newState);
    if (!activeInterpreterPatient) return;

    const currentTracks = getPatientDepartmentTracks(activeInterpreterPatient);
    const deptToUpdate =
      targetDeptName ||
      (activeDepartmentTab !== 'All' ? activeDepartmentTab : currentTracks[0]?.department || getPatSpecialty(activeInterpreterPatient));

    const updatedTracks = currentTracks.map(track =>
      track.department.trim().toLowerCase() === deptToUpdate.trim().toLowerCase()
        ? { ...track, consultState: newState }
        : track
    );

    const isPrimaryDept =
      deptToUpdate.trim().toLowerCase() === (currentTracks[0]?.department || getPatSpecialty(activeInterpreterPatient)).trim().toLowerCase();

    const mappedStatus: CaseStatus =
      newState === 'Completed' && workingCaseStatus === 'Pending Triage'
        ? 'Completed'
        : workingCaseStatus;

    const updated: Patient = {
      ...activeInterpreterPatient,
      caseStatus: mappedStatus,
      careDepartments: updatedTracks,
      ...(isPrimaryDept ? { interpreterConsultState: newState } : {})
    };
    updatePatient(updated);
    addNotification({
      title: tr('Consultation State Updated', 'Xaaladda Bukaanka Waa La Cusboonaysiiyay', 'تم تحديث حالة المعاينة', 'የምክክር ሁኔታ ተዘምኗል'),
      message: `${getPatName(updated)} (${getDepartmentDisplayLabel(deptToUpdate)}) · ${getConsultStateLabel(newState)}`,
      type: 'success'
    });
    setUploadFeedback({
      type: 'success',
      message: tr(
        `${getDepartmentDisplayLabel(deptToUpdate)} status updated to ${getConsultStateLabel(newState)}.`,
        `Xaaladda qaybta ${getDepartmentDisplayLabel(deptToUpdate)} waxaa loo beddelay: ${getConsultStateLabel(newState)}.`,
        `تم تحديث حالة قسم ${getDepartmentDisplayLabel(deptToUpdate)} إلى ${getConsultStateLabel(newState)}.`,
        `የ${getDepartmentDisplayLabel(deptToUpdate)} ሁኔታ ወደ ${getConsultStateLabel(newState)} ተቀይሯል።`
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
  const [patientAvatarUploadError, setPatientAvatarUploadError] = useState<string | null>(null);
  const patientAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const defaultPatientForm = {
    fullName: '',
    avatarUrl: '',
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
  };
  const [formData, setFormData] = useState(defaultPatientForm);

  useEffect(() => {
    if (!showPatientFormModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPatientFormModal(false);
        setEditingPatient(null);
        setPatientAvatarUploadError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPatientFormModal]);

  const processPatientAvatarFile = (file: File) => {
    setPatientAvatarUploadError(null);
    if (!file.type.startsWith('image/')) {
      setPatientAvatarUploadError(
        isSo
          ? 'Fadlan dooro fayl sawir ah (PNG, JPG, SVG, WEBP).'
          : 'Please select a valid image file (PNG, JPG, SVG, or WEBP).'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPatientAvatarUploadError(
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
        setFormData(prev => ({ ...prev, avatarUrl: result }));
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
          setFormData(prev => ({ ...prev, avatarUrl: result }));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        setFormData(prev => ({ ...prev, avatarUrl: canvas.toDataURL('image/jpeg', 0.88) }));
      };
      img.onerror = () => {
        setFormData(prev => ({ ...prev, avatarUrl: result }));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handlePatientAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processPatientAvatarFile(file);
    e.target.value = '';
  };

  const openNewPatientModal = () => {
    setEditingPatient(null);
    setPatientAvatarUploadError(null);
    setFormData(defaultPatientForm);
    setShowPatientFormModal(true);
  };

  const closePatientFormModal = () => {
    setShowPatientFormModal(false);
    setEditingPatient(null);
    setPatientAvatarUploadError(null);
  };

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

    const cleanName = formData.fullName.trim();
    const nameParts = cleanName.split(/\s+/);
    const firstName = nameParts[0] || cleanName;
    const lastName = nameParts.slice(1).join(' ') || '';
    const resolvedAvatar = formData.avatarUrl.trim() || getInitialsAvatar(cleanName);

    if (editingPatient) {
      const updated: Patient = {
        ...editingPatient,
        ...formData,
        fullName: cleanName,
        firstName,
        lastName,
        avatarUrl: formData.avatarUrl.trim() || editingPatient.avatarUrl || resolvedAvatar,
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
      closePatientFormModal();
      return;
    }

    const nextNum = patients.length + 105;
    const isDeviceOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const newPatient: Patient = {
      id: `PAT-${nextNum}-${Date.now().toString().slice(-4)}`,
      patientCode: `MB-PAT-2026-0${nextNum}`,
      ...formData,
      fullName: cleanName,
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
      avatarUrl: resolvedAvatar,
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
    closePatientFormModal();
  };

  const startEditPatient = (p: Patient) => {
    setEditingPatient(p);
    setPatientAvatarUploadError(null);
    setFormData({
      fullName: getPatName(p),
      avatarUrl: p.avatarUrl || '',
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
    setShowPatientFormModal(true);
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
    <div className="max-w-[1440px] mx-auto w-full space-y-6" dir={isAr ? 'rtl' : 'ltr'}>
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
          {availableTabs.filter(tab => tab.id !== 'New Patient Intake').map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setEditingPatient(null);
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

      {/* KPI Strip - Shown exclusively on Patient Registry tab */}
      {activeTab === 'Patient Registry' && (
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
      )}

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
                  type="button"
                  onClick={openNewPatientModal}
                  className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-sm active:scale-95 transition-all cursor-pointer shrink-0 whitespace-nowrap"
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

        const countWaiting = visiblePatients.filter(p => (p.interpreterConsultState || 'Waiting for Doctor') === 'Waiting for Doctor').length;
        const countInConsult = visiblePatients.filter(p => p.interpreterConsultState === 'In Consultation').length;
        const countDone = visiblePatients.filter(p => p.interpreterConsultState === 'Completed').length;

        const filteredTriagePatients = visiblePatients.filter(p => {
          const resolvedState: InterpreterConsultState = p.interpreterConsultState || 'Waiting for Doctor';
          const matchesConsultState = consultStateFilter === 'All' || resolvedState === consultStateFilter;
          const q = triageSearchQuery.trim().toLowerCase();
          if (!q) return matchesConsultState;
          const matchesQuery =
            getPatName(p).toLowerCase().includes(q) ||
            (p.patientCode || '').toLowerCase().includes(q) ||
            getPatComplaint(p).toLowerCase().includes(q) ||
            getPatSpecialty(p).toLowerCase().includes(q);
          return matchesConsultState && matchesQuery;
        });

        return (
          <div className="space-y-6">
            {/* Unified Interpreter Access & Triage Control Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-purple-600/20 text-white dark:text-purple-300 border border-slate-800 dark:border-purple-500/30 flex items-center justify-center shrink-0">
                      <Languages size={20} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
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
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                        {tr(
                          'Enter your assigned code (e.g., MB-TRN-201) to filter your cases, update consultation progress, and upload doctor photos or PDF documents.',
                          'Geli lambarkaaga gaarka ah (tusaale: MB-TRN-201) si ay kuugu soo baxaan bukaannada laguu xilsaaray, una soo geliso sawirrada dhakhtarka iyo waraaqaha PDF/Image.',
                          'أدخل رمزك المخصص لعرض المرضى المسندين إليك وتحديث حالة المعاينة ورفع الصور ومستندات PDF.',
                          'የተሰጠዎትን ኮድ ያስገቡና የተመደቡልዎትን ታካሚዎች ይክፈቱ፣ ሁኔታውን ያዘምኑ፣ ፎቶዎችን እና የPDF ሰነዶችን ይጫኑ።'
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (matchedInterpreter) handleClearInterpreterCode();
                      setShowAllCoordinatorCases(prev => !prev);
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-center ${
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

                {/* Code Input Form */}
                <form onSubmit={handleInterpreterCodeSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex-1">
                    <KeyRound size={16} className="absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 text-purple-600 dark:text-purple-400 pointer-events-none" />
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
                      className="w-full pl-11 pr-4 rtl:pl-4 rtl:pr-11 py-3 text-sm font-mono font-bold tracking-wide bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                    />
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="submit"
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              </div>

              {/* Integrated Footer State 1: Quick Interpreter Code Selection (No second stacked box) */}
              {!matchedInterpreter && !showAllCoordinatorCases && (
                <div className="px-5 sm:px-6 py-4 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <Lock size={15} className="text-purple-600 dark:text-purple-400 shrink-0" />
                    <span className="font-semibold">
                      {tr(
                        'Interpreter Verification Required · Select or type an assigned code:',
                        'Xaqiijinta Turjubaanka · Dooro ama ku qor mid ka mid ah koodhadhkan:',
                        'التحقق من المترجم · اختر أو أدخل رمز المترجم:',
                        'የአስተርጓሚ ማረጋገጫ · ኮድ ይምረጡ ወይም ያስገቡ፡'
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {translators.slice(0, 4).map(trn => (
                      <button
                        key={trn.id}
                        type="button"
                        onClick={() => {
                          setInterpreterCodeInput(trn.translatorCode);
                          setActiveInterpreterCode(trn.translatorCode);
                          setInterpreterCodeError(null);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-purple-400 hover:text-purple-700 dark:hover:text-purple-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {trn.translatorCode} · {getTransName(trn)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Integrated Footer State 2: Active Interpreter Identity + Consultation State Filter & Search */}
              {(matchedInterpreter || showAllCoordinatorCases) && (
                <div className="px-5 sm:px-6 py-4 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  {/* Left: Identity & Case Count */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs min-w-0">
                    {matchedInterpreter ? (
                      <>
                        <span className="font-black text-sm text-slate-900 dark:text-white">
                          {getTransName(matchedInterpreter)}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-mono font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                          {matchedInterpreter.translatorCode}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {matchedInterpreter.languagePairs.join(' · ')}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                          {visiblePatients.length} {isSo ? 'Bukaan' : 'Assigned'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-black text-sm text-slate-900 dark:text-white">
                          {tr('All Agency Cases (Coordinator Mode)', 'Dhammaan Kiisaska Hay’adda (Maamulka)', 'جميع الحالات (وضع المنسق)', 'ሁሉም ጉዳዮች (የአስተባባሪ እይታ)')}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                          {visiblePatients.length} {isSo ? 'Bukaan' : 'Patients'}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Right: Consultation State Segmented Filter + Search */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                    <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                      {(
                        [
                          { id: 'All', label: `${isSo ? 'Dhammaan' : 'All'} (${visiblePatients.length})` },
                          { id: 'Waiting for Doctor', label: `${isSo ? 'Sugaya' : 'Waiting'} (${countWaiting})` },
                          { id: 'In Consultation', label: `${isSo ? 'U Galay' : 'In Consult'} (${countInConsult})` },
                          { id: 'Completed', label: `${isSo ? 'Dhameeyay' : 'Done'} (${countDone})` }
                        ] as const
                      ).map(tabOpt => (
                        <button
                          key={tabOpt.id}
                          type="button"
                          onClick={() => setConsultStateFilter(tabOpt.id)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                            consultStateFilter === tabOpt.id
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {tabOpt.label}
                        </button>
                      ))}
                    </div>

                    {visiblePatients.length > 0 && (
                      <div className="relative w-full sm:w-60 shrink-0">
                        <Search size={14} className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={triageSearchQuery}
                          onChange={e => setTriageSearchQuery(e.target.value)}
                          placeholder={isSo ? 'Raadi bukaan...' : 'Filter patients...'}
                          className="w-full pl-9 pr-3 rtl:pl-3 rtl:pr-9 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Assigned Interpreter Patients Grid OR Coordinator All-Cases Grid */}
            {(matchedInterpreter || showAllCoordinatorCases) && (
              <>
                {filteredTriagePatients.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-2.5">
                    <FolderOpen size={28} className="mx-auto text-slate-400" />
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isSo ? 'Bukaan ku habboon lama helin' : 'No matching assigned patients'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      {matchedInterpreter
                        ? (isSo
                          ? `Majiro bukaan u diiwaangashan ${getTransName(matchedInterpreter)} (${matchedInterpreter.translatorCode}) oo buuxiya shaandhayntan.`
                          : `No patients assigned to ${getTransName(matchedInterpreter)} (${matchedInterpreter.translatorCode}) match your current filter.`)
                        : (isSo ? 'Ma jiraan bukaanno buuxiya raadinta.' : 'No patient records match your filter.')}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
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
                          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 dark:hover:border-purple-500/60 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer group text-left rtl:text-right focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <div className="space-y-4">
                            {/* Card Top Row: Identity + Priority */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={patient.avatarUrl || getInitialsAvatar(getPatName(patient))}
                                  alt={getPatName(patient)}
                                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                                    {patient.patientCode} · {patient.age} {isSo ? 'Jir' : 'Yrs'}
                                  </div>
                                  <h4 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate">
                                    {getPatName(patient)}
                                  </h4>
                                </div>
                              </div>
                              <div className="shrink-0">
                                {getPriorityBadge(getPatPriority(patient))}
                              </div>
                            </div>

                            {/* Clinical Summary (Clean unboxed typography, no nested card) */}
                            <div className="space-y-1">
                              <div className="text-xs font-bold text-blue-600 dark:text-blue-400 truncate">
                                {getPatSpecialty(patient)} · {getPatComplaint(patient)}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                {getPatSummary(patient) || (isSo ? 'Faahfaahin dheeri ah laguma qorin.' : 'Awaiting clinical summary notes.')}
                              </p>
                            </div>

                            {/* Clean Hairline-Divided Metadata Rows */}
                            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 text-xs">
                              <div className="flex items-center justify-between py-2 gap-2">
                                <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Xaaladda Dhakhtarka' : 'Consultation State'}</span>
                                {getConsultStateBadge(patient.interpreterConsultState)}
                              </div>
                              <div className="flex items-center justify-between py-2 gap-2">
                                <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Dhakhtarka' : 'Doctor'}</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                                  {doc ? getDocName(doc) : (isSo ? 'Sugaya Dhakhtar' : 'Pending Assignment')}
                                </span>
                              </div>
                              <div className="flex items-center justify-between py-2 gap-2">
                                <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Luuqadda & Faylasha' : 'Pair & Files'}</span>
                                <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums truncate max-w-[200px]">
                                  {trans ? trans.translatorCode : getPatLangPair(patient)} · {imgCount} {isSo ? 'Sawir' : 'Img'} · {pdfCount} PDF
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Card Action Footer */}
                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => openInterpreterWorkspace(patient)}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-slate-900 hover:bg-purple-600 dark:bg-purple-600 dark:hover:bg-purple-700 text-white transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Upload size={14} />
                              <span>{isSo ? 'Fur Daaqadda & Soo Geli Faylal' : 'Open Workspace & Upload'}</span>
                            </button>
                            {showAllCoordinatorCases && !matchedInterpreter && (
                              <button
                                type="button"
                                onClick={() => openTriageModal(patient)}
                                title={isSo ? 'U-qoondee Dhakhtar & Turjubaan' : 'Assign Doctor & Interpreter'}
                                className="px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-600 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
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
        </>
      )}

      {/* MODAL: PATIENT REGISTRY (PORTALED ABOVE HEADER & SIDEBAR WITH PROFILE PHOTO UPLOAD) */}
      {showPatientFormModal && typeof document !== 'undefined' && createPortal((() => {
        const previewName = formData.fullName.trim() || (isSo ? 'Bukaanka Cusub' : 'New Patient');
        const previewAvatar = formData.avatarUrl.trim() || getInitialsAvatar(previewName);
        const nextPatientCode = editingPatient?.patientCode || `MB-PAT-2026-0${patients.length + 105}`;

        return (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={closePatientFormModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="patient-registry-modal-title"
              className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Header */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-slate-800 border border-white/15 overflow-hidden shrink-0 shadow-md">
                    <img
                      src={previewAvatar}
                      alt={previewName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span className="font-mono font-semibold text-blue-300 tabular-nums">
                        {nextPatientCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formData.bloodGroup}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formData.priority}</span>
                    </div>
                    <h3
                      id="patient-registry-modal-title"
                      className="text-base sm:text-xl font-bold text-white tracking-tight truncate mt-0.5"
                    >
                      {editingPatient
                        ? (isSo ? `Cusboonaysii Xogta Bukaanka: ${getPatName(editingPatient)}` : `Update Patient Record: ${getPatName(editingPatient)}`)
                        : tr(
                            'Patient Registry & Clinical Intake',
                            'Diiwaangelinta Bukaanka & Xogta Caafimaadka',
                            'سجل المرضى والتسجيل السريري',
                            'የታካሚ መዝገብ እና ክሊኒካዊ ምዝገባ'
                          )}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {previewName} · {formData.requiredSpecialty} · {formData.requiredLanguagePair}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closePatientFormModal}
                  aria-label={isSo ? 'Xir' : 'Close'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleCreateOrUpdatePatient} className="flex-1 min-h-0 flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                  {!isOnline && (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0 mt-0.5">
                        <WifiOff size={16} />
                      </div>
                      <div className="flex-1 text-xs">
                        <div className="font-bold text-amber-900 dark:text-amber-100">
                          {isSo ? 'Diiwaan-gelinta Internet La\'aanta (Offline Vault Active)' : 'Offline Clinical Recording Active'}
                        </div>
                        <p className="mt-0.5 text-amber-700 dark:text-amber-300 leading-relaxed">
                          {isSo
                            ? 'Internet-ku hadda waa go\'an yahay. Xogta bukaankan waxaa lagu keydinayaa kaydka qalabkan si toos ahna loo sync-gareeyo marka khadku soo laabto.'
                            : 'Device is offline. Patient record will be saved in local vault and synced automatically when online.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Section 1: Patient Profile Photo & Identity */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Users size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '1. Patient Profile Photo & Identity',
                          '1. Sawirka Profile-ka & Aqoonsiga Bukaanka',
                          '1. الصورة الشخصية وبيانات المريض',
                          '1. የታካሚ መገለጫ ፎቶ እና መታወቂያ'
                        )}
                      </h4>
                    </div>

                    {/* Profile Photo Upload Dropzone */}
                    <div
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) processPatientAvatarFile(file);
                      }}
                      className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-4 transition-colors hover:border-blue-400 dark:hover:border-blue-600"
                    >
                      <input
                        ref={patientAvatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handlePatientAvatarFileChange}
                        className="hidden"
                      />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3.5 shrink-0">
                          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs shrink-0">
                            <img
                              src={previewAvatar}
                              alt="Patient profile preview"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="sm:hidden">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {isSo ? 'Sawirka Bukaanka' : 'Patient Profile Photo'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              PNG, JPG, WEBP, SVG
                            </p>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 w-full space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="hidden sm:block">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                {tr(
                                  'Patient Profile Photo',
                                  'Sawirka Profile-ka Bukaanka',
                                  'الصورة الشخصية للمريض',
                                  'የታካሚ መገለጫ ፎቶ'
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {isSo
                                  ? 'Soo geli sawirka bukaanka (PNG, JPG, SVG, WEBP — ugu badnaan 5MB) ama geli URL.'
                                  : 'Drag & drop or upload PNG, JPG, SVG, WEBP (max 5MB), or paste an image URL.'}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => patientAvatarInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Upload size={14} />
                                <span>{isSo ? 'Soo Geli Sawir' : 'Upload Photo'}</span>
                              </button>
                              {formData.avatarUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFormData(prev => ({ ...prev, avatarUrl: '' }));
                                    setPatientAvatarUploadError(null);
                                  }}
                                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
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
                              value={formData.avatarUrl.startsWith('data:') ? '' : formData.avatarUrl}
                              onChange={e => {
                                setPatientAvatarUploadError(null);
                                setFormData(prev => ({ ...prev, avatarUrl: e.target.value }));
                              }}
                              placeholder={
                                formData.avatarUrl.startsWith('data:')
                                  ? (isSo ? 'Sawirka bukaanka waa la soo geliyay ✓' : 'Uploaded photo ready ✓ (paste URL to replace)')
                                  : (isSo ? 'Ama halkan ku dheji URL-ka sawirka (https://...)' : 'Optional: paste image URL (https://...)')
                              }
                              className="w-full min-h-[36px] pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>

                          {patientAvatarUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {patientAvatarUploadError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Magaca Buuxa ee Bukaanka *' : 'Patient Full Name *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.fullName}
                          onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                          placeholder="e.g., Xaaji Cabdikariim Maxamuud"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                            {isSo ? 'Da\'da *' : 'Age *'}
                          </label>
                          <input
                            type="number"
                            required
                            min={0}
                            max={120}
                            value={formData.age}
                            onChange={e => setFormData({ ...formData, age: Number(e.target.value) })}
                            className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                            {isSo ? 'Jinsiga' : 'Gender'}
                          </label>
                          <select
                            value={formData.gender}
                            onChange={e => setFormData({ ...formData, gender: e.target.value as 'Male' | 'Female' })}
                            className="w-full min-h-[42px] px-2.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                            {isSo ? 'Dhiigga' : 'Blood'}
                          </label>
                          <select
                            value={formData.bloodGroup}
                            onChange={e => setFormData({ ...formData, bloodGroup: e.target.value })}
                            className="w-full min-h-[42px] px-2.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => (
                              <option key={bg} value={bg}>{bg}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Telefoonka Bukaanka *' : 'Patient Phone *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.phone}
                          onChange={e => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+252 61 ..."
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Email-ka (Ikhtiyaari)' : 'Email Address'}
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={e => setFormData({ ...formData, email: e.target.value })}
                          placeholder="patient@domain.com"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Lambarka Baasaboorka / Aqoonsiga' : 'Passport / National ID'}
                        </label>
                        <input
                          type="text"
                          value={formData.passportNumber}
                          onChange={e => setFormData({ ...formData, passportNumber: e.target.value })}
                          placeholder="SO-8839201"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Magaalada & Dalka' : 'City / Origin'}
                        </label>
                        <input
                          type="text"
                          value={formData.city}
                          onChange={e => setFormData({ ...formData, city: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Family Representative, Specialty & Referral Target */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Stethoscope size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '2. Triage Allocation, Language & Family Contact',
                          '2. Takhasuska, Turjumaadda & Xiriirka Qoyska',
                          '2. التخصص الطبي واللغة وممثل الأسرة',
                          '2. የህክምና ዘርፍ፣ ቋንቋ እና የቤተሰብ ተጠሪ'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Takhasuska Loo Baahan Yahay *' : 'Required Specialty *'}
                        </label>
                        <select
                          value={formData.requiredSpecialty}
                          onChange={e => setFormData({ ...formData, requiredSpecialty: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {SPECIALTIES.map(sp => (
                            <option key={sp} value={sp}>{sp}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Luuqadda Turjumaadda *' : 'Language Pair *'}
                        </label>
                        <select
                          value={formData.requiredLanguagePair}
                          onChange={e => setFormData({ ...formData, requiredLanguagePair: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {LANGUAGE_PAIRS.map(lp => (
                            <option key={lp} value={lp}>{lp}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Heerka Mudnaanta (Priority)' : 'Clinical Triage Priority'}
                        </label>
                        <select
                          value={formData.priority}
                          onChange={e => setFormData({ ...formData, priority: e.target.value as TriagePriority })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="Routine">Routine</option>
                          <option value="Urgent">Urgent</option>
                          <option value="Emergency">Emergency</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Cisbitaalka Loo Gudbinayo' : 'Target Referral Hospital'}
                        </label>
                        <input
                          type="text"
                          value={formData.destinationHospital}
                          onChange={e => setFormData({ ...formData, destinationHospital: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Xiriirka Gurmadka (Qoyska)' : 'Emergency Family Representative'}
                        </label>
                        <input
                          type="text"
                          value={formData.emergencyContactName}
                          onChange={e => setFormData({ ...formData, emergencyContactName: e.target.value })}
                          placeholder="Name & Relationship"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Telefoonka Qoyska / Gurmadka' : 'Emergency Contact Phone'}
                        </label>
                        <input
                          type="text"
                          value={formData.emergencyContactPhone}
                          onChange={e => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                          placeholder="+252 61 ..."
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Clinical Presentation, Vitals & Medical History */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <ClipboardList size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '3. Clinical Complaint, Vitals & Medical History',
                          '3. Cabashada Caafimaad, Vitals & Taariikhda Bukaanka',
                          '3. الشكوى الرئيسية والعلامات الحيوية والتاريخ المرضي',
                          '3. ዋናው ቅሬታ፣ የህይወት ምልክቶች እና የህክምና ታሪክ'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Cabashada Ugu Weyn (Chief Complaint) *' : 'Chief Medical Complaint *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.chiefComplaint}
                          onChange={e => setFormData({ ...formData, chiefComplaint: e.target.value })}
                          placeholder="e.g., Severe retrosternal chest pain radiating to left arm"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Calaamadaha Nololeed (Baseline Vitals)' : 'Baseline Vital Signs'}
                        </label>
                        <input
                          type="text"
                          value={formData.vitalSignsSummary}
                          onChange={e => setFormData({ ...formData, vitalSignsSummary: e.target.value })}
                          placeholder="BP 130/85 mmHg, HR 82 bpm, SpO2 98%, Temp 36.7°C"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Xasaasiyadda Daawada (Allergies)' : 'Known Allergies'}
                        </label>
                        <input
                          type="text"
                          value={formData.allergies}
                          onChange={e => setFormData({ ...formData, allergies: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Cudurrada Raaga (Chronic Conditions)' : 'Chronic Conditions'}
                        </label>
                        <input
                          type="text"
                          value={formData.chronicConditions}
                          onChange={e => setFormData({ ...formData, chronicConditions: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {isSo ? 'Faahfaahinta Taariikhda Caafimaadka (Clinical Dossier Summary)' : 'Detailed Clinical History & Referral Summary'}
                      </label>
                      <textarea
                        rows={3}
                        value={formData.clinicalSummary}
                        onChange={e => setFormData({ ...formData, clinicalSummary: e.target.value })}
                        placeholder="Summarize imaging findings, prior interventions, comorbidities, and referral objectives..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                      />
                    </div>
                  </section>
                </div>

                {/* Sticky Modal Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    {isSo ? '* Meelaha xiddigta leh waa khasab' : '* Required clinical intake fields'}
                  </span>
                  <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={closePatientFormModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {isSo ? 'Jooji' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className={`min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold text-white shadow-sm transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                        !isOnline ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700'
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
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}

      {/* FULL PAGE VIEW: COMPREHENSIVE & RESPONSIVE PATIENT DOSSIER */}
      {selectedPatient && !triagePatient && (() => {
        const livePatient = patients.find(p => p.id === selectedPatient.id) || selectedPatient;
        const patName = getPatName(livePatient);
        const patPriority = getPatPriority(livePatient);
        const patSpec = getPatSpecialty(livePatient);
        const patCity = getPatCity(livePatient);
        const patDest = getPatDestination(livePatient);
        const patLangPair = getPatLangPair(livePatient);
        const patComplaint = getPatComplaint(livePatient);
        const patSummary = getPatSummary(livePatient);

        const assignedDoc = doctors.find(d => d.id === livePatient.assignedDoctorId);
        const assignedTrans = translators.find(tItem => tItem.id === livePatient.assignedTranslatorId);
        const patientAppointments = (appointments || []).filter(
          a => a.patientId === livePatient.id || a.patientName === patName
        );
        const patientReports = (diagnosticReports || []).filter(
          r => r.patientId === livePatient.id || r.patientCode === livePatient.patientCode
        );
        const dossierAttachments = livePatient.medicalAttachments || [];

        const consultFee = livePatient.consultationFee ?? 150;
        const translationFee = livePatient.translationFee ?? 60;
        const agencyFee = livePatient.agencyFee ?? 100;
        const totalBilled = livePatient.totalBilled ?? (consultFee + translationFee + agencyFee);
        const totalPaid = livePatient.totalPaid ?? 0;
        const balance = Math.max(0, totalBilled - totalPaid);
        const paidPercent = totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 0;

        const pipelineStages: { key: CaseStatus; label: string }[] = [
          { key: 'Pending Triage', label: tr('Pending Triage', 'Sugitaanka Qiimeynta', 'قيد الفرز', 'ልየታ በመጠባበቅ ላይ') },
          { key: 'Assigned', label: tr('Team Assigned', 'Koox La Xilsaaray', 'تم تعيين الفريق', 'ቡድን ተመድቧል') },
          { key: 'In Translation', label: tr('In Translation', 'Turjumaad', 'قيد الترجمة', 'በትርጉም ላይ') },
          { key: 'Under Medical Review', label: tr('Medical Review', 'Eegista Dhakhtarka', 'مراجعة الطبيب', 'የሐኪም ግምገማ') },
          { key: 'Consultation Scheduled', label: tr('Consult Ready', 'Ballan Diyaar ah', 'موعد مجدول', 'ቀጠሮ ተይዟል') },
          { key: 'Completed', label: tr('Completed', 'Dhammaystiran', 'مكتمل', 'ተጠናቋል') }
        ];
        const isArchivedCase = livePatient.caseStatus === 'Archived';
        const currentStageIdx = isArchivedCase
          ? pipelineStages.length - 1
          : Math.max(0, pipelineStages.findIndex(s => s.key === livePatient.caseStatus));
        const stageProgressPct = Math.round(((currentStageIdx + 1) / pipelineStages.length) * 100);
        const isUrgentCase = patPriority === 'Urgent' || patPriority === 'Critical / Emergency';
        const hasAllergyAlert = Boolean(livePatient.allergies && livePatient.allergies.toLowerCase() !== 'none');

        const openDossierAttachmentPreview = async (att: PatientMedicalAttachment) => {
          const url = await resolveAttachmentDataUrl(att);
          if (!url) {
            await handleDownloadAttachment(att);
            return;
          }
          setDossierPreviewAtt({ attachment: att, url });
        };

        return (
          <div className="space-y-5 animate-in fade-in duration-300 pb-10" dir={isAr ? 'rtl' : 'ltr'}>
            {/* Top Responsive Navigation & Quick Actions */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ArrowLeft size={15} className={isAr ? 'rotate-180' : ''} />
                  <span>{tr('Back to Patients', 'Ku noqo Bukaannada', 'العودة إلى المرضى', 'ወደ ታካሚዎች ተመለስ')}</span>
                </button>
                <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 min-w-0">
                  <span>/</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {tr('Patient Dossier', 'Gal-caafimaadka Bukaanka', 'الملف الطبي للمريض', 'የታካሚ መዝገብ')}
                  </span>
                  <span>/</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums shrink-0">
                    {livePatient.patientCode}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer size={14} />
                  <span>{tr('Print', 'Daabac', 'طباعة', 'አትም')}</span>
                </button>
                {perms.update && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPatient(null);
                      startEditPatient(livePatient);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Edit3 size={14} />
                    <span>{tr('Edit Info', 'Wax ka beddel', 'تعديل البيانات', 'መረጃ አርትዕ')}</span>
                  </button>
                )}
                {perms.update && (
                  <button
                    type="button"
                    onClick={() => openTriageModal(livePatient)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Activity size={14} />
                    <span>{tr('Assign Care Team', 'Kala-sooc & U-qoondee', 'تعيين الفريق الطبي', 'የህክምና ቡድን መድብ')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Unified Patient Dossier Shell */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              {/* Executive Patient Header */}
              <div className="bg-slate-950 text-white px-5 pt-5 pb-0 sm:px-7 sm:pt-6 border-b border-slate-800">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-white/15 bg-slate-800 shrink-0">
                      <img
                        src={livePatient.avatarUrl || getInitialsAvatar(patName)}
                        alt={patName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span dir="ltr" className="font-mono font-bold text-blue-300 tabular-nums">
                          {livePatient.patientCode}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-semibold text-white">{livePatient.caseStatus}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className={`font-semibold ${isUrgentCase ? 'text-amber-300' : 'text-slate-300'}`}>
                          {patPriority}
                        </span>
                        {livePatient.bloodGroup && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="font-mono font-semibold text-rose-300">
                              {livePatient.bloodGroup}
                            </span>
                          </>
                        )}
                        {livePatient.isOfflineDraft && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="font-semibold text-amber-300">
                              {tr('Offline Draft', 'Gal Offline ah', 'مسودة غير متصلة', 'ከመስመር ውጭ')}
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight break-words">
                        {patName}
                      </h2>

                      <p className="text-xs sm:text-sm text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="tabular-nums">{livePatient.age} {tr('yrs', 'sano', 'سنة', 'ዓመት')}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>{livePatient.gender === 'Male' ? tr('Male', 'Lab', 'ذكر', 'ወንድ') : tr('Female', 'Dheddig', 'أنثى', 'ሴት')}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-slate-200">{livePatient.passportNumber || 'ID N/A'}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {livePatient.registrationDate || livePatient.registeredDate || '—'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Dossier Section Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] -mx-1 px-1">
                  {([
                    {
                      id: 'overview' as const,
                      label: tr('Overview & Vitals', 'Guudmar & Vitals', 'نظرة عامة', 'አጠቃላይ እይታ'),
                      icon: HeartPulse
                    },
                    {
                      id: 'care' as const,
                      label: tr('Care Team & Encounters', 'Kooxda & Ballamaha', 'الفريق والمواعيد', 'ቡድን እና ቀጠሮ'),
                      icon: Stethoscope,
                      count: patientAppointments.length
                    },
                    {
                      id: 'clinical' as const,
                      label: tr('Labs & Documents', 'Shaybaarka & Faylasha', 'المختبر والملفات', 'ላብራቶሪ እና ሰነዶች'),
                      icon: FlaskConical,
                      count: patientReports.length + dossierAttachments.length
                    },
                    {
                      id: 'billing' as const,
                      label: tr('Financial Summary', 'Xogta Maaliyadda', 'الملخص المالي', 'የክፍያ ማጠቃለያ'),
                      icon: CreditCard
                    }
                  ]).map(tab => {
                    const TabIcon = tab.icon;
                    const active = patientViewTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPatientViewTab(tab.id)}
                        className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-blue-400 text-white'
                            : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <TabIcon size={14} className={active ? 'text-blue-400' : 'text-slate-400'} />
                        <span>{tab.label}</span>
                        {typeof tab.count === 'number' && tab.count > 0 && (
                          <span className="font-mono text-[11px] tabular-nums text-slate-400">
                            ({tab.count})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Offline Draft Sync Notice */}
              {livePatient.isOfflineDraft && (
                <div className="bg-amber-500/10 border-b border-amber-500/20 px-5 sm:px-7 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-medium">
                    <Database size={15} className="text-amber-600 shrink-0" />
                    <span>
                      {tr(
                        'This patient record was logged offline and will sync automatically when online.',
                        'Bukaankan waxaa lagu diiwaan-geliyay internet la\'aan. Si toos ah ayuu u sync-garoobayaa marka shabakad la helo.',
                        'تم تسجيل ملف المريض دون اتصال بالإنترنت وستتم مزامنته تلقائياً.',
                        'ይህ መዝገብ ከመስመር ውጭ የተመዘገበ ሲሆን ኢንተርኔት ሲገኝ ይመሳሰላል።'
                      )}
                    </span>
                  </div>
                  {isOnline && (
                    <button
                      type="button"
                      onClick={async () => {
                        await triggerSync();
                        setSelectedPatient(prev => prev ? { ...prev, isOfflineDraft: false } : null);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                      <RefreshCw size={12} className={isOfflineSyncing ? 'animate-spin' : ''} />
                      <span>{tr('Sync Now', 'Sync Hadda', 'مزامنة الآن', 'አሁን አመሳስል')}</span>
                    </button>
                  )}
                </div>
              )}

              {/* 4-Column Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-slate-200 dark:border-slate-800 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 bg-slate-50/70 dark:bg-slate-900">
                <div className="p-4 sm:px-6">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {tr('Required Specialty', 'Takhasuska', 'التخصص المطلوب', 'የሚያስፈልገው ክፍል')}
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate" title={patSpec}>
                    {patSpec}
                  </p>
                </div>
                <div className="p-4 sm:px-6">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {tr('Destination Hospital', 'Isbitaalka Loo Dirayo', 'المستشفى المحال إليه', 'መድረሻ ሆስፒታል')}
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate" title={patDest}>
                    {patDest}
                  </p>
                </div>
                <div className="p-4 sm:px-6">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {tr('Encounters · Labs · Files', 'Ballamo · Shaybaar · Faylal', 'المواعيد · المختبر · الملفات', 'ቀጠሮ · ላብራቶሪ · ፋይሎች')}
                  </p>
                  <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {patientAppointments.length} · {patientReports.length} · {dossierAttachments.length}
                  </p>
                </div>
                <div className="p-4 sm:px-6">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {tr('Outstanding Balance', 'Haraaga Xisaabta', 'الرصيد المتبقي', 'ቀሪ ክፍያ')}
                  </p>
                  <p className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${balance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    ${balance.toLocaleString()} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({paidPercent}% {tr('paid', 'la bixiyay', 'مدفوع', 'ተከፍሏል')})</span>
                  </p>
                </div>
              </div>

              {/* Tab Content Body */}
              <div className="p-4 sm:p-6 lg:p-7 space-y-6 bg-slate-50/50 dark:bg-slate-950/40">
                {/* TAB 1: OVERVIEW & VITALS */}
                {patientViewTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Case Progress Track */}
                    <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('Referral Case Progression', 'Heerka Socodka Kiiska Bukaanka', 'مسار تقدم ملف المريض', 'የታካሚ ሪፈራል ሂደት')}
                        </h3>
                        <span className="font-mono text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
                          {stageProgressPct}% · {livePatient.caseStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                        {pipelineStages.map((stage, idx) => {
                          const done = idx < currentStageIdx || (livePatient.caseStatus === 'Completed' && idx === currentStageIdx);
                          const active = idx === currentStageIdx && livePatient.caseStatus !== 'Completed';
                          return (
                            <div
                              key={stage.key}
                              className={`p-3 rounded-xl border transition-colors ${
                                active
                                  ? 'bg-blue-50/80 dark:bg-blue-950/30 border-blue-500/60'
                                  : done
                                    ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                                    : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800/80 opacity-65'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-mono text-[11px] font-bold tabular-nums text-slate-400">
                                  0{idx + 1}
                                </span>
                                {done ? (
                                  <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                ) : active ? (
                                  <Clock size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
                                ) : (
                                  <span className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
                                )}
                              </div>
                              <p className={`text-xs font-semibold leading-snug ${active || done ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                                {stage.label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {/* Demographics & Contact */}
                    <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                        <Users size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>{tr('Personal Identity, Contact & Emergency Representative', 'Xogta Guud, Xiriirka & Wakiilka Qoyska', 'البيانات الشخصية وجهة الطوارئ', 'የግል መረጃ እና የአደጋ ጊዜ ተወካይ')}</span>
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                        <div className="space-y-1">
                          <dt className="text-slate-500 dark:text-slate-400">{tr('Phone & Email', 'Telefoonka & Email-ka', 'الهاتف والبريد', 'ስልክ እና ኢሜይል')}</dt>
                          <dd dir="ltr" className="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-sm">
                            <Phone size={13} className="text-blue-500 shrink-0" />
                            <span>{livePatient.phone || '—'}</span>
                          </dd>
                          <dd className="text-slate-500 dark:text-slate-400 truncate">
                            {livePatient.email || tr('No email on file', 'Email lama gelin', 'لا يوجد بريد إلكتروني', 'ኢሜይል የለም')}
                          </dd>
                        </div>

                        <div className="space-y-1">
                          <dt className="text-slate-500 dark:text-slate-400">{tr('Location & Nationality', 'Magaalada & Dhalashada', 'المدينة والجنسية', 'መኖሪያ እና ዜግነት')}</dt>
                          <dd className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-sm">
                            <MapPin size={13} className="text-emerald-500 shrink-0" />
                            <span className="truncate">{patCity}</span>
                          </dd>
                          <dd className="text-slate-500 dark:text-slate-400 truncate">
                            {tr('Nationality:', 'Jinsiyadda:', 'الجنسية:', 'ዜግነት:')} {livePatient.nationality || 'Somali'}
                          </dd>
                        </div>

                        <div className="space-y-1">
                          <dt className="text-slate-500 dark:text-slate-400">{tr('Language & Translation Pair', 'Luqadda & Turjumaadda', 'اللغة وزوج الترجمة', 'ቋንቋ እና ትርጉም')}</dt>
                          <dd className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-sm">
                            <Languages size={13} className="text-indigo-500 shrink-0" />
                            <span className="truncate">{livePatient.primaryLanguage || 'Somali'}</span>
                          </dd>
                          <dd className="text-slate-500 dark:text-slate-400 truncate">{patLangPair}</dd>
                        </div>

                        <div className="space-y-1">
                          <dt className="text-slate-500 dark:text-slate-400">{tr('Emergency Representative', 'Wakiilka Qoyska / Degdegga', 'جهة اتصال الطوارئ', 'የአደጋ ጊዜ ተወካይ')}</dt>
                          <dd className="font-bold text-slate-900 dark:text-white text-sm truncate">
                            {livePatient.emergencyContactName || tr('Not specified', 'Lama diiwaan-gelin', 'غير محدد', 'አልተገለጸም')}
                          </dd>
                          <dd dir="ltr" className="font-mono text-slate-600 dark:text-slate-300 truncate">
                            {livePatient.emergencyContactPhone || '—'}
                          </dd>
                        </div>
                      </dl>
                    </section>

                    {/* Clinical Presentation & Vitals */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <HeartPulse size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                            <span>{tr('Chief Complaint & Clinical Summary', 'Cabashada Ugu Weyn & Taariikhda Xanuunka', 'الشكوى الرئيسية والملخص السريري', 'ዋና ቅሬታ እና ክሊኒካዊ ማጠቃለያ')}</span>
                          </h3>
                          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">{patSpec}</span>
                        </div>
                        <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                          {patComplaint}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                          {patSummary || tr('No extended clinical summary recorded.', 'Faahfaahin dheeri ah laguma darin.', 'لا يوجد ملخص سريري إضافي مسجل.', 'ተጨማሪ ክሊኒካዊ ማጠቃለያ አልተመዘገበም።')}
                        </p>
                      </section>

                      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 text-xs">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            {tr('Baseline Vital Signs', 'Calaamadaha Nolosha (Vitals)', 'العلامات الحيوية', 'ወሳኝ ምልክቶች')}
                          </p>
                          <p className="mt-1.5 font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                            {livePatient.vitalSignsSummary || 'BP: 120/80 | HR: 74 bpm | SpO2: 98%'}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <AlertTriangle size={12} className={hasAllergyAlert ? 'text-rose-500' : 'text-slate-400'} />
                            <span>{tr('Known Allergies', 'Xasaasiyadda Daawooyinka', 'الحساسية الدوائية', 'የታወቁ አለርጂዎች')}</span>
                          </p>
                          <p className={`mt-1 font-bold text-sm ${hasAllergyAlert ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
                            {livePatient.allergies || tr('None Reported', 'Majiro xasaasiyad la ogyahay', 'لا توجد حساسية مسجلة', 'የተመዘገበ የለም')}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            {tr('Chronic Conditions', 'Cudurrada Raaga', 'الأمراض المزمنة', 'ሥር የሰደዱ ሕመሞች')}
                          </p>
                          <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200 text-sm">
                            {livePatient.chronicConditions || tr('None Reported', 'Majiro', 'لا يوجد', 'የለም')}
                          </p>
                        </div>
                      </section>
                    </div>

                    {/* Quick Care Team Preview */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{tr('Specialist Doctor', 'Dhakhtarka Takhasuska', 'الطبيب الاستشاري', 'ስፔሻሊስት ሐኪም')}</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                            {assignedDoc ? getDocName(assignedDoc) : tr('Unassigned', 'Lama xilsaarin', 'غير معين', 'ያልተመደበ')}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 truncate">
                            {assignedDoc ? assignedDoc.specialty : patSpec}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPatientViewTab('care')}
                          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                        >
                          {tr('View', 'Eeg', 'عرض', 'እይ')}
                        </button>
                      </div>

                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{tr('Medical Interpreter', 'Turjubaanka Caafimaadka', 'المترجم الطبي', 'የህክምና ተርጓሚ')}</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                            {assignedTrans ? getTransName(assignedTrans) : tr('Unassigned', 'Lama xilsaarin', 'غير معين', 'ያልተመደበ')}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 truncate">
                            {assignedTrans ? assignedTrans.languagePairs.join(', ') : patLangPair}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPatientViewTab('care')}
                          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                        >
                          {tr('View', 'Eeg', 'عرض', 'እይ')}
                        </button>
                      </div>

                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{tr('Referral Destination', 'Goobta Gudbinta', 'وجهة الإحالة', 'መድረሻ')}</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">{patDest}</p>
                          <p className="text-slate-500 dark:text-slate-400 truncate">
                            {patCity} → {livePatient.destinationCountry || 'Turkey'}
                          </p>
                        </div>
                        <Plane size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: CARE TEAM, DEPARTMENTS & ENCOUNTERS */}
                {patientViewTab === 'care' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                          <Stethoscope size={14} />
                          <span>{tr('Primary Specialist Doctor', 'Dhakhtarka Takhasuska', 'الطبيب الاستشاري', 'ስፔሻሊስት ሐኪም')}</span>
                        </p>
                        {assignedDoc ? (
                          <div className="space-y-1">
                            <p className="font-bold text-sm text-slate-900 dark:text-white">{getDocName(assignedDoc)}</p>
                            <p className="text-blue-600 dark:text-blue-400 font-semibold">{assignedDoc.specialty}</p>
                            <p className="text-slate-500 dark:text-slate-400">{assignedDoc.hospitalAffiliation} ({assignedDoc.country})</p>
                            <p className="text-[11px] font-mono text-slate-500 pt-1">
                              {tr('License:', 'Rukhsadda:', 'الترخيص:', 'ፈቃድ:')} {assignedDoc.licenseNumber}
                            </p>
                          </div>
                        ) : (
                          <p className="text-slate-500 dark:text-slate-400 italic py-2">
                            {tr('No specialist doctor assigned yet.', 'Weli dhakhtar looma qoondeyn kiiskan.', 'لم يتم تعيين طبيب بعد.', 'እስካሁን ሐኪም አልተመደበም።')}
                          </p>
                        )}
                      </section>

                      <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                          <Languages size={14} />
                          <span>{tr('Certified Medical Interpreter', 'Turjubaanka Caafimaadka', 'المترجم الطبي المعتمد', 'የህክምና ተርጓሚ')}</span>
                        </p>
                        {assignedTrans ? (
                          <div className="space-y-1">
                            <p className="font-bold text-sm text-slate-900 dark:text-white">{getTransName(assignedTrans)}</p>
                            <p className="text-indigo-600 dark:text-indigo-400 font-semibold">{assignedTrans.languagePairs.join(', ')}</p>
                            <p className="text-slate-500 dark:text-slate-400">{assignedTrans.certificationLevel || 'Certified Medical Interpreter'}</p>
                            <p dir="ltr" className="text-[11px] font-mono text-slate-500 pt-1">{assignedTrans.phone}</p>
                          </div>
                        ) : (
                          <p className="text-slate-500 dark:text-slate-400 italic py-2">
                            {tr('No medical interpreter assigned yet.', 'Weli turjubaan looma qoondeyn.', 'لم يتم تعيين مترجم بعد.', 'እስካሁን ተርጓሚ አልተመደበም።')}
                          </p>
                        )}
                      </section>

                      <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <Building2 size={14} />
                          <span>{tr('Referral Destination Hospital', 'Cisbitaalka Loo Dirayo', 'المستشفى المحال إليه', 'መድረሻ ሆስፒታል')}</span>
                        </p>
                        <div className="space-y-1">
                          <p className="font-bold text-sm text-slate-900 dark:text-white">{patDest}</p>
                          <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            {patCity} → {livePatient.destinationCountry || 'Turkey'}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 pt-1">
                            {tr('Current Stage:', 'Heerka Kiiska:', 'المرحلة الحالية:', 'አሁናዊ ደረጃ:')} <strong className="text-slate-800 dark:text-slate-200">{livePatient.caseStatus}</strong>
                          </p>
                        </div>
                      </section>
                    </div>

                    {livePatient.careDepartments && livePatient.careDepartments.length > 0 && (
                      <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <ClipboardList size={15} className="text-blue-600 dark:text-blue-400" />
                          <span>{tr('Department Care Pathways', 'Qaybaha Daryeelka Caafimaadka', 'مسارات الأقسام الطبية', 'የህክምና ክፍል ሂደቶች')}</span>
                        </h3>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                          {livePatient.careDepartments.map(track => (
                            <div key={track.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">{getDepartmentDisplayLabel(track.department)}</p>
                                {track.notes && <p className="text-slate-500 dark:text-slate-400 mt-0.5">{track.notes}</p>}
                              </div>
                              <div className="text-end">
                                <p className="font-semibold text-blue-600 dark:text-blue-400">{track.consultState}</p>
                                {track.doctorName && <p className="text-slate-500 dark:text-slate-400">{track.doctorName}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Calendar size={15} className="text-blue-600 dark:text-blue-400" />
                          <span>{tr('Linked Clinical Encounters & Appointments', 'Ballamaha & La-talinta Diiwaangashan', 'المواعيد والاستشارات المسجلة', 'የተመዘገቡ ቀጠሮዎች')}</span>
                        </h3>
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-500">
                          {patientAppointments.length}
                        </span>
                      </div>

                      {patientAppointments.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                          {tr('No linked clinical appointments recorded yet.', 'Weli majiraan ballamo ku xiran bukaankan.', 'لا توجد مواعيد مسجلة لهذا المريض بعد.', 'እስካሁን የተመዘገበ ቀጠሮ የለም።')}
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                          {patientAppointments.map(apt => (
                            <div key={apt.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">{apt.appointmentCode}</span>
                                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                                  <span className="font-bold text-slate-900 dark:text-white">{apt.type}</span>
                                </div>
                                <p className="text-slate-500 dark:text-slate-400">
                                  <span className="font-mono tabular-nums">{apt.date} ({apt.time})</span> · {apt.doctorName}
                                  {apt.icd10Code ? ` · ICD-10: ${apt.icd10Code}` : ''}
                                </p>
                                {apt.treatmentPlanSummary && (
                                  <p className="text-slate-600 dark:text-slate-300 mt-1">{apt.treatmentPlanSummary}</p>
                                )}
                              </div>
                              <span className="font-bold text-blue-600 dark:text-blue-400 shrink-0 self-start sm:self-center">
                                {apt.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* TAB 3: LABS & DOCUMENTS */}
                {patientViewTab === 'clinical' && (
                  <div className="space-y-6">
                    {livePatient.interpreterTranslationNotes && (
                      <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Languages size={15} className="text-blue-600 dark:text-blue-400" />
                            <span>{tr('Interpreter Translation Notes', 'Qoraalka Turjubaanka Caafimaadka', 'ملاحظات المترجم الطبي', 'የተርጓሚ ማስታወሻ')}</span>
                          </h3>
                          {livePatient.interpreterConsultState && (
                            <span className="font-semibold text-slate-600 dark:text-slate-300">{livePatient.interpreterConsultState}</span>
                          )}
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                          {livePatient.interpreterTranslationNotes}
                        </p>
                      </section>
                    )}

                    {/* Lab Reports */}
                    <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <FlaskConical size={15} className="text-emerald-600 dark:text-emerald-400" />
                          <span>{tr('Diagnostic & Laboratory Reports', 'Warbixinnada Baadhitaanka & Shaybaarka', 'تقارير المختبر والأشعة', 'የላብራቶሪ እና የምርመራ ውጤቶች')}</span>
                        </h3>
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-500">{patientReports.length}</span>
                      </div>

                      {patientReports.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                          {tr('No diagnostic laboratory reports recorded yet.', 'Weli warbixin shaybaar lagama hayo bukaankan.', 'لا توجد تقارير مختبر مسجلة بعد.', 'እስካሁን የተመዘገበ የላብራቶሪ ውጤት የለም።')}
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                          {patientReports.map(rep => (
                            <div key={rep.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{rep.reportCode}</span>
                                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                                    <span className="font-bold text-slate-900 dark:text-white">{rep.testTitle}</span>
                                  </div>
                                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                                    {rep.category} · <span className="font-mono tabular-nums">{rep.resultDate}</span>
                                    {rep.conclusionDiagnosis ? ` · ${rep.conclusionDiagnosis}` : ''}
                                  </p>
                                </div>
                                <span className={`font-bold shrink-0 ${rep.status === 'Critical Alert' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                  {rep.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Uploaded Doctor Photos & PDF/Image Documents */}
                    <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Camera size={15} className="text-purple-600 dark:text-purple-400" />
                          <span>{tr('Doctor Photos & Uploaded Documents', 'Sawirrada Dhakhtarka & Waraaqaha (PDF / Image)', 'صور الطبيب والملفات المرفوعة', 'የሐኪም ፎቶዎች እና የPDF ሰነዶች')}</span>
                        </h3>
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-500">
                          {dossierAttachments.length} {tr('Files', 'Fayl', 'ملفات', 'ፋይሎች')}
                        </span>
                      </div>

                      {dossierAttachments.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                          {tr('No clinical attachments or scans uploaded yet.', 'Weli wax sawir ama fayl PDF ah lama soo gelin.', 'لا توجد مرفقات أو ملفات طبية مرفوعة بعد.', 'እስካሁን የተጫነ ሰነድ ወይም ፎቶ የለም።')}
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {dossierAttachments.map(att => (
                            <div key={att.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <AttachmentThumbnail
                                  att={att}
                                  sizeClass="w-11 h-11"
                                  onClick={() => openDossierAttachmentPreview(att)}
                                />
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => openDossierAttachmentPreview(att)}
                                    className="font-bold text-slate-900 dark:text-white truncate text-xs text-start block w-full hover:underline cursor-pointer"
                                  >
                                    {att.title || att.fileName}
                                  </button>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    {getDepartmentDisplayLabel(att.department || patSpec)} · {formatFileSize(att.fileSizeBytes)}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDownloadAttachment(att)}
                                className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors shrink-0 cursor-pointer"
                                title={tr('Download', 'Soo Deji', 'تحميل', 'አውርድ')}
                              >
                                <Download size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* TAB 4: FINANCIAL SUMMARY */}
                {patientViewTab === 'billing' && (
                  <div className="space-y-5">
                    <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <CreditCard size={15} className="text-emerald-600 dark:text-emerald-400" />
                          <span>{tr('Financial Summary & Fee Breakdown', 'Xogta Maaliyadda & Faahfaahinta Kharashka', 'الملخص المالي وتفاصيل الرسوم', 'የፋይናንስ ማጠቃለያ እና ክፍያ')}</span>
                        </h3>
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                          {paidPercent}% {tr('Settled', 'La Bixiyay', 'مسدد', 'ተከፍሏል')}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                        <div className="p-4">
                          <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Total Billed', 'Wadarta Guud', 'إجمالي الفاتورة', 'ጠቅላላ ክፍያ')}</p>
                          <p className="text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">${totalBilled.toLocaleString()}</p>
                        </div>
                        <div className="p-4">
                          <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Total Paid', 'La Bixiyay', 'المبلغ المدفوع', 'የተከፈለ')}</p>
                          <p className="text-xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">${totalPaid.toLocaleString()}</p>
                        </div>
                        <div className="p-4">
                          <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Remaining Balance', 'Haraaga Dhiman', 'المتبقي', 'ቀሪ ሂሳብ')}</p>
                          <p className={`text-xl font-black font-mono tabular-nums mt-0.5 ${balance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            ${balance.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                          style={{ width: `${paidPercent}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <span className="text-slate-600 dark:text-slate-300">{tr('Doctor Consultation Fee', 'Khidmada Dhakhtarka', 'رسوم الاستشارة', 'የሐኪም ክፍያ')}</span>
                          <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">${consultFee.toLocaleString()}</span>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <span className="text-slate-600 dark:text-slate-300">{tr('Medical Translation', 'Khidmada Turjumaadda', 'رسوم الترجمة', 'የትርጉም ክፍያ')}</span>
                          <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">${translationFee.toLocaleString()}</span>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <span className="text-slate-600 dark:text-slate-300">{tr('Agency Coordination Fee', 'Khidmada Wakaaladda', 'رسوم التنسيق', 'የቢሮ አገልግሎት')}</span>
                          <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">${agencyFee.toLocaleString()}</span>
                        </div>
                      </div>
                    </section>
                  </div>
                )}
              </div>

              {/* Footer Compliance Strip */}
              <div className="px-4 sm:px-7 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {tr(
                      'Protected Health Information (PHI) — Authorized Clinical Personnel Only.',
                      'Xogta bukaankan waa mid sir ah oo u xaddidan hawl-wadeennada caafimaadka.',
                      'معلومات صحية محمية — للكادر الطبي المصرح له فقط.',
                      'የታካሚ ሚስጥራዊ መረጃ — ለተፈቀደላቸው ባለሙያዎች ብቻ።'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="min-h-[40px] px-5 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {tr('Return to Patient List', 'Ku noqo Liiska Bukaannada', 'العودة إلى قائمة المرضى', 'ወደ ታካሚዎች ዝርዝር ተመለስ')}
                </button>
              </div>
            </div>

            {/* Attachment Lightbox inside Patient View */}
            {dossierPreviewAtt && typeof document !== 'undefined' && createPortal(
              <div
                role="dialog"
                aria-modal="true"
                dir={isAr ? 'rtl' : 'ltr'}
                onClick={e => {
                  if (e.target === e.currentTarget) setDossierPreviewAtt(null);
                }}
                className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-sm"
              >
                <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {dossierPreviewAtt.attachment.title || dossierPreviewAtt.attachment.fileName}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {dossierPreviewAtt.attachment.category} · {formatFileSize(dossierPreviewAtt.attachment.fileSizeBytes)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(dossierPreviewAtt.attachment)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                      >
                        <Download size={14} />
                        <span>{tr('Download', 'Soo Deji', 'تحميل', 'አውርድ')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDossierPreviewAtt(null)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
                    {dossierPreviewAtt.attachment.fileType === 'image' ? (
                      <img
                        src={dossierPreviewAtt.url}
                        alt={dossierPreviewAtt.attachment.fileName}
                        className="max-h-[65vh] w-auto rounded-xl object-contain"
                      />
                    ) : (
                      <iframe
                        src={dossierPreviewAtt.url}
                        title={dossierPreviewAtt.attachment.fileName}
                        className="w-full h-[65vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
                      />
                    )}
                  </div>
                </div>
              </div>,
              document.body
            )}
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
        const primaryDepartment = getPatSpecialty(activeInterpreterPatient);
        const departmentTracks = getPatientDepartmentTracks(activeInterpreterPatient);
        const resolvedActiveDeptTrack =
          activeDepartmentTab === 'All'
            ? null
            : departmentTracks.find(t => t.department.trim().toLowerCase() === activeDepartmentTab.trim().toLowerCase()) || departmentTracks[0];
        const effectiveConsultState: InterpreterConsultState =
          resolvedActiveDeptTrack?.consultState || workingConsultState;

        const allAttachments = activeInterpreterPatient.medicalAttachments || [];
        const deptScopedAttachments =
          activeDepartmentTab === 'All'
            ? allAttachments
            : allAttachments.filter(att => {
                const attDept = (att.department || primaryDepartment).trim().toLowerCase();
                return attDept === activeDepartmentTab.trim().toLowerCase();
              });

        const caseSubmissions = (() => {
          const groupsMap = new Map<
            string,
            {
              groupKey: string;
              title: string;
              department: string;
              category: string;
              notes: string;
              uploadedAt: string;
              uploadedByCode: string;
              uploadedByName: string;
              attachments: PatientMedicalAttachment[];
            }
          >();

          for (const att of deptScopedAttachments) {
            const dept = (att.department || primaryDepartment).trim();
            const key = att.batchId
              ? `batch:${att.batchId}`
              : `legacy:${dept.toLowerCase()}||${att.category}||${(att.title || '').trim()}||${(att.notes || '').trim()}||${att.uploadedAt.slice(0, 16)}`;

            const existing = groupsMap.get(key);
            if (existing) {
              existing.attachments.push(att);
              if (att.uploadedAt > existing.uploadedAt) existing.uploadedAt = att.uploadedAt;
            } else {
              groupsMap.set(key, {
                groupKey: key,
                title: att.title?.trim() || att.category || att.fileName,
                department: dept,
                category: att.category,
                notes: att.notes?.trim() || '',
                uploadedAt: att.uploadedAt,
                uploadedByCode: att.uploadedByCode || '',
                uploadedByName: att.uploadedByName || '',
                attachments: [att]
              });
            }
          }

          return Array.from(groupsMap.values()).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
        })();

        const activeCaseGroup = activeCaseGroupKey
          ? caseSubmissions.find(g => g.groupKey === activeCaseGroupKey) || null
          : null;

        const activeDeptDisplayName =
          activeDepartmentTab === 'All'
            ? tr('All Medical Departments', 'Dhammaan Qaybaha Caafimaadka', 'جميع الأقسام الطبية', 'ሁሉም የህክምና ክፍሎች')
            : getDepartmentDisplayLabel(activeDepartmentTab);

        return (
          <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300 pb-10">
            {/* Top Navigation Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={closeInterpreterWorkspace}
                  className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ArrowLeft size={15} className={isAr ? 'rotate-180' : ''} />
                  <span>{tr('Back to Case Triage', 'Ku noqo Bukaannadaada', 'العودة إلى فرز الحالات', 'ወደ ልየታ ተመለስ')}</span>
                </button>
                <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 truncate">
                  <span aria-hidden="true">/</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">
                    {tr('Interpreter Workspace', 'Qaybta Shaqada Turjubaanka', 'مساحة عمل المترجم', 'የአስተርጓሚ መስሪያ ገጽ')}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span className="font-mono font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                    {activeInterpreterPatient.patientCode}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const p = activeInterpreterPatient;
                  closeInterpreterWorkspace();
                  setSelectedPatient(p);
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye size={14} />
                <span>{tr('View Dossier', 'Eeg Gal-caafimaadka', 'عرض الملف', 'መዝገብ ይመልከቱ')}</span>
              </button>
            </div>

            {/* Executive Patient & Consult State Header */}
            <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-4 sm:p-6 lg:p-7 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                  <img
                    src={activeInterpreterPatient.avatarUrl || getInitialsAvatar(getPatName(activeInterpreterPatient))}
                    alt={getPatName(activeInterpreterPatient)}
                    className="w-14 h-14 sm:w-18 sm:h-18 rounded-2xl object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-purple-300 tabular-nums">
                        {activeInterpreterPatient.patientCode}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      {getPriorityBadge(getPatPriority(activeInterpreterPatient))}
                      {getStatusBadge(workingCaseStatus)}
                    </div>
                    <h2 className="text-lg sm:text-2xl font-black text-white mt-1.5 tracking-tight truncate">
                      {getPatName(activeInterpreterPatient)}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                      <span>{activeInterpreterPatient.age} {isSo ? 'Jir' : 'Yrs'} · {activeInterpreterPatient.gender}</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-blue-300 font-semibold">{activeDeptDisplayName}</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-purple-300 font-semibold">{getPatLangPair(activeInterpreterPatient)}</span>
                    </p>
                  </div>
                </div>

                {/* Quick Consultation State Selector (tracks the active department) */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-2 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-800 lg:min-w-[240px]">
                  <label
                    htmlFor="header-consult-state-select"
                    className="text-[11px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap truncate max-w-[240px]"
                  >
                    {activeDepartmentTab !== 'All'
                      ? `${getDepartmentDisplayLabel(activeDepartmentTab)} · ${tr('State', 'Xaaladda', 'الحالة', 'ሁኔታ')}`
                      : tr('Consultation State', 'Xaaladda Bukaanka', 'حالة المعاينة', 'የምክክር ሁኔታ')}
                  </label>
                  <select
                    id="header-consult-state-select"
                    value={effectiveConsultState}
                    onChange={e =>
                      handleConsultStateChange(
                        e.target.value as InterpreterConsultState,
                        activeDepartmentTab !== 'All' ? activeDepartmentTab : undefined
                      )
                    }
                    className="w-full sm:w-56 lg:w-full min-h-[42px] bg-slate-800 hover:bg-slate-800/90 px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-extrabold text-white focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                  >
                    {INTERPRETER_CONSULT_STATES.map(st => (
                      <option key={st} value={st} className="bg-slate-900 text-white">
                        {getConsultStateLabel(st)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Balanced 4-Column Metadata Strip */}
              <div className="mt-5 pt-4 sm:pt-5 border-t border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 text-xs">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {isSo ? 'Nooca Dhiigga' : 'Blood Group'}
                  </div>
                  <div className="font-mono font-extrabold text-rose-400 mt-1 text-sm tabular-nums">
                    {activeInterpreterPatient.bloodGroup}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {isSo ? 'Telefoonka' : 'Phone'}
                  </div>
                  <div className="font-mono font-bold text-white mt-1 tabular-nums truncate">
                    {activeInterpreterPatient.phone}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {resolvedActiveDeptTrack?.doctorName ? (isSo ? 'Dhakhtarka Qaybtan' : 'Department Doctor') : (isSo ? 'Dhakhtarka' : 'Specialist Doctor')}
                  </div>
                  <div className="font-bold text-slate-100 mt-1 truncate">
                    {resolvedActiveDeptTrack?.doctorName || (patDoc ? getDocName(patDoc) : (isSo ? 'Sugaya Dhakhtar' : 'Pending Assignment'))}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {isSo ? 'Turjubaanka' : 'Assigned Interpreter'}
                  </div>
                  <div className="font-bold text-purple-300 mt-1 truncate tabular-nums">
                    {patTrans ? `${getTransName(patTrans)} · ${patTrans.translatorCode}` : getPatLangPair(activeInterpreterPatient)}
                  </div>
                </div>
              </div>
            </div>

            {/* MULTI-DEPARTMENT CARE TRACKS BAR */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:px-6 sm:py-4 shadow-xs space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Stethoscope size={16} className="text-purple-600 dark:text-purple-400 shrink-0" />
                    <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                      {tr(
                        'Patient Care Departments (Multi-Specialty Tracks)',
                        'Qaybaha Caafimaadka ee Bukaankan (Multi-Department)',
                        'الأقسام الطبية للمريض (متابعة متعددة التخصصات)',
                        'የታካሚው የህክምና ክፍሎች'
                      )}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {departmentTracks.length}{' '}
                    {isSo
                      ? 'qaybood oo caafimaad · Dooro qayb ama ku dar qayb cusub (sida Ilkaha, Indhaha, iwm.)'
                      : 'active medical departments · Switch tracks or add another specialty department'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUploadFeedback(null);
                    setIsAddDepartmentOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-800 dark:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus size={15} />
                  <span>{tr('Add Department', 'Ku Dar Qayb Cusub', 'إضافة قسم جديد', 'አዲስ ክፍል ጨምር')}</span>
                </button>
              </div>

              {/* Department Switcher Tabs */}
              <div className="flex items-center gap-1.5 p-1.5 bg-slate-100/90 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDepartmentTab('All');
                    setUploadDepartment(departmentTracks[0]?.department || primaryDepartment);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    activeDepartmentTab === 'All'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tr('All Departments', 'Dhammaan Qaybaha', 'جميع الأقسام', 'ሁሉም ክፍሎች')} ({allAttachments.length})
                </button>

                {departmentTracks.map(track => {
                  const deptCount = allAttachments.filter(
                    att => (att.department || primaryDepartment).trim().toLowerCase() === track.department.trim().toLowerCase()
                  ).length;
                  const isDeptActive = activeDepartmentTab.trim().toLowerCase() === track.department.trim().toLowerCase();
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        setActiveDepartmentTab(track.department);
                        setUploadDepartment(track.department);
                        setWorkingConsultState(track.consultState);
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums flex items-center gap-2 ${
                        isDeptActive
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <span>{getDepartmentDisplayLabel(track.department)}</span>
                      <span className={`font-mono text-[11px] ${isDeptActive ? 'text-purple-100' : 'text-slate-400'}`}>
                        ({deptCount})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Department Details Strip */}
              {resolvedActiveDeptTrack && (
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {getDepartmentDisplayLabel(resolvedActiveDeptTrack.department)}
                    </span>
                    {resolvedActiveDeptTrack.doctorName && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                        <span>{isSo ? 'Dhakhtarka:' : 'Doctor:'} {resolvedActiveDeptTrack.doctorName}</span>
                      </>
                    )}
                    {resolvedActiveDeptTrack.notes && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-md">{resolvedActiveDeptTrack.notes}</span>
                      </>
                    )}
                  </div>
                  <div className="shrink-0">
                    {getConsultStateBadge(resolvedActiveDeptTrack.consultState)}
                  </div>
                </div>
              )}
            </div>

            {/* Feedback Banner */}
            {uploadFeedback && !(isAddUploadOpen && uploadFeedback.type === 'error') && (
              <div
                className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 border ${
                  uploadFeedback.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {uploadFeedback.type === 'success' ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertTriangle size={16} className="shrink-0" />}
                  <span className="truncate">{uploadFeedback.message}</span>
                </div>
                <button type="button" onClick={() => setUploadFeedback(null)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer shrink-0">
                  <X size={14} />
                </button>
              </div>
            )}

            {/* MAIN WORKSPACE BODY: Complete Uploaded Case Submissions (Info + All Files Together) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <FolderOpen size={18} className="text-purple-600 dark:text-purple-400 shrink-0" />
                    <span className="truncate">
                      {activeDepartmentTab === 'All'
                        ? tr('Uploaded Cases, Clinical Info & Complete Files', 'Xogta Kiisaska & Dhammaan Faylasha La Soo Geliyay', 'الحالات المرفوعة والمعلومات والملفات الكاملة', 'የተጫኑ ጉዳዮች፣ መረጃዎች እና ሙሉ ፋይሎች')
                        : `${getDepartmentDisplayLabel(activeDepartmentTab)} — ${tr('Uploaded Cases & Files', 'Xogta & Dhammaan Faylasha', 'الحالات والملفات الكاملة', 'መረጃዎች እና ፋይሎች')}`}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {caseSubmissions.length}{' '}
                    {isSo ? 'kiis / xidhmo' : caseSubmissions.length === 1 ? 'case upload' : 'case uploads'}
                    {' · '}
                    {deptScopedAttachments.length}{' '}
                    {isSo ? 'fayl oo dhamaystiran (Sawirro & Waraaqo)' : 'complete files (Images & Documents)'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUploadDepartment(activeDepartmentTab !== 'All' ? activeDepartmentTab : (departmentTracks[0]?.department || primaryDepartment));
                    setIsAddUploadOpen(true);
                    setUploadFeedback(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus size={15} />
                  <span>{tr('Add Upload', 'Ku Dar Fayl', 'إضافة ملف', 'ፋይል ጨምር')}</span>
                </button>
              </div>

              {caseSubmissions.length === 0 ? (
                <div className="py-12 sm:py-16 px-4 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center">
                    <FilePlus2 size={22} />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {activeDepartmentTab === 'All'
                        ? (isSo ? 'Weli wax xog ama fayl ah looma soo gelin bukaankan' : 'No case files or records uploaded yet')
                        : (isSo
                          ? `Weli wax fayl ah looma soo gelin qaybta ${getDepartmentDisplayLabel(activeDepartmentTab)}`
                          : `No files uploaded yet for ${getDepartmentDisplayLabel(activeDepartmentTab)}`)}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                      {isSo
                        ? 'Riix badhanka "Ku Dar Fayl" ee kore si aad ugu soo geliso ciwaanka, faahfaahinta, iyo dhammaan sawirrada & waraaqaha PDF-ka hal mar.'
                        : 'Use the "Add Upload" button above to submit case details along with all diagnostic photos and PDF documents together.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {caseSubmissions.map(group => {
                    const imageFilesCount = group.attachments.filter(a => a.fileType === 'image').length;
                    const pdfFilesCount = group.attachments.filter(a => a.fileType === 'pdf').length;
                    const totalGroupBytes = group.attachments.reduce((acc, a) => acc + (a.fileSizeBytes || 0), 0);
                    const openCardWindow = () => {
                      setCaseModalFileFilter('All');
                      setActiveCaseGroupKey(group.groupKey);
                    };

                    return (
                      <div
                        key={group.groupKey}
                        role="button"
                        tabIndex={0}
                        onClick={openCardWindow}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openCardWindow();
                          }
                        }}
                        className="group/card rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/90 hover:border-purple-400 dark:hover:border-purple-500 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer text-left rtl:text-right"
                      >
                        <div className="space-y-3">
                          {/* Card Header: Icon, Title, Department & Arrow */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <div className="w-10 h-10 rounded-xl bg-purple-600/10 text-purple-600 dark:text-purple-400 group-hover/card:bg-purple-600 group-hover/card:text-white flex items-center justify-center shrink-0 transition-colors">
                                <FolderOpen size={18} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h5 className="text-sm sm:text-base font-black text-slate-900 dark:text-white group-hover/card:text-purple-600 dark:group-hover/card:text-purple-400 tracking-tight truncate transition-colors">
                                  {group.title}
                                </h5>
                                <div className="text-[11px] font-bold text-blue-600 dark:text-blue-400 truncate mt-0.5">
                                  {getDepartmentDisplayLabel(group.department)} · <span className="text-purple-600 dark:text-purple-400">{group.category}</span>
                                </div>
                              </div>
                            </div>
                            <span className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 group-hover/card:text-purple-600 group-hover/card:border-purple-300 flex items-center justify-center shrink-0 transition-colors">
                              <ArrowRight size={15} className={isAr ? 'rotate-180' : ''} />
                            </span>
                          </div>

                          {/* Card Body: Compact Notes Snippet + Counts */}
                          {group.notes && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                              {group.notes}
                            </p>
                          )}

                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {group.attachments.length} {isSo ? 'Fayl' : group.attachments.length === 1 ? 'File' : 'Files'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {imageFilesCount} {isSo ? 'Sawir' : 'Img'} · {pdfFilesCount} PDF
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{formatFileSize(totalGroupBytes)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{new Date(group.uploadedAt).toLocaleDateString()}</span>
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-extrabold text-purple-600 dark:text-purple-400 group-hover/card:underline">
                            <Eye size={14} />
                            <span>{tr('Click to view', 'Guji si aad u eegto', 'اضغط للعرض', 'ለማየት ይጫኑ')}</span>
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                openEditCaseModal(group);
                              }}
                              title={tr('Edit Case', 'Wax Ka Beddel', 'تعديل', 'አርትዕ')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-purple-600 hover:text-white hover:border-purple-600 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Edit3 size={12} />
                              <span>{tr('Edit', 'Wax Ka Beddel', 'تعديل', 'አርትዕ')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                handleDownloadAllAttachments(group.attachments);
                              }}
                              title={group.attachments.length > 1 ? tr('Download All', 'Soo Deji Dhammaan', 'تحميل الكل', 'ሁሉንም አውርድ') : tr('Download', 'Soo Deji', 'تحميل', 'አውርድ')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Download size={12} />
                              <span>{group.attachments.length > 1 ? tr('Download All', 'Soo Deji', 'تحميل', 'አውርድ') : tr('Download', 'Soo Deji', 'تحميل', 'አውርድ')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setDeleteConfirmCaseGroup({
                                  groupKey: group.groupKey,
                                  title: group.title,
                                  attachments: group.attachments
                                });
                              }}
                              title={tr('Delete Case', 'Tirtir Kiiska', 'حذف الحالة', 'ጉዳዩን ሰርዝ')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Trash2 size={12} />
                              <span>{tr('Delete', 'Tirtir', 'حذف', 'ሰርዝ')}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* POP-UP MODAL: ADD NEW MEDICAL DEPARTMENT TRACK (Portaled to document.body above header/sidebar) */}
            {isAddDepartmentOpen && typeof document !== 'undefined' && createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-department-modal-title"
                dir={isAr ? 'rtl' : 'ltr'}
                onClick={e => {
                  if (e.target === e.currentTarget) {
                    setIsAddDepartmentOpen(false);
                  }
                }}
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
              >
                <form
                  onSubmit={handleAddDepartmentTrack}
                  className="w-full max-w-lg max-h-[88vh] my-auto flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
                >
                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-purple-600 text-white flex items-center justify-center shrink-0">
                        <Stethoscope size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 id="add-department-modal-title" className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                          {tr('Start New Medical Department Track', 'Bilow Qayb Caafimaad oo Cusub', 'بدء متابعة قسم طبي جديد', 'አዲስ የህክምና ክፍል ክትትል ጀምር')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {activeInterpreterPatient.patientCode} · {getPatName(activeInterpreterPatient)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAddDepartmentOpen(false)}
                      className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                      aria-label="Close department modal"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        {tr('Select Medical Department *', 'Dooro Qaybta Caafimaadka (Ilkaha, Indhaha, iwm.) *', 'اختر القسم الطبي *', 'የህክምና ክፍል ይምረጡ *')}
                      </label>
                      <select
                        value={newDeptSelection}
                        onChange={e => setNewDeptSelection(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        {MEDICAL_DEPARTMENT_PRESETS.map(dept => (
                          <option key={dept.id} value={dept.id}>
                            {isSo ? dept.so : isAr ? dept.ar : isAm ? dept.am : dept.en}
                          </option>
                        ))}
                        <option value="__CUSTOM__">
                          {tr('+ Other / Custom Department...', '+ Qayb Kale (Ku Qor)...', '+ قسم آخر مخصص...', '+ ሌላ ክፍል...')}
                        </option>
                      </select>
                    </div>

                    {newDeptSelection === '__CUSTOM__' && (
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Custom Department Name *', 'Qor Magaca Qaybta Cusub *', 'اسم القسم المخصص *', 'የክፍሉ ስም *')}
                        </label>
                        <input
                          type="text"
                          required
                          value={newDeptCustomName}
                          onChange={e => setNewDeptCustomName(e.target.value)}
                          placeholder={isSo ? 'Tusaale: Qalliinka Guud / Physiotherapy...' : 'e.g., Physiotherapy / Endocrinology...'}
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Specialist Doctor (Optional)', 'Magaca Dhakhtarka (Ikhtiyaari)', 'اسم الطبيب (اختياري)', 'የሐኪም ስም (አማራጭ)')}
                        </label>
                        <input
                          type="text"
                          value={newDeptDoctorName}
                          onChange={e => setNewDeptDoctorName(e.target.value)}
                          placeholder={isSo ? 'Tusaale: Dr. Cabdiraxmaan' : 'e.g., Dr. Mehmet Kaya'}
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Initial Consultation State', 'Xaaladda Bilowga ah', 'حالة المعاينة المبدئية', 'የመጀመሪያ ሁኔታ')}
                        </label>
                        <select
                          value={newDeptConsultState}
                          onChange={e => setNewDeptConsultState(e.target.value as InterpreterConsultState)}
                          className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          {INTERPRETER_CONSULT_STATES.map(st => (
                            <option key={st} value={st}>
                              {getConsultStateLabel(st)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        {tr('Referral Reason / Clinical Notes (Optional)', 'Sababta & Qoraalka Qaybtan (Ikhtiyaari)', 'سبب التحويل وملاحظات القسم', 'የክፍሉ ማስታወሻ')}
                      </label>
                      <textarea
                        rows={2}
                        value={newDeptNotes}
                        onChange={e => setNewDeptNotes(e.target.value)}
                        placeholder={isSo ? 'Tusaale: Bukaanku wuxuu sidoo kale u baahan yahay baadhitaan ilkaha ama indhaha...' : 'e.g., Referred for secondary dental / eye checkup...'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsAddDepartmentOpen(false)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      <Plus size={15} />
                      <span>{tr('Open Department & Upload', 'Fur Qaybta & Bilow', 'فتح القسم والبدء', 'ክፍሉን ክፈት')}</span>
                    </button>
                  </div>
                </form>
              </div>,
              document.body
            )}

            {/* POP-UP MODAL: ADD DIAGNOSTIC PHOTO OR DOCUMENT (Portaled to document.body above header/sidebar) */}
            {isAddUploadOpen && typeof document !== 'undefined' && createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="interpreter-upload-modal-title"
                dir={isAr ? 'rtl' : 'ltr'}
                onClick={e => {
                  if (e.target === e.currentTarget && !isUploadingFile) {
                    setIsAddUploadOpen(false);
                  }
                }}
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
              >
                <form
                  onSubmit={handleConfirmUploadSection}
                  className="w-full max-w-2xl max-h-[88vh] my-auto flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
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

                    {/* Title Textbox & Target Medical Department */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="upload-record-title"
                          className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                        >
                          {tr('Document / Record Title (Ciwaanka)', 'Ciwaanka Faylka (Title)', 'عنوان الملف / السجل', 'የፋይሉ ርዕስ (Title)')}
                        </label>
                        <div className="relative">
                          <Edit3 size={15} className="absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 text-purple-600 dark:text-purple-400 pointer-events-none" />
                          <input
                            id="upload-record-title"
                            type="text"
                            maxLength={120}
                            value={uploadTitle}
                            onChange={e => setUploadTitle(e.target.value)}
                            placeholder={tr(
                              'e.g. Cardiac Echo Results, Dental X-Rays...',
                              'Tusaale: Natiijada Echo-ga, Warqadda Daawooyinka...',
                              'مثال: نتائج تخطيط القلب، أشعة الأسنان...',
                              'ምሳሌ፡ የልብ ኢኮ ውጤት፣ የጥርስ ራጅ...'
                            )}
                            className="w-full pl-10 pr-4 rtl:pl-4 rtl:pr-10 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Medical Department Track *', 'Qaybta Caafimaadka (Department) *', 'القسم الطبي *', 'የህክምና ክፍል *')}
                        </label>
                        <div className="relative">
                          <Stethoscope size={15} className="absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 text-blue-600 dark:text-blue-400 pointer-events-none" />
                          <select
                            value={uploadDepartment || departmentTracks[0]?.department || primaryDepartment}
                            onChange={e => setUploadDepartment(e.target.value)}
                            className="w-full pl-10 pr-4 rtl:pl-4 rtl:pr-10 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          >
                            {departmentTracks.map(track => (
                              <option key={track.id} value={track.department}>
                                {getDepartmentDisplayLabel(track.department)}
                              </option>
                            ))}
                            {MEDICAL_DEPARTMENT_PRESETS.filter(
                              preset => !departmentTracks.some(t => t.department.trim().toLowerCase() === preset.id.toLowerCase())
                            ).map(preset => (
                              <option key={preset.id} value={preset.id}>
                                + {isSo ? preset.so : isAr ? preset.ar : isAm ? preset.am : preset.en}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Step 1 & Step 2: Diagnostic Modality Dropdown + Mixed/Image/PDF Selector */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('1. Record Type (Photo / Prescription / Result) *', '1. Nooca Faylka (Sawir / Daawo / Jawaab / PDF) *', '1. نوع الملف (صورة / وصفة / نتيجة) *', '1. የፋይል ዓይነት *')}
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
                          {tr('2. Allowed File Format *', '2. Qaabka Faylasha La Soo Gelinayo *', '2. صيغة الملفات المسموح بها *', '2. የፋይል ዓይነት ምርጫ *')}
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() => {
                              setUploadFileFormat('mixed');
                              setUploadFeedback(null);
                            }}
                            className={`py-2 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                              uploadFileFormat === 'mixed'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <FolderOpen size={13} className="shrink-0" />
                            <span>{tr('Images & PDF', 'Sawir & PDF', 'صور و PDF', 'ምስል እና PDF')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUploadFileFormat('image');
                              setUploadFeedback(null);
                            }}
                            className={`py-2 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                              uploadFileFormat === 'image'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <FileImage size={13} className="shrink-0" />
                            <span>{tr('Images', 'Sawirro', 'صور', 'ምስሎች')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUploadFileFormat('document');
                              setUploadFeedback(null);
                            }}
                            className={`py-2 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                              uploadFileFormat === 'document'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <FileText size={13} className="shrink-0" />
                            <span>{tr('PDF Only', 'PDF Kaliya', 'PDF فقط', 'PDF ብቻ')}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Step 3: Batch Multi-File Dropzone & Staged Files */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          {uploadFileFormat === 'image'
                            ? tr('3. Upload Multiple Image Files (JPG, PNG, WEBP) *', '3. Soo Geli Sawirro Badan Hal Mar (JPG, PNG, WEBP) *', '3. رفع صور متعددة *', '3. ብዙ የምስል ፋይሎችን ይጫኑ *')
                            : uploadFileFormat === 'document'
                              ? tr('3. Upload Multiple PDF Documents (.pdf) *', '3. Soo Geli Waraaqo PDF Badan Hal Mar (.pdf) *', '3. رفع مستندات PDF متعددة *', '3. ብዙ የPDF ሰነዶችን ይጫኑ *')
                              : tr('3. Upload Multiple Images & PDFs Together *', '3. Soo Geli Tiro Badan oo Sawirro & PDF ah Hal Mar *', '3. رفع العديد من الصور ومستندات PDF معاً *', '3. ብዙ ምስሎችን እና PDF ሰነዶችን በአንድ ጊዜ ይጫኑ *')}
                        </label>
                        {stagedUploadFiles.length > 0 && (
                          <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                            {stagedUploadFiles.length}{' '}
                            {tr('selected', 'fayl ayaa diyaar ah', 'ملف محدد', 'ፋይሎች ተመርጠዋል')}
                          </span>
                        )}
                      </div>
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
                          accept={
                            uploadFileFormat === 'image'
                              ? 'image/*'
                              : uploadFileFormat === 'document'
                                ? '.pdf,application/pdf'
                                : 'image/*,.pdf,application/pdf'
                          }
                          onChange={e => handleStageFilesForUpload(e.target.files)}
                          className="hidden"
                        />
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-purple-600/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                            <Upload size={19} />
                          </div>
                          <div className="text-center sm:text-left rtl:sm:text-right">
                            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              {uploadFileFormat === 'image'
                                ? tr('Select or drop multiple Doctor / Scan Images at once', 'Hal mar wada dooro ama soo jiid sawirro badan', 'اختر أو اسحب عدة صور دفعة واحدة', 'ብዙ ምስሎችን በአንድ ጊዜ ይምረጡ ወይም ይጎትቱ')
                                : uploadFileFormat === 'document'
                                  ? tr('Select or drop multiple PDF Documents at once', 'Hal mar wada dooro ama soo jiid waraaqo PDF badan', 'اختر أو اسحب عدة مستندات PDF دفعة واحدة', 'ብዙ PDF ሰነዶችን በአንድ ጊዜ ይምረጡ ወይም ይጎትቱ')
                                  : tr('Select or drop multiple Images & PDFs at the same time', 'Tiro badan oo sawirro iyo PDF ah hal mar wada dooro ama soo jiid', 'اختر أو اسحب العديد من الصور وملفات PDF في وقت واحد', 'ብዙ ምስሎችን እና PDF ሰነዶችን በአንድ ጊዜ ይምረጡ ወይም ይጎትቱ')}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {uploadCategory} · {uploadFileFormat === 'image' ? 'JPG / PNG / WEBP (Batch)' : uploadFileFormat === 'document' ? 'PDF Documents (Batch)' : 'JPG / PNG / WEBP & PDF (Mixed Batch)'}
                            </div>
                          </div>
                        </div>
                      </div>

                      {stagedUploadFiles.length > 0 && (() => {
                        const imgCount = stagedUploadFiles.filter(isUploadFileImage).length;
                        const pdfCount = stagedUploadFiles.filter(isUploadFilePdf).length;
                        return (
                          <div className="mt-3 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                              <span>
                                {stagedUploadFiles.length} {isSo ? 'Fayl' : 'Files'} ({imgCount} {isSo ? 'Sawir' : 'Images'} · {pdfCount} PDF)
                              </span>
                              {stagedUploadFiles.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setStagedUploadFiles([])}
                                  className="text-rose-600 hover:text-rose-700 dark:text-rose-400 font-bold cursor-pointer"
                                >
                                  {tr('Clear All', 'Tirtir Dhammaan', 'مسح الكل', 'ሁሉንም አጽዳ')}
                                </button>
                              )}
                            </div>
                            <div className="max-h-36 overflow-y-auto flex flex-wrap gap-2 pr-1">
                              {stagedUploadFiles.map((file, idx) => {
                                const isPdfFile = isUploadFilePdf(file);
                                return (
                                  <div
                                    key={`${file.name}-${file.size}-${idx}`}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-purple-300 dark:border-purple-700 text-xs font-semibold text-slate-800 dark:text-slate-100"
                                  >
                                    {isPdfFile ? (
                                      <FileText size={13} className="text-rose-600 shrink-0" />
                                    ) : (
                                      <Camera size={13} className="text-purple-600 shrink-0" />
                                    )}
                                    <span className="truncate max-w-[180px]">{file.name}</span>
                                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">({formatFileSize(file.size)})</span>
                                    <button
                                      type="button"
                                      onClick={() => setStagedUploadFiles(prev => prev.filter((_, i) => i !== idx))}
                                      className="p-0.5 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer"
                                      aria-label={`Remove ${file.name}`}
                                    >
                                      <X size={13} />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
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
                        setUploadTitle('');
                        setUploadFileFormat('mixed');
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
                          : stagedUploadFiles.length > 1
                            ? tr(`Upload ${stagedUploadFiles.length} Files`, `Soo Geli ${stagedUploadFiles.length} Fayl`, `رفع ${stagedUploadFiles.length} ملفات`, `${stagedUploadFiles.length} ፋይሎችን ጫን`)
                            : tr('Upload & Save Attachment', 'Soo Geli & Kaydi Faylka', 'رفع وحفظ المرفق', 'ፋይሉን ጫን እና አስቀምጥ')}
                      </span>
                    </button>
                  </div>
                </form>
              </div>,
              document.body
            )}
            {/* POP-UP MODAL: FULL CASE SUBMISSION WINDOW (Unified Info + Image/PDF Filter + View & Download Each File) */}
            {activeCaseGroup && typeof document !== 'undefined' && (() => {
              const modalImages = activeCaseGroup.attachments.filter(a => a.fileType === 'image');
              const modalPdfs = activeCaseGroup.attachments.filter(a => a.fileType === 'pdf');
              const filteredModalFiles = activeCaseGroup.attachments.filter(a => {
                if (caseModalFileFilter === 'Images') return a.fileType === 'image';
                if (caseModalFileFilter === 'PDFs') return a.fileType === 'pdf';
                return true;
              });

              return createPortal(
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="case-submission-view-title"
                  dir={isAr ? 'rtl' : 'ltr'}
                  onClick={e => {
                    if (e.target === e.currentTarget) {
                      setActiveCaseGroupKey(null);
                    }
                  }}
                  className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
                >
                  <div className="w-full max-w-4xl max-h-[90vh] my-auto flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                    {/* Modal Header */}
                    <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                          <FolderOpen size={19} />
                        </div>
                        <div className="min-w-0">
                          <h3 id="case-submission-view-title" className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                            {activeCaseGroup.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            {activeInterpreterPatient.patientCode} · {getPatName(activeInterpreterPatient)} · {getDepartmentDisplayLabel(activeCaseGroup.department)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCaseModal(activeCaseGroup)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-purple-500 hover:text-purple-600 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 size={14} />
                          <span className="hidden sm:inline">{tr('Edit', 'Wax Ka Beddel', 'تعديل', 'አርትዕ')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirmCaseGroup({
                              groupKey: activeCaseGroup.groupKey,
                              title: activeCaseGroup.title,
                              attachments: activeCaseGroup.attachments
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 size={14} />
                          <span className="hidden sm:inline">{tr('Delete', 'Tirtir', 'حذف', 'ሰርዝ')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveCaseGroupKey(null)}
                          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                          aria-label="Close full case view"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Modal Body: Complete Info + Image/PDF Filter + Complete Files */}
                    <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
                      {/* Case Info Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-xs">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {tr('Department', 'Qaybta Caafimaadka', 'القسم الطبي', 'ክፍል')}
                          </div>
                          <div className="font-bold text-blue-600 dark:text-blue-400 mt-1 truncate">
                            {getDepartmentDisplayLabel(activeCaseGroup.department)}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {tr('Record Type', 'Nooca Rikoorka', 'نوع السجل', 'የመዝገብ ዓይነት')}
                          </div>
                          <div className="font-bold text-purple-600 dark:text-purple-400 mt-1 truncate">
                            {activeCaseGroup.category}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {tr('Uploaded By', 'Soo Geliyay', 'تم الرفع بواسطة', 'የጫነው')}
                          </div>
                          <div className="font-bold text-slate-800 dark:text-slate-100 mt-1 truncate">
                            {activeCaseGroup.uploadedByName || activeCaseGroup.uploadedByCode || 'Interpreter'}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {tr('Date & Time', 'Taariikhda & Saacadda', 'التاريخ والوقت', 'ቀን እና ሰዓት')}
                          </div>
                          <div className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-1 truncate tabular-nums">
                            {new Date(activeCaseGroup.uploadedAt).toLocaleDateString()}{' '}
                            {new Date(activeCaseGroup.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>

                      {/* Full Clinical Description */}
                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {tr('Clinical Description & Interpreter Notes', 'Faahfaahinta & Sharaxaadda Buuxda', 'الوصف الطبي وملاحظات المترجم', 'ዝርዝር መግለጫ እና ማስታወሻ')}
                        </div>
                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                          {activeCaseGroup.notes || (isSo ? 'Ma jirto faahfaahin dheeraad ah oo la qoray.' : 'No additional clinical notes recorded.')}
                        </p>
                      </div>

                      {/* Files Section Header with Image / PDF Filter Tabs */}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 tabular-nums">
                            {tr('Complete Case Files', 'Dhammaan Faylasha Kiiska', 'جميع ملفات الحالة الكاملة', 'ሁሉም የጉዳዩ ፋይሎች')} ({activeCaseGroup.attachments.length})
                          </h4>

                          {/* Image & PDF Separation Tabs inside the Case Window */}
                          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold shrink-0">
                            {(['All', 'Images', 'PDFs'] as const).map(tab => (
                              <button
                                key={tab}
                                type="button"
                                onClick={() => setCaseModalFileFilter(tab)}
                                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap text-center tabular-nums ${
                                  caseModalFileFilter === tab
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                }`}
                              >
                                {tab === 'All'
                                  ? `${isSo ? 'Dhammaan' : 'All'} (${activeCaseGroup.attachments.length})`
                                  : tab === 'Images'
                                    ? `${isSo ? 'Sawirro' : 'Images'} (${modalImages.length})`
                                    : `PDF (${modalPdfs.length})`}
                              </button>
                            ))}
                          </div>
                        </div>

                        {filteredModalFiles.length === 0 ? (
                          <div className="py-10 px-4 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                            {caseModalFileFilter === 'Images'
                              ? (isSo ? 'Kiiskan kuma jiraan faylal sawir ah.' : 'No image files in this case submission.')
                              : (isSo ? 'Kiiskan kuma jiraan waraaqo PDF ah.' : 'No PDF documents in this case submission.')}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {filteredModalFiles.map(att => (
                              <div
                                key={att.id}
                                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <AttachmentThumbnail
                                    att={att}
                                    onClick={() => handlePreviewAttachment(att, filteredModalFiles)}
                                    sizeClass="w-16 h-16"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <button
                                      type="button"
                                      onClick={() => handlePreviewAttachment(att, filteredModalFiles)}
                                      className="text-left rtl:text-right text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 truncate block w-full cursor-pointer transition-colors"
                                      title={att.fileName}
                                    >
                                      {att.fileName}
                                    </button>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums flex items-center gap-1.5">
                                      <span className={att.fileType === 'image' ? 'text-purple-600 dark:text-purple-400 font-bold' : 'text-rose-600 dark:text-rose-400 font-bold'}>
                                        {att.fileType === 'image' ? (isSo ? 'Sawir (Image)' : 'Image File') : 'PDF Document'}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono">{formatFileSize(att.fileSizeBytes)}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewAttachment(att, filteredModalFiles)}
                                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <Eye size={14} />
                                    <span>{isSo ? 'Eeg' : 'View'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadAttachment(att)}
                                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <Download size={14} />
                                    <span>{isSo ? 'Soo Deji' : 'Download'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAttachment(att)}
                                    title={isSo ? 'Tirtir' : 'Delete'}
                                    aria-label={isSo ? 'Tirtir' : 'Delete'}
                                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Modal Footer */}
                    <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
                      {filteredModalFiles.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleDownloadAllAttachments(filteredModalFiles)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Download size={14} />
                          <span>
                            {filteredModalFiles.length > 1
                              ? tr(`Download All (${filteredModalFiles.length})`, `Soo Deji Dhammaan (${filteredModalFiles.length})`, `تحميل الكل (${filteredModalFiles.length})`, `ሁሉንም አውርድ (${filteredModalFiles.length})`)
                              : tr('Download File', 'Soo Deji Faylka', 'تحميل الملف', 'ፋይሉን አውርድ')}
                          </span>
                        </button>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 truncate">
                          {activeInterpreterPatient.patientCode} · {getPatName(activeInterpreterPatient)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveCaseGroupKey(null)}
                        className="px-5 py-2 rounded-xl font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                      </button>
                    </div>
                  </div>
                </div>,
                document.body
              );
            })()}
            {/* POP-UP MODAL: EDIT CASE RECORD (Title, Department, Record Type, Notes & Add Files) */}
            {editingCaseGroup && typeof document !== 'undefined' && createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-case-modal-title"
                dir={isAr ? 'rtl' : 'ltr'}
                onClick={e => {
                  if (e.target === e.currentTarget && !isSavingCaseEdit) {
                    setEditingCaseGroup(null);
                    setStagedEditFiles([]);
                  }
                }}
                className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
              >
                <form
                  onSubmit={handleSaveCaseEdit}
                  className="w-full max-w-2xl max-h-[88vh] my-auto flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
                >
                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                        <Edit3 size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 id="edit-case-modal-title" className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                          {tr('Edit Case Record', 'Wax Ka Beddel Xogta Kiiska', 'تعديل سجل الحالة', 'የጉዳዩን መረጃ አርትዕ')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {activeInterpreterPatient.patientCode} · {getPatName(activeInterpreterPatient)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSavingCaseEdit}
                      onClick={() => {
                        setEditingCaseGroup(null);
                        setStagedEditFiles([]);
                      }}
                      className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      aria-label="Close edit case modal"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Document / Case Title (Ciwaanka)', 'Ciwaanka Kiiska (Title)', 'عنوان الحالة', 'የጉዳዩ ርዕስ')}
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={editingCaseGroup.title}
                          onChange={e => setEditingCaseGroup(prev => (prev ? { ...prev, title: e.target.value } : null))}
                          placeholder={tr('Enter case title...', 'Geli ciwaanka...', 'أدخل عنوان الحالة...', 'ርዕስ ያስገቡ...')}
                          className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Medical Department Track *', 'Qaybta Caafimaadka (Department) *', 'القسم الطبي *', 'የህክምና ክፍል *')}
                        </label>
                        <select
                          value={editingCaseGroup.department}
                          onChange={e => setEditingCaseGroup(prev => (prev ? { ...prev, department: e.target.value } : null))}
                          className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          {departmentTracks.map(track => (
                            <option key={track.id} value={track.department}>
                              {getDepartmentDisplayLabel(track.department)}
                            </option>
                          ))}
                          {MEDICAL_DEPARTMENT_PRESETS.filter(
                            preset => !departmentTracks.some(t => t.department.trim().toLowerCase() === preset.id.toLowerCase())
                          ).map(preset => (
                            <option key={preset.id} value={preset.id}>
                              + {isSo ? preset.so : isAr ? preset.ar : isAm ? preset.am : preset.en}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        {tr('Record Type *', 'Nooca Rikoorka *', 'نوع السجل *', 'የመዝገብ ዓይነት *')}
                      </label>
                      <select
                        value={editingCaseGroup.category}
                        onChange={e =>
                          setEditingCaseGroup(prev =>
                            prev ? { ...prev, category: e.target.value as PatientAttachmentCategory } : null
                          )
                        }
                        className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        {DIAGNOSTIC_MODALITIES.map(mod => (
                          <option key={mod} value={mod}>{mod}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        {tr('Clinical Description & Interpreter Notes', 'Faahfaahinta & Sharaxaadda Kiiska', 'الوصف الطبي والملاحظات', 'ዝርዝር መግለጫ እና ማስታወሻ')}
                      </label>
                      <textarea
                        rows={4}
                        value={editingCaseGroup.notes}
                        onChange={e => setEditingCaseGroup(prev => (prev ? { ...prev, notes: e.target.value } : null))}
                        placeholder={tr('Write clinical details or translation notes...', 'Ku qor faahfaahinta kiiska...', 'اكتب التفاصيل...', 'ዝርዝር መግለጫ ይጻፉ...')}
                        className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    {/* Optional: Add Additional Files to this Case */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          {tr('Add More Files to This Case (Optional)', 'Ku Dar Faylal Kale Kiiskan (Ikhtiyaari)', 'إضافة ملفات أخرى لهذه الحالة', 'ተጨማሪ ፋይሎችን ጨምር')}
                        </span>
                        <button
                          type="button"
                          onClick={() => editCaseFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-600 hover:text-white transition-colors cursor-pointer"
                        >
                          <Plus size={13} />
                          <span>{tr('Add Images / PDFs', 'Ku Dar Sawir / PDF', 'إضافة صور / PDF', 'ምስል / PDF ጨምር')}</span>
                        </button>
                        <input
                          ref={editCaseFileInputRef}
                          type="file"
                          multiple
                          accept="image/*,.pdf,application/pdf"
                          onChange={e => {
                            if (!e.target.files) return;
                            const valid = Array.from<File>(e.target.files).filter(
                              (f: File) => isUploadFileImage(f) || isUploadFilePdf(f)
                            );
                            if (valid.length > 0) {
                              setStagedEditFiles(prev => [...prev, ...valid]);
                            }
                            if (editCaseFileInputRef.current) editCaseFileInputRef.current.value = '';
                          }}
                          className="hidden"
                        />
                      </div>
                      {stagedEditFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {stagedEditFiles.map((file, idx) => (
                            <div
                              key={`${file.name}-${idx}`}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-purple-300 dark:border-purple-700 text-xs font-semibold text-slate-800 dark:text-slate-100"
                            >
                              {isUploadFilePdf(file) ? <FileText size={13} className="text-rose-600" /> : <Camera size={13} className="text-purple-600" />}
                              <span className="truncate max-w-[180px]">{file.name}</span>
                              <button
                                type="button"
                                onClick={() => setStagedEditFiles(prev => prev.filter((_, i) => i !== idx))}
                                className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={isSavingCaseEdit}
                      onClick={() => {
                        setEditingCaseGroup(null);
                        setStagedEditFiles([]);
                      }}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                    >
                      {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingCaseEdit}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-extrabold bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      {isSavingCaseEdit ? <RefreshCw size={15} className="animate-spin" /> : <Check size={15} />}
                      <span>
                        {isSavingCaseEdit
                          ? tr('Saving...', 'Waa la kaydinayaa...', 'جاري الحفظ...', 'በማስቀመጥ ላይ...')
                          : tr('Save Changes', 'Kaydi Isbeddelka', 'حفظ التغييرات', 'ለውጦችን አስቀምጥ')}
                      </span>
                    </button>
                  </div>
                </form>
              </div>,
              document.body
            )}
            {/* POP-UP MODAL: CONFIRM DELETE CASE RECORD */}
            {deleteConfirmCaseGroup && typeof document !== 'undefined' && createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-case-confirm-title"
                dir={isAr ? 'rtl' : 'ltr'}
                onClick={e => {
                  if (e.target === e.currentTarget && !isDeletingCaseGroup) {
                    setDeleteConfirmCaseGroup(null);
                  }
                }}
                className="fixed inset-0 z-[10001] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
              >
                <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                  <div className="p-6 space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                      <Trash2 size={22} />
                    </div>
                    <div className="space-y-1.5">
                      <h3 id="delete-case-confirm-title" className="text-base font-black text-slate-900 dark:text-white">
                        {tr('Delete Case Record?', 'Ma Hubtaa Inaad Tirtirto Kiiskan?', 'هل تريد حذف سجل الحالة؟', 'የጉዳዩን መዝገብ መሰረዝ ይፈልጋሉ?')}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {tr(
                          `This will permanently delete "${deleteConfirmCaseGroup.title}" along with all ${deleteConfirmCaseGroup.attachments.length} attached file(s).`,
                          `Tani waxay si joogto ah u tirtiraysaa "${deleteConfirmCaseGroup.title}" iyo dhammaan ${deleteConfirmCaseGroup.attachments.length} fayl ee ku jira.`,
                          `سيتم حذف "${deleteConfirmCaseGroup.title}" وجميع الملفات المرفقة (${deleteConfirmCaseGroup.attachments.length}) نهائياً.`,
                          `"${deleteConfirmCaseGroup.title}" እና ሁሉንም (${deleteConfirmCaseGroup.attachments.length}) ፋይሎች በቋሚነት ይሰርዛል።`
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={isDeletingCaseGroup}
                      onClick={() => setDeleteConfirmCaseGroup(null)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                    >
                      {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                    </button>
                    <button
                      type="button"
                      disabled={isDeletingCaseGroup}
                      onClick={handleConfirmDeleteCaseGroup}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      {isDeletingCaseGroup ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      <span>{tr('Confirm Delete', 'Haa, Tirtir', 'تأكيد الحذف', 'አረጋግጥና ሰርዝ')}</span>
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )}
            {/* POP-UP MODAL: DIAGNOSTIC IMAGE & PDF VIEWER (Portaled to document.body above header/sidebar & case window) */}
            {previewAttachment && typeof document !== 'undefined' && createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="interpreter-preview-modal-title"
                dir={isAr ? 'rtl' : 'ltr'}
                onClick={e => {
                  if (e.target === e.currentTarget) {
                    setPreviewAttachment(null);
                  }
                }}
                className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
              >
                <div className="w-full max-w-4xl max-h-[90vh] my-auto flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                  {/* Viewer Modal Header */}
                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          previewAttachment.attachment.fileType === 'image'
                            ? 'bg-purple-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {previewAttachment.attachment.fileType === 'image' ? (
                          <FileImage size={19} />
                        ) : (
                          <FileText size={19} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="interpreter-preview-modal-title"
                          className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate"
                        >
                          {previewAttachment.attachment.title || previewAttachment.attachment.fileName}
                        </h3>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                          <span className="font-bold text-blue-600 dark:text-blue-400">
                            {getDepartmentDisplayLabel(previewAttachment.attachment.department || primaryDepartment)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-purple-600 dark:text-purple-400">
                            {previewAttachment.attachment.category}
                          </span>
                          {previewAttachment.attachment.title && previewAttachment.attachment.title.trim() !== previewAttachment.attachment.fileName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[200px]">{previewAttachment.attachment.fileName}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{previewAttachment.attachment.fileType === 'image' ? 'Image' : 'PDF Document'}</span>
                          <span>·</span>
                          <span className="font-mono">{formatFileSize(previewAttachment.attachment.fileSizeBytes)}</span>
                          <span>·</span>
                          <span>{new Date(previewAttachment.attachment.uploadedAt).toLocaleDateString()}</span>
                          {previewAttachment.attachment.uploadedByCode && (
                            <>
                              <span>·</span>
                              <span className="font-mono">{previewAttachment.attachment.uploadedByCode}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {previewAttachment.siblings && previewAttachment.siblings.length > 1 && (() => {
                        const list = previewAttachment.siblings;
                        const currentIdx = list.findIndex(item => item.id === previewAttachment.attachment.id);
                        if (currentIdx === -1) return null;
                        const prevItem = list[(currentIdx - 1 + list.length) % list.length];
                        const nextItem = list[(currentIdx + 1) % list.length];
                        return (
                          <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-1.5 py-1 text-[11px] font-bold tabular-nums">
                            <button
                              type="button"
                              onClick={() => handlePreviewAttachment(prevItem, list)}
                              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              aria-label="Previous file"
                            >
                              <ArrowLeft size={13} />
                            </button>
                            <span className="px-1 font-mono text-slate-600 dark:text-slate-300">
                              {currentIdx + 1}/{list.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => handlePreviewAttachment(nextItem, list)}
                              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              aria-label="Next file"
                            >
                              <ArrowRight size={13} />
                            </button>
                          </div>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(previewAttachment.attachment)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download size={14} />
                        <span className="hidden sm:inline">{isSo ? 'Soo Deji' : 'Download'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewAttachment(null)}
                        className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                        aria-label="Close preview modal"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Viewer Modal Body */}
                  <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                    {previewAttachment.attachment.fileType === 'image' ? (
                      <div className="rounded-2xl bg-slate-950 p-3 sm:p-5 flex items-center justify-center min-h-[300px]">
                        <img
                          src={previewAttachment.url}
                          alt={previewAttachment.attachment.fileName}
                          className="max-h-[60vh] w-auto rounded-xl object-contain shadow-lg"
                        />
                      </div>
                    ) : (
                      <iframe
                        src={previewAttachment.url}
                        title={previewAttachment.attachment.fileName}
                        className="w-full h-[62vh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white"
                      />
                    )}

                    {previewAttachment.attachment.notes && (
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {tr('Clinical Description & Notes', 'Faahfaahinta & Qoraalka Faylka', 'الوصف الطبي والملاحظات', 'የፋይሉ መግለጫ እና ማስታወሻ')}
                        </div>
                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                          {previewAttachment.attachment.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Viewer Modal Footer */}
                  <div className="px-5 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {activeInterpreterPatient.patientCode} · {getPatName(activeInterpreterPatient)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewAttachment(null)}
                      className="px-5 py-2 rounded-xl font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )}
          </div>
        );
      })()}
    </div>
  );
};
