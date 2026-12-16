export type Role = 'patient' | 'doctor' | 'interpreter' | 'admin';

export type SystemRole = string;

export type TabAction = 'read' | 'write' | 'update' | 'import' | 'export';

export interface TabActionPermissions {
  read?: boolean;
  write?: boolean;
  update?: boolean;
  import?: boolean;
  export?: boolean;
}

export interface RoleDefinition {
  id: string;
  name: string;
  capabilities: Record<string, string[]>; // pageId -> [enabledTabIds]
  permissions?: Record<string, TabActionPermissions>; // key: `${pageId}:${tabId}` -> granular action flags
  isLocked?: boolean;
}

export interface PaymentIntegration {
  id: string;
  providerName: string;
  type: 'Mobile Money' | 'Bank' | 'Card' | 'Other';
  accountName: string;
  accountNumber: string;
  apiKey?: string;
  apiSecret?: string;
  merchantId?: string;
  customCode?: string;
  status: 'Active' | 'Inactive';
}

export interface IncomeCategoryConfig {
  id: string;
  name: string;
  defaultAmount: number;
  isActive: boolean;
}

export interface FinanceSettings {
  currencySymbol: string;
  currencyCode: string;
  schoolName: string;
  taxName: string;
  taxRate: number;
  receiptFooter: string;
  contactPhone: string;
  contactEmail: string;
  paymentIntegrations: PaymentIntegration[];
  incomeCategories?: IncomeCategoryConfig[];
  incomeCategoriesConfigured?: boolean;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
  createdAt?: number;
  isRead: boolean;
}

export interface DeletionRequest {
  id: string;
  entityType: 'Patient' | 'PatientCaseGroup' | 'PatientAttachment' | 'Doctor' | 'Translator' | 'Hospital' | 'Appointment' | 'DiagnosticReport' | 'Student' | 'Instructor' | 'Employee' | 'Finance' | 'Course' | 'Class' | 'Room' | 'Shift' | 'Exam' | 'Attendance' | 'StaffAttendance' | 'ExamResult' | 'Faculty' | 'LeaveRequest' | 'JobVacancy' | 'Certificate' | 'SystemUser' | 'RoleDefinition' | 'BehaviorRecord';
  entityName: string;
  entityId: string;
  parentEntityId?: string;
  attachmentIds?: string[];
  requestedBy: string;
  reason: string;
  timestamp: string;
  createdAt?: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'PERMISSION_CHANGE' | 'SECURITY_EVENT' | 'ACCOUNT_LOCK';
  entity: string;
  details: string;
  affectedNode?: string; // e.g. "Finance -> Ledger"
  ipAddress?: string;
  macAddress?: string;
  device?: string;
  timestamp: string;
  status?: 'Success' | 'Failed' | 'Warning' | 'Flagged';
}

export interface SystemUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  password: string;
  role: SystemRole;
  status: 'Active' | 'Locked' | 'Disabled';
  avatarUrl?: string;
  assignedFacultyId?: string;
  assignedTranslatorId?: string;
  preferences?: {
    mode?: 'light' | 'dark' | 'system';
    primaryColor?: string;
    language?: 'en' | 'so' | 'ar' | 'am';
  };
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  avatarUrl: string;
}

export interface UniversityInfo {
  name: string;
  nameEn?: string;
  nameAr?: string;
  nameSo?: string;
  nameAm?: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  logoUrl: string;
  headerText: string;
  footerText: string;
  headerImageUrl?: string;
  footerImageUrl?: string;
}

export const getUniversityDisplayName = (universityInfo?: Partial<UniversityInfo> | null, language?: string): string => {
  const lang = (language || 'en').toLowerCase().trim();
  const rawName = universityInfo?.name?.trim() || '';
  const rawNameEn = universityInfo?.nameEn?.trim() || '';
  const rawNameSo = universityInfo?.nameSo?.trim() || '';
  const rawNameAr = universityInfo?.nameAr?.trim() || '';
  const rawNameAm = universityInfo?.nameAm?.trim() || '';

  const isStale = (val?: string) => !val || val.toLowerCase().includes('edubahsan') || val.toLowerCase().includes('university name');

  if (lang === 'so') {
    if (rawNameSo && !isStale(rawNameSo)) {
      return rawNameSo;
    }
    return 'Xarunta Caafimaadka Medi-Bridge';
  }

  if (lang === 'ar') {
    if (rawNameAr && !rawNameAr.includes('إيدوباحساني') && !rawNameAr.includes('جامعة')) {
      return rawNameAr;
    }
    return 'مركز ميدي-بريدج للرعاية الطبية';
  }

  if (lang === 'am') {
    if (rawNameAm && !isStale(rawNameAm)) {
      return rawNameAm;
    }
    return 'ሜዲ-ብሪጅ የህክምና ማዕከል';
  }

  // English ('en') or any other language
  if (rawNameEn && !isStale(rawNameEn)) {
    return rawNameEn;
  }
  if (rawName && !isStale(rawName)) {
    return rawName;
  }
  return 'Medi-Bridge Enterprise Hospital';
};

// ==========================================
// MEDI-BRIDGE CORE MEDICAL DOMAIN ENTITIES
// ==========================================

export type CaseStatus = 
  | 'Pending Triage' 
  | 'Assigned' 
  | 'In Translation' 
  | 'Under Medical Review' 
  | 'Consultation Scheduled' 
  | 'Completed' 
  | 'Archived';

export type TriagePriority = 'Routine' | 'Priority' | 'Urgent' | 'Critical / Emergency' | 'Emergency';

export interface Patient {
  id: string;
  patientCode: string; // e.g. "MB-PAT-2026-001"
  firstName?: string;
  lastName?: string;
  fullName?: string;
  age: number;
  gender: 'Male' | 'Female';
  bloodGroup: string;
  phone: string;
  extraPhone?: string;
  whatsappNumber?: string;
  email?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactWhatsapp?: string;
  countryCity?: string;
  nationality?: string;
  city?: string;
  passportNumber?: string;
  primaryLanguage?: string;
  destinationCountry?: string;
  destinationHospital?: string;
  primaryCondition?: string;
  chiefComplaint?: string;
  clinicalSummary?: string;
  vitalSignsSummary?: string;
  chronicConditions?: string;
  specialtyRequired?: string;
  requiredSpecialty?: string;
  languagePairRequired?: string;
  requiredLanguagePair?: string;
  assignedDoctorId?: string;
  assignedTranslatorId?: string;
  caseStatus: CaseStatus;
  triagePriority?: TriagePriority;
  priority?: TriagePriority;
  registrationDate?: string;
  registeredDate?: string;
  medicalHistoryNotes?: string;
  allergies?: string;
  consultationFee?: number;
  translationFee?: number;
  agencyFee?: number;
  totalBilled?: number;
  totalPaid?: number;
  avatarUrl?: string;
  isOfflineDraft?: boolean;
  offlineSyncedAt?: string;
  interpreterTranslationNotes?: string;
  interpreterConsultState?: InterpreterConsultState;
  careDepartments?: PatientDepartmentVisit[];
  medicalAttachments?: PatientMedicalAttachment[];
}

export type InterpreterConsultState =
  | 'Waiting for Doctor'
  | 'In Consultation'
  | 'Completed';

export interface PatientDepartmentVisit {
  id: string;
  department: string;
  doctorName?: string;
  consultState: InterpreterConsultState;
  notes?: string;
  addedAt: string;
  addedByCode?: string;
}

export type PatientAttachmentCategory =
  | 'Doctor Photo & Clinical Notes'
  | 'Prescription & Medications'
  | 'Diagnostic Results & Answers'
  | 'Laboratory - Hematology'
  | 'Laboratory - Biochemistry'
  | 'Radiology - MRI / CT / X-Ray'
  | 'Cardiology - Echo / ECG'
  | 'Dental / Eye / Specialist Imaging'
  | 'Pathology & Biopsy'
  | 'Doctor Photo & Prescription'
  | 'Clinical Scan / Imaging'
  | 'Medical Document (PDF)'
  | 'Translated Dossier'
  | string;

export interface PatientMedicalAttachment {
  id: string;
  batchId?: string;
  title?: string;
  fileName: string;
  fileType: 'image' | 'pdf';
  mimeType: string;
  fileSizeBytes: number;
  department?: string;
  category: PatientAttachmentCategory;
  notes?: string;
  dataUrl?: string;
  localBlobKey?: string;
  uploadedAt: string;
  uploadedByCode?: string;
  uploadedByName?: string;
}

export type OfflineSyncAction = 'CREATE_PATIENT' | 'UPDATE_PATIENT' | 'DELETE_PATIENT' | 'RECORD_VITALS';

export interface OfflineSyncItem {
  id: string;
  action: OfflineSyncAction;
  collection: 'patients';
  patientId: string;
  patientCode: string;
  patientName: string;
  data: any;
  createdAt: string;
  clinicianId?: string;
  clinicianName?: string;
  clinicianRole?: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  attempts: number;
  errorMessage?: string;
  deviceInfo?: string;
}

export interface MedicalDoctor {
  id: string;
  doctorCode: string; // e.g., "MB-DOC-101"
  firstName?: string;
  lastName?: string;
  fullName?: string;
  title?: string;
  specialty: string;
  subSpecialty?: string;
  department?: string;
  hospitalAffiliation: string;
  country: string;
  email: string;
  phone: string;
  licenseNumber: string;
  consultationFee: number;
  experienceYears?: number;
  languages: string[];
  availability: string;
  status: 'Active' | 'Available' | 'On Leave' | 'In Surgery / Busy' | 'In Consultation';
  activeCasesCount?: number;
  rating?: number;
  avatarUrl?: string;
  digitalStampCode?: string;
}

export interface HospitalDepartment {
  id: string;
  name: string;
  headDoctor?: string;
  bedCapacity?: number;
  floorOrWing?: string;
  keyProcedures?: string[];
}

export interface HospitalDoctorRosterItem {
  id: string;
  fullName: string;
  specialty: string;
  department: string;
  phone?: string;
  email?: string;
  licenseNumber?: string;
  languages?: string[];
  availability?: string;
  consultationFee?: number;
  status?: 'Active' | 'On Leave' | 'In Surgery / Busy';
}

export interface Hospital {
  id: string;
  hospitalCode: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
  type: 'International Referral Partner' | 'Regional Tertiary Center' | 'Specialized Medical Center';
  status: 'Verified Partner' | 'Active' | 'Pending Accreditation';
  accreditations: string[];
  establishedYear?: number;
  overview: string;
  country: string;
  city: string;
  address: string;
  airportDistance?: string;
  timezone?: string;
  phone: string;
  emergencyPhone?: string;
  email: string;
  website?: string;
  coordinatorName?: string;
  coordinatorPhone?: string;
  coordinatorEmail?: string;
  bedCount: number;
  icuBeds?: number;
  operatingTheaters?: number;
  emergency24x7: boolean;
  languagesSupported: string[];
  acceptedPaymentMethods?: string[];
  departments: HospitalDepartment[];
  affiliatedDoctors?: HospitalDoctorRosterItem[];
}

export interface MedicalTranslator {
  id: string;
  translatorCode: string; // e.g., "MB-TRN-201"
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email: string;
  phone: string;
  languagePairs: string[];
  medicalDomains?: string[];
  certificationNumber?: string;
  certificationLevel?: 'Certified Medical Interpreter (CMI)' | 'Senior Clinical Translator' | 'Sworn Medical Translator' | string;
  ratePerWord: number;
  ratePerConsult?: number;
  consultationRate?: number;
  completedCases?: number;
  completedTranslations?: number;
  status: 'Available' | 'In Live Consult' | 'Translating Dossier' | 'On Leave' | 'In Consultation';
  avatarUrl?: string;
  hrEmployeeId?: string;
}

export interface PrescriptionItem {
  id?: string;
  medicationName: string;
  dosage: string;
  route: 'Oral' | 'Oral (PO)' | 'IV' | 'Intravenous (IV)' | 'IM' | 'Intramuscular (IM)' | 'Subcutaneous' | 'Subcutaneous (SC)' | 'Topical' | 'Inhalation';
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Appointment {
  id: string;
  appointmentCode: string;
  patientId: string;
  patientName: string;
  hospitalId?: string;
  hospitalName?: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  translatorId?: string;
  translatorName?: string;
  languagePair?: string;
  date: string;
  time: string;
  durationMinutes?: number;
  type: 
    | 'Diagnostic Workup & Clinical Evaluation'
    | 'Specialized Treatment & Surgery'
    | 'In-Person Hospital Admission'
    | 'Post-Treatment Follow-Up & Monitoring'
    | 'Telemedicine Video Consult'
    | 'International Board Review'
    | 'In-Person Clinic'
    | 'Tele-Medicine Video'
    | 'Follow-Up'
    | string;
  status: 'Scheduled' | 'Checked-In' | 'In Consultation' | 'In Treatment / Surgery' | 'Post-Procedure Recovery' | 'Completed' | 'Cancelled';
  roomOrLink: string;
  clinicalScope?: 'Diagnostic Workup' | 'Surgical & Interventional Treatment' | 'Hospital In-Patient Care' | 'Post-Procedure Follow-Up & Monitoring' | 'Specialist Consultation';
  treatmentPlanSummary?: string;
  followUpTimeline?: string;
  accompanimentRequired?: boolean;
  soapSubjective?: string;
  soapObjective?: string;
  soapAssessment?: string;
  soapPlan?: string;
  icd10Code?: string;
  prescriptions?: PrescriptionItem[];
  doctorStampVerified?: boolean;
  doctorDigitalStamp?: string;
  consultationFee?: number;
  medicalCareFee?: number;
  avatarUrl?: string;
  notes?: string;
}

export interface LabParameter {
  parameter?: string;
  parameterName?: string;
  resultValue: string;
  unit: string;
  referenceRange: string;
  flag: 'Normal' | 'High' | 'Low' | 'Critical';
}

export interface DiagnosticReport {
  id: string;
  reportCode: string;
  patientId: string;
  patientName: string;
  patientCode: string;
  orderingDoctorId: string;
  orderingDoctorName: string;
  category: string;
  testTitle: string;
  sampleOrExamDate?: string;
  sampleDate?: string;
  resultDate: string;
  status: 'Pending Sample' | 'In Analysis' | 'Completed' | 'Critical Alert' | 'Translated & Verified';
  clinicalSummary?: string;
  clinicalIndication?: string;
  radiologyFindings?: string;
  conclusionDiagnosis: string;
  parameters: LabParameter[];
  originalLanguage?: string;
  translatedLanguage?: string;
  translatedSummary?: string;
  translatedSummarySo?: string;
  translatorId?: string;
  translatorName?: string;
  verifiedByDoctor?: boolean;
  doctorDigitalSignature?: string;
  verifiedByStamp?: string;
}

export interface SpecialistPayout {
  id: string;
  payoutCode: string;
  beneficiaryId: string;
  beneficiaryName: string;
  role: 'Doctor' | 'Interpreter';
  calculationBasis: string; // e.g., "8 Consultations @ $80" or "4,500 Words @ $0.08/word"
  amount: number;
  period: string;
  status: 'Pending Review' | 'Authorized' | 'Disbursed';
  paymentGateway: 'Zaad Service' | 'e-Dahab' | 'M-Pesa' | 'International Wire (SWIFT)' | 'Bank Transfer';
  accountNumber: string;
  updatedAt: string;
}

// Legacy compatibility types for existing shared components
export interface Student {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  grade: string; 
  faculty: string;
  program: string; 
  year: number;
  semester: number;
  enrollmentYear: string;
  enrollmentDate: string;
  status: 'Active' | 'Suspended' | 'Dismissed' | 'On Academic Leave' | 'Completed' | 'Graduated';
  tuitionFee?: number;
}

export type EmployeeDocumentCategory =
  | 'National ID / Passport'
  | 'Medical / Practice License'
  | 'Academic Degree & Fellowship'
  | 'Interpreter Certification (CMI)'
  | 'Employment Contract'
  | 'Police / Security Clearance'
  | 'Work Permit & Visa'
  | 'CV / Resume'
  | 'Other Legal Document';

export interface EmployeeDocument {
  id: string;
  title: string;
  category: EmployeeDocumentCategory;
  documentNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataUrl?: string;
  uploadedAt: string;
  verified?: boolean;
}

export interface Instructor {
  id: string;
  title?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  subject: string;
  faculty: string;
  program: string;
  phone: string;
  status: 'Active' | 'On Leave' | 'Terminated';
  salary?: number;
  joinDate?: string;
  avatarUrl?: string;
  nationalIdOrPassport?: string;
  licenseNumber?: string;
  issuingAuthority?: string;
  licenseIssueDate?: string;
  licenseExpiryDate?: string;
  workAuthorizationStatus?: 'Verified' | 'Pending Verification' | 'Expired' | 'Exempt';
  contractType?: 'Full-Time Permanent' | 'Specialist Consultant' | 'Fixed-Term Contract' | 'Part-Time / On-Call';
  complianceNotes?: string;
  documents?: EmployeeDocument[];
}

export interface Program {
  name: string;
  durationYears: number;
  semestersPerYear: number;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  faculty: string;
  program: string;
  isGeneral?: boolean;
  credits: number;
  description: string;
  year: number;
  semester: number;
  instructorIds: string[];
  roomIds: string[];
}

export interface Exam {
  id: string;
  courseId: string;
  classId?: string;
  subject: string;
  date: string;
  durationMinutes: number;
  totalMarks: number;
  instructorId: string;
  faculty: string;
  program: string;
  year: number;
  semester: number;
  shiftId?: string;
}

export interface ExamResult {
  id: string;
  examId: string;
  studentId: string;
  score: number;
  date: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  studentId: string;
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
}

export interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  userId?: string;
  staffName: string;
  staffRole?: string;
  department?: string;
  date: string;
  shiftName?: string;
  checkInTime: string;
  checkOutTime?: string;
  totalMinutes?: number;
  status: 'On Shift' | 'Present' | 'Late' | 'Absent' | 'On Leave' | 'Completed';
  notes?: string;
  source?: 'Profile Shift Control' | 'HR Manual Log';
}

export interface BehaviorRecord {
  id: string;
  studentId: string;
  date: string;
  time?: string;
  type: 'Positive' | 'Negative';
  description: string;
  reporter: string;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  totalAmount?: number;
  balance?: number;
  type: 'Income' | 'Expense' | 'Payroll';
  category: string;
  relatedName?: string;
  personId?: string;
  accountingClassification?: 'Accounts Receivable' | 'Accounts Payable' | 'Payroll Payable';
  period?: string;
  periodId?: string; 
  isArchived?: boolean; 
  paymentMethod?: 'Cash' | 'Bank Transfer' | 'Credit Card' | 'Cheque' | 'Zaad' | 'e-Dahab' | 'M-Pesa';
  reference?: string;
  status?: 'Settled' | 'Pending' | 'Flagged';
  // Itemized Medical Invoice Fields
  agencyIntakeFee?: number;
  doctorReviewFee?: number;
  translationFee?: number;
  adminOverheadFee?: number;
  // Tax Breakdown Snapshot
  subtotalAmount?: number;
  taxAmount?: number;
  taxRateApplied?: number;
  taxNameApplied?: string;
}

export interface AccountingPeriod {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  closedAt: string;
  closedBy: string;
  status: 'Closed';
}

export interface AppTheme {
  mode: 'light' | 'dark' | 'system';
  primaryColor: string;
  language: 'en' | 'so' | 'ar' | 'am';
}

export interface Faculty {
  id: string;
  name: string;
  code: string;
  dean: string;
  budget?: number;
  programs: Program[]; 
}

export interface Room {
  id: string;
  name: string;
  capacity: number;
  type: 'Classroom' | 'Lab' | 'Lecture Hall' | 'Office' | 'Common Area';
  building: string;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  faculty: string;
  program: string;
  year: number;
  semester: number;
  startDate: string;
  instructorId: string;
  courseIds: string[]; 
  shiftId: string;
  roomId: string;
  studentIds: string[]; 
  examIds: string[]; 
  status?: 'Active' | 'Completed' | 'Graduated';
}

export interface DashboardStats {
  totalStudents: number;
  totalInstructors: number;
  totalRevenue: number;
  upcomingExams: number;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: 'Sick' | 'Annual' | 'Casual' | 'Maternity' | 'Paternity' | 'Study' | 'Unpaid';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  appliedOn: string;
  approvedBy?: string;
}

export interface JobVacancy {
  id: string;
  title: string;
  department: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Temporary';
  location: string;
  status: 'Open' | 'Closed' | 'Draft';
  postedDate: string;
  closingDate: string;
  applicantsCount: number;
  description: string;
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  period: string;
  score: number;
  comments: string;
  reviewer: string;
  date: string;
}

export type CertificateType = 
  | 'doctorate' 
  | 'master' 
  | 'bachelor' 
  | 'diploma' 
  | 'course' 
  | 'honorary';

export type RecipientType = 'student' | 'instructor' | 'other';

export type CertificateStatus = 'Valid' | 'Pending' | 'Revoked';

export interface CertificateSignatory {
  name: string;
  title: string;
  signatureImage?: string;
}

export interface Certificate {
  id: string;
  serialNumber: string;
  certificateType: CertificateType;
  recipientType: RecipientType;
  recipientId?: string;
  recipientName: string;
  recipientEmail?: string;
  recipientNationalId?: string;
  titleOrDegree: string;
  majorOrField?: string;
  faculty?: string;
  program?: string;
  honorsOrGrade?: string;
  dissertationOrThesis?: string;
  courseCode?: string;
  citation: string;
  issueDate: string;
  graduationDate?: string;
  expiryDate?: string;
  institutionName: string;
  signatories: CertificateSignatory[];
  sealStyle?: 'gold' | 'royal-blue' | 'emerald' | 'crimson';
  templateTheme?: 'classic-gold' | 'modern-executive' | 'academic-emerald' | 'distinguished-crimson';
  verificationCode: string;
  status: CertificateStatus;
  revocationReason?: string;
  revokedAt?: string;
  templateId?: string;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
}

export interface CertificateTemplate {
  id: string;
  name: string;
  description: string;
  category: CertificateType | 'general';
  htmlContent: string;
  cssStyles: string;
  isDefault?: boolean;
  paperOrientation: 'landscape' | 'portrait';
  createdAt: string;
  updatedAt?: string;
}

export type UserNoteType = 'Note' | 'Reminder' | 'Follow-Up' | 'Checklist';
export type UserNotePriority = 'Normal' | 'Important' | 'Urgent';
export type UserNoteVisibility = 'Private' | 'Team';

export interface UserNoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface UserNote {
  id: string;
  userId: string;
  authorName: string;
  authorRole?: string;
  title: string;
  content: string;
  type: UserNoteType;
  priority: UserNotePriority;
  visibility: UserNoteVisibility;
  reminderDate?: string;
  reminderTime?: string;
  checklistItems?: UserNoteChecklistItem[];
  isPinned?: boolean;
  isCompleted?: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

