
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef, useMemo } from 'react';

import { collection, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';
import { enqueuePatientAction } from './offlineSyncService';
import { deleteLocalAttachmentBlob } from './patientFileStorage';

const LOCAL_CACHE_PREFIX = 'edubahsane_cache_';
const LOCAL_SEEDED_PREFIX = 'edubahsane_seeded_';
const LOCAL_MIGRATED_PREFIX = 'edubahsane_migrated_';

const LEGACY_DUPLICATE_STORAGE_KEYS = [
  'audit_logs',
  'role_definitions',
  'system_users',
  'notifications',
  'deletion_requests',
  'university_transactions',
  'accounting_periods',
  'leave_requests',
  'job_vacancies',
];

function safeStorageGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore QuotaExceededError / SecurityError on mobile Safari/PWA
  }
}

function safeStorageRemove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

function safeRandomUUID(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  } catch {}
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

const legacyMigrationPromises: Record<string, Promise<void>> = {};

let seededCollectionsPromise: Promise<Record<string, boolean>> | null = null;
const seededCollectionsCache: Record<string, boolean> = {};

async function getServerSeededCollections(): Promise<Record<string, boolean>> {
  if (!seededCollectionsPromise) {
    seededCollectionsPromise = (async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'seeded_collections'));
        if (snap.exists()) {
          const data = snap.data() as Record<string, boolean>;
          Object.assign(seededCollectionsCache, data);
        }
      } catch {
        // Offline or unavailable: fall back cleanly to localStorage/memory flags
      }
      return seededCollectionsCache;
    })();
  }
  return seededCollectionsPromise;
}

function isLocallyMarkedSeeded(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(`${LOCAL_SEEDED_PREFIX}${key}`) === '1';
  } catch {
    return false;
  }
}

function markLocallySeeded(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${LOCAL_SEEDED_PREFIX}${key}`, '1');
  } catch {}
}

function markServerCollectionSeeded(collectionName: string): void {
  if (!collectionName) return;
  markLocallySeeded(collectionName);
  if (seededCollectionsCache[collectionName]) return;
  seededCollectionsCache[collectionName] = true;
  setDoc(doc(db, 'settings', 'seeded_collections'), { [collectionName]: true }, { merge: true }).catch(() => {});
}

function logStructuredFirestoreError(error: unknown, operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write', path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

function readExistingLocalCacheArray<T>(key: string): T[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_CACHE_PREFIX}${key}`);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {}
  return null;
}

function getCachedData<T>(key: string, fallback: T[]): T[] {
  const existing = readExistingLocalCacheArray<T>(key);
  if (existing !== null) {
    return existing;
  }
  return fallback;
}

function setCachedData<T>(key: string, data: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${LOCAL_CACHE_PREFIX}${key}`, JSON.stringify(data));
  } catch {}
}

function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((v) => v !== undefined)
      .map((v) => sanitizeForFirestore(v)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const cleaned: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        cleaned[k] = sanitizeForFirestore(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

function migrateLocalCollectionCache(fromCollection: string, toCollection: string): void {
  if (typeof window === 'undefined' || !fromCollection || !toCollection) return;
  try {
    const existingTarget = readExistingLocalCacheArray(toCollection);
    const legacyData = readExistingLocalCacheArray(fromCollection);
    if (existingTarget === null && legacyData !== null) {
      setCachedData(toCollection, legacyData);
    }
    if (!isLocallyMarkedSeeded(toCollection) && isLocallyMarkedSeeded(fromCollection)) {
      markLocallySeeded(toCollection);
    }
  } catch {}
}

async function ensureLegacyCollectionMigrated(fromCollection: string, toCollection: string): Promise<void> {
  if (!fromCollection || !toCollection) return;
  const migrationKey = `${toCollection}_from_${fromCollection}`;
  const localFlagKey = `${LOCAL_MIGRATED_PREFIX}${migrationKey}_v1`;

  if (typeof window !== 'undefined') {
    try {
      if (localStorage.getItem(localFlagKey) === '1') {
        return;
      }
    } catch {}
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }

  if (!legacyMigrationPromises[migrationKey]) {
    legacyMigrationPromises[migrationKey] = (async () => {
      try {
        const migDocRef = doc(db, 'settings', 'migrations');
        const migSnap = await getDoc(migDocRef);
        if (migSnap.exists() && migSnap.data()?.[migrationKey] === true) {
          if (typeof window !== 'undefined') {
            try { localStorage.setItem(localFlagKey, '1'); } catch {}
          }
          markLocallySeeded(toCollection);
          seededCollectionsCache[toCollection] = true;
          return;
        }

        const [oldSnap, newSnap, serverSeededMap] = await Promise.all([
          getDocs(collection(db, fromCollection)),
          getDocs(collection(db, toCollection)),
          getServerSeededCollections(),
        ]);

        const existingIds = new Set(newSnap.docs.map(d => d.id));
        const docsToCopy = oldSnap.docs.filter(d => !existingIds.has(d.id));

        for (let i = 0; i < docsToCopy.length; i += 400) {
          const chunk = docsToCopy.slice(i, i + 400);
          const batch = writeBatch(db);
          chunk.forEach(d => {
            batch.set(doc(db, toCollection, d.id), sanitizeForFirestore({ ...d.data(), id: d.id }));
          });
          await batch.commit();
        }

        if (!oldSnap.empty || !newSnap.empty || serverSeededMap[fromCollection]) {
          markServerCollectionSeeded(toCollection);
        }

        await setDoc(
          migDocRef,
          {
            [migrationKey]: true,
            [`${migrationKey}_at`]: new Date().toISOString(),
            [`${migrationKey}_count`]: docsToCopy.length,
          },
          { merge: true }
        );

        if (typeof window !== 'undefined') {
          try { localStorage.setItem(localFlagKey, '1'); } catch {}
        }
      } catch (err) {
        console.warn(`Migration notice (${fromCollection} -> ${toCollection}):`, err);
        delete legacyMigrationPromises[migrationKey];
      }
    })();
  }

  await legacyMigrationPromises[migrationKey];
}

function useFirestoreSync<T extends { id?: string }>(
  collectionName: string, 
  initialData: T[] = [],
  priority: boolean = false,
  localOnly: boolean = false,
  legacyCollectionName?: string
) {
  // Read immediately from local storage cache (migrating any legacy local cache synchronously): 0ms startup!
  const [data, setData] = useState<T[]>(() => {
    if (legacyCollectionName) {
      migrateLocalCollectionCache(legacyCollectionName, collectionName);
    }
    return getCachedData(collectionName, initialData);
  });
  const [isLoaded, setIsLoaded] = useState(localOnly);
  const seededRef = useRef(isLocallyMarkedSeeded(collectionName));
  const seedingInFlightRef = useRef(false);
  const pendingDeletesRef = useRef<Set<string>>(new Set());
  const snapshotSeqRef = useRef(0);
  
  useEffect(() => {
    if (localOnly) {
      setIsLoaded(true);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let timerId: any;

    const startSync = async () => {
      if (legacyCollectionName) {
        await ensureLegacyCollectionMigrated(legacyCollectionName, collectionName);
        if (cancelled) return;
        if (isLocallyMarkedSeeded(collectionName) || seededCollectionsCache[collectionName]) {
          seededRef.current = true;
        }
      }

      const colRef = collection(db, collectionName);

      unsubscribe = onSnapshot(colRef, async (snapshot) => {
        if (cancelled) return;
        const seq = ++snapshotSeqRef.current;
        setIsLoaded(true);

        if (!snapshot.empty) {
          const items: T[] = [];
          snapshot.forEach(d => {
            const docData = d.data() as any;
            const normalized = { ...docData, id: d.id } as T;
            if (!pendingDeletesRef.current.has(d.id)) {
              items.push(normalized);
            }
          });
          if (!snapshot.metadata.fromCache) {
            seededRef.current = true;
            markServerCollectionSeeded(collectionName);
          }
          setData(items);
          setCachedData(collectionName, items);
          return;
        }

        // Snapshot is empty: never resurrect deleted data!
        if (snapshot.metadata.fromCache) {
          if (seededRef.current || isLocallyMarkedSeeded(collectionName) || pendingDeletesRef.current.size > 0) {
            setData([]);
            setCachedData(collectionName, []);
          }
          return;
        }

        if (seededRef.current || isLocallyMarkedSeeded(collectionName) || pendingDeletesRef.current.size > 0) {
          seededRef.current = true;
          markServerCollectionSeeded(collectionName);
          setData([]);
          setCachedData(collectionName, []);
          return;
        }

        if (seedingInFlightRef.current) return;
        seedingInFlightRef.current = true;
        try {
          const serverSeededMap = await getServerSeededCollections();
          if (cancelled || seq !== snapshotSeqRef.current) return;

          if (serverSeededMap[collectionName] || seededRef.current || isLocallyMarkedSeeded(collectionName)) {
            seededRef.current = true;
            markLocallySeeded(collectionName);
            setData([]);
            setCachedData(collectionName, []);
            return;
          }

          seededRef.current = true;
          markServerCollectionSeeded(collectionName);

          // If this collection previously operated locally (e.g., instructors), preserve its local list (even if empty [])
          const preExistingLocal = readExistingLocalCacheArray<T>(collectionName);
          const seedList = preExistingLocal !== null ? preExistingLocal : initialData;

          setData(seedList);
          setCachedData(collectionName, seedList);

          if (seedList && seedList.length > 0) {
            try {
              const batch = writeBatch(db);
              let count = 0;
              seedList.forEach((item: any) => {
                if (item?.id) {
                  batch.set(doc(db, collectionName, item.id), sanitizeForFirestore(item));
                  count++;
                }
              });
              if (count > 0) {
                batch.commit().catch(() => {});
              }
            } catch {
              seedList.forEach((item: any) => {
                if (item?.id) {
                  setDoc(doc(db, collectionName, item.id), sanitizeForFirestore(item)).catch(() => {});
                }
              });
            }
          }
        } finally {
          seedingInFlightRef.current = false;
        }
      }, (error) => {
        setIsLoaded(true);
        // Quietly operate offline if unavailable
        const code = (error as any)?.code;
        if (code === 'permission-denied') {
          logStructuredFirestoreError(error, 'list', collectionName);
        } else if (code !== 'unavailable') {
          console.warn(`Firestore sync notice (${collectionName}):`, error?.message || error);
        }
      });
    };

    if (priority) {
      startSync();
    } else {
      // Stagger non-priority collections by 350ms so critical data connects cleanly first
      timerId = setTimeout(startSync, 350);
    }

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
      if (unsubscribe) unsubscribe();
    };
  }, [collectionName, priority, localOnly, legacyCollectionName]);

  const add = (item: T) => {
    if ((item as any)?.id) {
      const cleanItem = sanitizeForFirestore(item);
      const id = (cleanItem as any).id as string;
      pendingDeletesRef.current.delete(id);
      seededRef.current = true;
      markLocallySeeded(collectionName);
      if (!localOnly) {
        markServerCollectionSeeded(collectionName);
      }
      setData(prev => {
        const next = [...prev.filter(x => (x as any).id !== id), cleanItem];
        setCachedData(collectionName, next);
        return next;
      });
      if (!localOnly) {
        setDoc(doc(db, collectionName, id), cleanItem).catch(e => {
          if ((e as any)?.code === 'permission-denied') {
            logStructuredFirestoreError(e, 'create', `${collectionName}/${id}`);
          } else {
            console.warn('Add doc notice:', e);
          }
        });
      }
    }
  };

  const update = (item: T) => {
    if ((item as any)?.id) {
      const cleanItem = sanitizeForFirestore(item);
      const id = (cleanItem as any).id as string;
      seededRef.current = true;
      markLocallySeeded(collectionName);
      if (!localOnly) {
        markServerCollectionSeeded(collectionName);
      }
      setData(prev => {
        const next = prev.map(x => (x as any).id === id ? { ...x, ...cleanItem } : x);
        setCachedData(collectionName, next);
        return next;
      });
      if (!localOnly) {
        setDoc(doc(db, collectionName, id), cleanItem, { merge: true }).catch(e => {
          if ((e as any)?.code === 'permission-denied') {
            logStructuredFirestoreError(e, 'update', `${collectionName}/${id}`);
          } else {
            console.warn('Update doc notice:', e);
          }
        });
      }
    }
  };

  const remove = (id: string) => {
    if (!id) return;
    seededRef.current = true;
    markLocallySeeded(collectionName);
    if (!localOnly) {
      pendingDeletesRef.current.add(id);
      markServerCollectionSeeded(collectionName);
    }
    setData(prev => {
      const next = prev.filter(x => (x as any).id !== id);
      setCachedData(collectionName, next);
      return next;
    });
    if (!localOnly) {
      deleteDoc(doc(db, collectionName, id))
        .then(() => {
          pendingDeletesRef.current.delete(id);
        })
        .catch(e => {
          pendingDeletesRef.current.delete(id);
          if ((e as any)?.code === 'permission-denied') {
            logStructuredFirestoreError(e, 'delete', `${collectionName}/${id}`);
          } else {
            console.warn('Delete doc notice:', e);
          }
        });
    }
  };

  return { data, add, update, remove, setData, isLoaded };
}

function getCachedSingleton<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(`edubahsane_singleton_${key}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...fallback, ...parsed };
      }
    } else if (fallback) {
      // Warm up singleton in incognito cache
      localStorage.setItem(`edubahsane_singleton_${key}`, JSON.stringify(fallback));
    }
  } catch {}
  return fallback;
}

function setCachedSingleton<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`edubahsane_singleton_${key}`, JSON.stringify(data));
  } catch {}
}

function useFirestoreSingleton<T>(docPath: string, initialData: T) {
  const [data, setData] = useState<T>(() => getCachedSingleton(docPath, initialData));
  const [isLoaded, setIsLoaded] = useState(false);
  const seededRef = useRef(false);

  useEffect(() => {
    const docRef = doc(db, docPath);
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const val = snapshot.data() as T;
        setData(val);
        setCachedSingleton(docPath, val);
      } else if (!seededRef.current && !(snapshot as any).metadata?.fromCache) {
        seededRef.current = true;
        setDoc(docRef, sanitizeForFirestore(initialData) as any).catch(() => {});
        setData(initialData);
        setCachedSingleton(docPath, initialData);
      }
      setIsLoaded(true);
    }, (error) => {
      if ((error as any)?.code !== 'unavailable') {
        console.warn(`Firestore singleton notice (${docPath}):`, error?.message || error);
      }
      setIsLoaded(true);
    });
    return () => unsubscribe();
  }, [docPath]);

  const update = (newData: Partial<T>) => {
    const updated = sanitizeForFirestore({ ...data, ...newData });
    setData(updated as T);
    setCachedSingleton(docPath, updated as T);
    setDoc(doc(db, docPath), updated, { merge: true }).catch(e => console.warn('Singleton update notice:', e));
  };

  return { data, update, isLoaded };
}

import { Patient, MedicalDoctor, MedicalTranslator, Appointment, DiagnosticReport, Hospital, Student, Instructor, Exam, AttendanceRecord, StaffAttendanceRecord, Transaction, AppTheme, UserProfile, Course, ExamResult, BehaviorRecord, Faculty, Room, Shift, Program, SchoolClass, SystemUser, AuditLog, RoleDefinition, Notification, DeletionRequest, AccountingPeriod, LeaveRequest, JobVacancy, FinanceSettings, IncomeCategoryConfig, UniversityInfo, Certificate, CertificateTemplate, UserNote } from '../types';
import { INITIAL_PATIENTS, INITIAL_DOCTORS, INITIAL_TRANSLATORS, INITIAL_APPOINTMENTS, INITIAL_DIAGNOSTIC_REPORTS, INITIAL_HOSPITALS, INITIAL_STUDENTS, INITIAL_INSTRUCTORS, INITIAL_EXAMS, INITIAL_ATTENDANCE, INITIAL_STAFF_ATTENDANCE, INITIAL_TRANSACTIONS, INITIAL_COURSES, INITIAL_EXAM_RESULTS, INITIAL_BEHAVIOR_RECORDS, INITIAL_FACULTIES, INITIAL_ROOMS, INITIAL_SHIFTS, INITIAL_CLASSES, COLOR_PRESETS, INITIAL_SYSTEM_USERS, INITIAL_ROLE_DEFINITIONS, INITIAL_LEAVE_REQUESTS, INITIAL_JOB_VACANCIES, INITIAL_AUDIT_LOGS, INITIAL_CERTIFICATES, INITIAL_CERTIFICATE_TEMPLATES } from '../constants';

// Translation Dictionary
const TRANSLATIONS = {
  en: {
    dashboard: 'Clinical Dashboard',
    notes: 'Notes & Reminders',
    patients: 'Patients & Triage',
    appointments: 'Appointments',
    'doctors-translators': 'Medical Interpreters',
    hospitals: 'Hospitals',
    diagnostics: 'Diagnostic & Lab Results',
    students: 'Patients',
    instructors: 'Doctors & Staff',
    courses: 'Clinical Packages',
    academics: 'Departments',
    exams: 'Diagnostics',
    attendance: 'Consult Queue',
    finance: 'Finance & Billing',
    management: 'System Management',
    hr: 'Human Resources',
    credentials: 'Medical Certificates',
    credentialsSub: 'Clinical Reports, Referrals & Medical Clearances',
    settings: 'Settings',
    overview: 'Clinical Overview',
    academic: 'Clinical Care',
    operations: 'Hospital Operations',
    system: 'System & Security',
    signOut: 'Sign Out',
    findModule: 'Search clinical modules...',
    securedSession: 'HIPAA/PHI Secured Session',
    phiSecuredBadge: 'PHI SECURED',
    collapseSidebar: 'Collapse Sidebar',
    expandSidebar: 'Expand Sidebar',
    role_Admin: 'Super Admin',
    role_System_Administrator: 'System Administrator',
    role_Chief_Medical_Officer: 'Chief Medical Officer',
    role_Triage_Officer: 'Triage Officer',
    role_Specialist_Doctor: 'Specialist Doctor',
    role_Medical_Interpreter: 'Medical Interpreter',
    role_Finance_Officer: 'Finance Officer',
    role_HR_Manager: 'HR Manager',
    systemAlerts: 'Clinical Alerts',
    identitySettings: 'Identity Settings',
    active: 'Active',
    welcome: 'Welcome',
    accessDenied: 'Access Denied',
    returnDashboard: 'Return to Dashboard',
    enterprise: 'Clinical Care System',
    executiveSummary: 'Clinical & Executive Command Center',
    institutionalMetrics: 'Real-time patient triage, specialist consultations, diagnostic lab velocity, and revenue telemetry',
    activeStudents: 'Registered Patients',
    academicUnits: 'Specialist Doctors',
    staffPersonnel: 'Medical Translators',
    cycleAssessments: 'Lab & Diagnostic Reports',
    vsLastCycle: 'vs last month',
    cycleRevenue: 'Clinical & Referral Revenue',
    financialVelocity: 'Multi-Gateway Financial Velocity',
    populationSpread: 'Cases by Medical Specialty',
    enrollmentByUnit: 'Patient Case Distribution',
    restrictedSummaryNode: 'Summary Node Restricted',
    revenue: 'Revenue',
    studentsCount: 'Patients Count',
    faculty: 'Department',
    month1: 'Month 1',
    month2: 'Month 2',
    month3: 'Month 3',
    month4: 'Month 4',
    month5: 'Month 5',
    activeCourses: 'Active Care Packages',
    systemHealth: 'System Health',
    operational: 'Operational',
    recentActivity: 'Recent Clinical Activity',
    recentActivitySub: 'Real-time telemetry of patient triage, SOAP consultations, and lab verifications',
    viewAllRecords: 'View All Records',
    studentRegistry: 'Student Registry',
    studentRegistrySub: 'Manage enrollment, academic records and behavior',
    bulkSync: 'Bulk Sync',
    registryExport: 'Registry Export',
    institutionalAuditFormats: 'Institutional Audit Formats',
    registryCsv: 'Registry CSV',
    registryPdf: 'Registry PDF',
    excelCompatible: 'Excel Compatible',
    officialAuditLog: 'Official Audit Log',
    searchStudents: 'Search students...',
    newAdmission: 'New Admission',
    filterFaculty: 'Filter by Faculty',
    filterProgram: 'Filter by Program',
    filterClass: 'Filter by Class',
    allFaculties: 'All Faculties',
    allPrograms: 'All Programs',
    allClasses: 'All Classes',
    registryId: 'Registry ID',
    studentIdentity: 'Identity',
    cycle: 'Cycle',
    gpa: 'GPA',
    semesterFee: 'Semester Fee',
    status: 'Status',
    adminActions: 'Admin',
    activeStatus: 'Active',
    suspendedStatus: 'Suspended',
    dismissedStatus: 'Dismissed',
    onAcademicLeaveStatus: 'On Academic Leave',
    completedStatus: 'Completed',
    graduatedStatus: 'Graduated',
    newStudentAdmission: 'New Student Admission',
    updateAcademicDossier: 'Update Academic Dossier',
    firstName: 'First Name',
    lastName: 'Last Name',
    emailAddress: 'Email Address',
    enrollmentDate: 'Enrollment Date',
    tuitionFeeLabel: 'Semester Tuition Fee ($)',
    assignCohort: 'Assign Class Cohort',
    updateCohort: 'Update Class Cohort',
    noCohortAssigned: 'No Cohort Assigned',
    classAutoNotice: "Selecting a class will automatically set the student's Faculty, Program, Year & Semester.",
    commitRegistry: 'Commit Registry',
    abort: 'Abort',
    certifiedStudentDossier: 'Certified Student Dossier',
    gpaIndex: 'GPA Index',
    activeLevel: 'Active Level',
    financialObligation: 'Financial Obligation',
    admitted: 'Admitted',
    assessmentHistory: 'Assessment History',
    behavioralConductLedger: 'Behavioral Conduct Ledger',
    addAuditEntry: 'Add Audit Entry',
    cleanConductLedger: 'Clean Conduct Ledger',
    noBehaviorEvents: 'No behavioral events have been logged for this identity.',
    exportDossierDetail: 'Export Dossier Detail',
    certifiedPdfDossier: 'Certified PDF Dossier',
    officialEvaluationSummary: 'Official Evaluation Summary',
    msWordProtocol: 'MS Word Protocol (.doc)',
    structuredAcademicRecord: 'Structured Academic Record',
    dismissDossier: 'Dismiss Dossier',
    logBehaviorEvent: 'Log Behavioral Identity Event',
    eventDate: 'Event Date',
    logTime: 'Log Time',
    behaviorType: 'Behavior Type',
    positive: 'Positive',
    negative: 'Negative',
    reportingOfficial: 'Reporting Official',
    selectReporter: 'Select Reporter...',
    detailedNarrative: 'Detailed Case Narrative',
    commitConduct: 'Commit Conduct Entry',
    securityPurge: 'Security Protocol: Data Purge Authorization',
    authorizationRequired: 'Authorization Protocol Required',
    purgeWarning: 'You are initiating a purge for student record',
    immutableAction: 'This action is immutable once authorized.',
    purgeJustification: 'Purge Justification',
    reasonForRemoval: 'Reason for removal...',
    abortPurge: 'Abort Purge',
    authorizePurge: 'Authorize Purge',
    massRegistrySync: 'Mass Registry Synchronization',
    matrixProtocol: 'Matrix Protocol',
    downloadTemplate: 'Download Template',
    dropRegistryFile: 'Drop registry file or browse disk',
    selectCsvFile: 'Select CSV File',
    clearMatrix: 'Clear Matrix',
    auditRegistryBoard: 'Audit Registry Board',
    backToBoard: 'Back to Board',
    commitVerifiedRecords: 'Commit Verified Records',
    incident: 'Incident',
    reporter: 'Reporter',
    noAssessmentFound: 'No assessment data found.',
    pageOf: 'Page',
    personnelRegistry: 'Personnel Registry',
    personnelRegistrySub: 'Manage academic staff appointments and faculty profiles',
    searchStaff: 'Search staff registry...',
    addStaffMember: 'Add Staff Member',
    allDisciplines: 'All Instruction Disciplines',
    activeRegistryCount: 'Active Registry Count',
    noStaffMatch: 'No academic personnel match your active filters.',
    clearFilters: 'Clear Registry Filters',
    staffId: 'Staff ID',
    facultyAssignment: 'Faculty Assignment',
    coreDiscipline: 'Core Discipline',
    monthlyPayroll: 'Monthly Payroll',
    viewProfessionalDossier: 'View Professional Dossier',
    certifiedAcademicProfile: 'Personnel Dossier: Certified Academic Profile',
    institutionalFaculty: 'Institutional Faculty',
    photoVerified: 'Photo Verified',
    departmentalHead: 'Departmental Head',
    registryVoid: 'Registry Void',
    administrativeAssignment: 'Administrative Assignment',
    primaryFaculty: 'Primary Faculty',
    unitSpecialization: 'Unit Specialization',
    operationalInsights: 'Operational Insights',
    studentMentorship: 'Student Mentorship',
    mentees: 'Mentees',
    facultyRank: 'Faculty Rank',
    seniorProctor: 'Senior Proctor',
    professionalMessaging: 'Professional Messaging',
    personnelExport: 'Personnel Export',
    officialSpecSheets: 'Official Spec Sheets',
    academicPdf: 'Academic PDF',
    certifiedDocument: 'Certified Document',
    rawAuditData: 'Raw Audit Data',
    dismissPersonnelAudit: 'Dismiss Personnel Audit',
    massPersonnelSync: 'Mass Personnel Registry Synchronization',
    importMatrix: 'Import Matrix',
    registryAudit: 'Registry Audit',
    pasteStaffHelp: 'Paste staff registry data or use a file. Required columns:',
    manualRegistryMatrix: 'Manual Registry Matrix',
    autoMapperActive: 'Auto-Mapper Active',
    wipeMatrixBoard: 'Wipe Matrix Board',
    verifyMatrixRegistry: 'Verify Matrix Registry',
    auditVerificationFeed: 'Audit Verification Feed',
    validatingRecords: 'Validating Identity Records',
    verified: 'Verified',
    blocked: 'Blocked',
    audit: 'Audit',
    personnelIdentity: 'Personnel Identity',
    verdict: 'Verdict',
    verifiedPass: 'Verified Pass',
    backToMatrix: 'Back to Matrix',
    refinePersonnelRecord: 'Refine Personnel Record',
    newStaffAppointment: 'New Staff Appointment Registration',
    staffProfilePhoto: 'Staff Profile Photo',
    photoUploadHelp: 'Upload a high-quality photo (PNG, JPG, WebP) for the instructor profile.',
    selectPhoto: 'Select Photo',
    removePhoto: 'Remove Photo',
    institutionalEmail: 'Institutional Email',
    institutionalFacultyField: 'Institutional Faculty',
    unitDepartment: 'Unit / Department',
    coreInstructionSubject: 'Core Instruction Subject',
    monthlySalary: 'Monthly Salary ($)',
    directPhone: 'Direct Contact Phone',
    discard: 'Discard',
    synchronizeRecord: 'Synchronize Record',
    commitRegistryRecord: 'Commit Registry Record',
    personnelPurgeTitle: 'Security Protocol: Personnel Data Purge Authorization',
    purgePersonnelWarning: 'You are initiating a purge for personnel record',
    purgeReasonPlaceholder: 'State institutional reason for record removal (e.g. Resignation, Transfer)...',
    requestFinalSignature: 'Request Final Signature',
    academicCatalog: 'Academic Catalog',
    academicCatalogSub: 'Comprehensive curriculum management system',
    searchCatalog: 'Search catalog module...',
    defineNewModule: 'Define New Module',
    catalogExport: 'Catalog Export',
    catalogCsv: 'Catalog CSV',
    catalogPdf: 'Catalog PDF',
    creditsUnit: 'Credits',
    creditUnits: 'Credit Units',
    placementDomain: 'Placement Domain',
    generalCourse: 'General Course',
    generalInstitutional: 'General Institutional',
    assignedStaff: 'Assigned Staff',
    pendingAssignment: 'Pending Assignment',
    modularLevel: 'Modular Level',
    year: 'Year',
    semester: 'Semester',
    activeCensus: 'Active Census',
    noCoursesMatch: 'No curriculum items match your active filters.',
    modifyCatalogModule: 'Modify Catalog Module',
    defineNewCourseEntry: 'Define New Course Entry',
    registryCode: 'Registry Code',
    modularTitle: 'Modular Title',
    generalCourseDesc: 'This module is shared across all faculties and programs.',
    creditUnitValue: 'Credit Unit Value',
    moduleSyllabus: 'Module Syllabus (Description)',
    moduleSyllabusPlaceholder: 'Scope and learning outcomes of this module...',
    synchronizeModule: 'Synchronize Module',
    commitToCatalog: 'Commit to Catalog',
    massCatalogSync: 'Mass Catalog Synchronization',
    manualCatalogEntry: 'Manual Catalog Entry',
    verifyRegistryData: 'Verify Registry Data',
    catalogAuditVerification: 'Catalog Audit Verification',
    validatingCurricularUnits: 'Validating Curricular Units',
    moduleDesignation: 'Module Designation',
    commitValidModules: 'Commit Valid Modules',
    curriculumPurgeTitle: 'Security Protocol: Curriculum Removal Authorization',
    purgeCurriculumWarning: 'You are initiating a purge for catalog module',
    requestPurgeClearance: 'Request Purge Clearance',
    curriculumUnitDossier: 'Curriculum Unit Dossier',
    certifiedSyllabusUnit: 'Certified Syllabus Unit',
    syllabusNarrative: 'Syllabus Narrative',
    noSyllabusText: 'Institutional syllabus text not provided for this unit.',
    resourceRegistry: 'Resource Registry',
    academicCensus: 'Academic Census',
    studentsUnit: 'Students',
    activeProctors: 'Active Proctors',
    assignedStaffUnit: 'Assigned',
    enrolledClusters: 'Enrolled Clusters',
    noClustersAssigned: 'No clusters assigned.',
    printOfficialDossier: 'Print Official Dossier',
    selectFacultyPrompt: 'Select Faculty Domain...',
    targetProgram: 'Target Program',
    selectProgramPrompt: 'Select Program...',
    generalCoursePrompt: 'General Course',
    generalCourseNote: 'This module is shared across all faculties and programs.',
    institutionalPlacement: 'Institutional Placement',
    statusOperational: 'Operational',
    // Academic Resources Page Translations
    academicResourcesTitle: 'Academic Resources',
    academicResourcesSubtitle: 'Manage institutional hierarchy, facilities, and schedules',
    facultiesTab: 'Faculties',
    classesTab: 'Classes',
    facilitiesTab: 'Facilities',
    shiftsTab: 'Shifts',
    searchFaculties: 'Search faculties...',
    searchClasses: 'Search classes...',
    searchFacilities: 'Search facilities...',
    searchShifts: 'Search shifts...',
    addFaculty: 'Add Faculty',
    addClass: 'Add Class',
    addFacility: 'Add Facility',
    addShift: 'Add Shift',
    dean: 'Dean',
    tbd: 'TBD',
    programs: 'Programs',
    activeUnits: 'Active Units',
    viewFacultyProfile: 'View Faculty Profile',
    institutionalFacultyDomain: 'Institutional Faculty Domain',
    leadAdmin: 'Lead Admin',
    searchPending: 'Search Pending',
    totalBudget: 'Total Budget',
    totalStudents: 'Total Students',
    staffCount: 'Staff Count',
    activeClasses: 'Active Classes',
    academicPrograms: 'Academic Programs',
    noProgramsDefined: 'No programs defined.',
    noClassesFoundFaculty: 'No classes found for this faculty.',
    noInstructorsFoundFaculty: 'No instructors found for this faculty.',
    noStudentsFoundFaculty: 'No students found for this faculty.',
    instructionalCohort: 'Instructional Cohort',
    academicUnit: 'Academic Unit',
    leadInstructor: 'Lead Instructor',
    unassigned: 'Unassigned',
    locationAndTime: 'Location & Time',
    flexible: 'Flexible',
    operationalContext: 'Operational Context',
    academicLevel: 'Academic Level',
    enrolledStudents: 'Enrolled Students',
    curriculumBySemester: 'Curriculum by Semester',
    assignModules: 'Assign Modules',
    noModulesAssignedYet: 'No modules assigned yet',
    presenceRate: 'Presence Rate',
    totalRecords: 'Total Records',
    fullAttendance: 'Full Attendance',
    recentActivityLog: 'Recent Activity Log',
    activeStudentRoster: 'Active Student Roster',
    noAttendanceRecords: 'No attendance records found.',
    noCohortStudents: 'No students currently enrolled in this cohort.',
    capacityLoad: 'Capacity Load',
    paxUnit: 'Pax',
    facilityHub: 'Facility Hub',
    classroomType: 'Classroom',
    labType: 'Lab',
    lectureHallType: 'Lecture Hall',
    officeType: 'Office',
    shiftCycleCommencement: 'Cycle Commencement',
    shiftCycleConclusion: 'Cycle Conclusion',
    shiftTimeline: 'Timeline',
    shiftCycle: 'Cycle',
    assignCurriculumModules: 'Assign Curriculum Modules',
    cohortSpecification: 'Cohort Specification',
    cohortSpecificationDesc: 'Select courses from the catalog to assign to this class.',
    noMatchingCoursesInCatalog: 'No matching courses found in catalog.',
    saveAssignments: 'Save Assignments',
    updateResource: 'Update',
    registerNewResource: 'Register New',
    registryCodeLabel: 'Registry Code',
    facultyNameLabel: 'Faculty Name',
    appointedDean: 'Appointed Dean',
    estimatedBudget: 'Estimated Budget',
    programsUnderFaculty: 'Programs under this Faculty',
    programNamePlaceholder: 'Program Name (e.g. B.Sc Computer Science)',
    yearsLabel: 'Years',
    semestersPerYearLabel: 'Semesters/Year',
    roomNameLabel: 'Room Name / ID',
    buildingLabel: 'Building',
    capacityLabel: 'Capacity',
    facilityTypeLabel: 'Facility Type',
    shiftIdentityLabel: 'Shift Identity',
    classNameLabel: 'Class Name',
    scheduleShiftLabel: 'Schedule Shift',
    allocatedRoomLabel: 'Allocated Room',
    startDateLabel: 'Start Date',
    selectShiftPrompt: 'Select Shift...',
    selectRoomPrompt: 'Select Room...',
    selectInstructorPrompt: 'Select Instructor...',
    dismissRegistryAudit: 'Dismiss Registry Audit',
    institutionalSyncTitle: 'Institutional Synchronization',
    importMatrixStep: 'Import Matrix',
    registryAuditStep: 'Registry Audit',
    dropRegistryFilePrompt: 'Drop registry file or browse disk',
    selectFileLabel: 'Select File',
    pasteMatrixPlaceholder: 'Paste matrix data here...',
    wipeMatrixButton: 'Wipe Matrix',
    verifyAuditRegistry: 'Verify & Audit Registry',
    institutionalIdentifier: 'Institutional Identifier',
    auditMessage: 'Audit Message',
    backToWorkspace: 'Back to Workspace',
    securityDataPurgeTitle: 'Security Protocol: Data Purge Authorization',
    purgeInitiatePrompt: 'You are initiating a purge for',
    purgeImmutableWarning: 'This action is immutable once authorized.',
    allYears: 'All Years',
    allSemesters: 'All Semesters',
    classLabelHeader: 'Class Label',
    levelHeader: 'Level',
    timelineHeader: 'Timeline',
    curriculumTab: 'Curriculum',
    rosterTab: 'Student Roster',
    importingPercent: 'Importing...',
    // Assessment & Exams Page Translations
    assessmentRegistry: 'Assessments Registry',
    assessmentRegistrySub: 'Schedule evaluations and record institutional performance',
    transcriptHistory: 'Transcript History',
    bulkSyncAssessments: 'Bulk Sync',
    scheduleAssessment: 'Schedule Assessment',
    modifyAssessment: 'Modify Assessment',
    searchAssessments: 'Search assessments...',
    objective: 'Objective',
    academicDomain: 'Academic Domain',
    chronology: 'Chronology',
    administrative: 'Administrative',
    viewDossier: 'View Dossier & Results',
    editAssessment: 'Edit Assessment',
    deleteAssessment: 'Delete Assessment',
    assessmentDossierTitle: 'Assessment Dossier & Results Management',
    meanScore: 'Mean Score',
    peakPerf: 'Peak Perf.',
    passRate: 'Pass Rate',
    enrolledCandidates: 'Enrolled Candidates',
    modifyScoresSub: 'Modify scores or bulk sync from institutional files',
    bulkSyncScores: 'Bulk Sync Scores',
    scoreMatrix: 'Score Matrix',
    certified: 'Certified',
    failVerdict: 'Fail',
    cancelAudit: 'Cancel Audit',
    saveScoreLedger: 'Save Score Ledger',
    massResultsSyncTitle: 'Mass Results Synchronization',
    scoreMatrixProtocol: 'Score Matrix Protocol',
    scoreFormatHelp: 'Format: StudentID, Score (e.g. UNI-2023-1234, 85)',
    dropScoresFile: 'Drop scores file or browse disk',
    selectScoresFile: 'Select CSV File',
    clearScoreMatrix: 'Clear Matrix',
    auditScoreBoard: 'Audit Score Board',
    candidateId: 'Candidate ID',
    candidateName: 'Candidate Name',
    score: 'Score',
    auditStatus: 'Audit Status',
    backToEditor: 'Back to Editor',
    commitVerifiedScores: 'Commit Verified Scores',
    assessmentTitle: 'Assessment Title',
    scheduledDate: 'Scheduled Date',
    totalMarks: 'Total Marks',
    assessmentDuration: 'Assessment Duration',
    minutesUnit: 'Minutes',
    hoursUnit: 'Hours',
    classCohort: 'Class Cohort',
    selectClassCohortPrompt: 'Select Class Cohort...',
    courseModule: 'Course Module',
    selectCourseModulePrompt: 'Select Course Module...',
    shift: 'Shift',
    abortAssessment: 'Abort',
    studentTranscriptTitle: 'Official Academic Transcript',
    selectStudentTranscriptPrompt: 'Select Student to Inspect Transcript...',
    chooseCandidate: 'Choose Candidate...',
    cumulativeAvg: 'Cumulative Average',
    creditsEarned: 'Credits Earned',
    successRate: 'Success Rate',
    officialTranscriptPdf: 'Official Transcript PDF',
    assessmentCode: 'Code',
    gradePoint: 'GP',
    officialTranscriptHeader: 'OFFICIAL ACADEMIC TRANSCRIPT',
    studentName: 'Student Name',
    studentIdLabel: 'Student ID',
    enrollmentYearLabel: 'Enrollment Year',
    dateGenerated: 'Date Generated',
    institutionalAssessmentSync: 'Institutional Assessment Synchronization',
    examMatrixProtocol: 'Assessment Schedule Protocol',
    examImportFormat: 'Format: Subject, Date, Duration(min), Marks, Faculty, Program, Year, Semester',
    dropExamFile: 'Drop schedule file or browse disk',
    commitVerifiedAssessments: 'Commit Verified Assessments',
    noMatchingAssessments: 'No matching assessments found in registry.',
    allDisciplinesNotice: 'Audit verified records before committing to registry.',
    // Attendance Page Translations
    institutionalAttendance: 'Institutional Attendance',
    attendanceSubtitle: 'Track daily presence and audit institutional engagement',
    logPresence: 'Log Presence',
    bulkSyncAttendance: 'Bulk Sync',
    dailyCsv: 'Daily CSV',
    presentToday: 'Present Today',
    absentCount: 'Absent Count',
    lateArrivals: 'Late Arrivals',
    excusedCount: 'Excused',
    searchAttendancePlaceholder: 'Search name, ID...',
    allCohorts: 'All Cohorts',
    allFacultiesAttendance: 'All Faculties',
    allYearsAttendance: 'All Years',
    yearN: 'Year {n}',
    studentIdentityHeader: 'Student Identity',
    academicPlacementHeader: 'Academic Placement',
    statusCheckHeader: 'Status Check',
    statusPresent: 'Present',
    statusAbsent: 'Absent',
    statusLate: 'Late',
    statusExcused: 'Excused',
    noAttendanceRecordsFound: 'No matching records found for this date',
    logStudentPresenceTitle: 'Log Student Presence',
    filterByClassOptional: 'Filter by Class Cohort (Optional)',
    allStudentsOption: 'All Students',
    selectStudentLabel: 'Select Student',
    selectStudentPromptAttendance: 'Select Student...',
    dateLabel: 'Date',
    statusLabel: 'Status',
    saveRecord: 'Save Record',
    purgeAttendanceTitle: 'Security Protocol: Record Purge Authorization',
    authorizationSequenceRequired: 'Authorization Sequence Required',
    purgeAttendanceDesc: 'You are initiating a purge for record',
    purgeAttendanceImmutable: 'This action is immutable once authorized.',
    purgeJustificationLabel: 'Purge Justification',
    purgeReasonPlaceholderText: 'Reason for removal...',
    abortPurgeButton: 'Abort Purge',
    authorizePurgeButton: 'Authorize Purge',
    massAttendanceSyncTitle: 'Mass Attendance Registry Synchronization',
    importMatrixStepTitle: 'Import Matrix',
    registryAuditStepTitle: 'Registry Audit',
    matrixProtocolTitle: 'Matrix Protocol',
    attendanceMatrixFormatDesc: 'Format: Date (YYYY-MM-DD), StudentID, Status (Present/Absent/Late/Excused)',
    downloadTemplateBtn: 'Download Template',
    dropRegistryFilePromptAttendance: 'Drop registry file or browse disk',
    selectCsvFileBtn: 'Select CSV File',
    clearMatrixBtn: 'Clear Matrix',
    auditRegistryBoardBtn: 'Audit Registry Board',
    auditColHeader: 'Audit',
    attendanceRecordColHeader: 'Attendance Record',
    verdictColHeader: 'Verdict',
    verifiedBadge: 'Verified',
    backToBoardBtn: 'Back to Board',
    commitVerifiedRecordsBtn: 'Commit Verified Records',
    institutionalPresenceAuditPdfTitle: 'INSTITUTIONAL PRESENCE AUDIT',
    presenceRateMetric: 'Presence Rate',
    // Finance Page Translations
    financeManagement: 'Finance Management',
    financeSubtitle: 'Keep track of patient invoices, doctor consult fees, translator payouts, and revenue',
    addNewRecord: 'Add New Record',
    tabOverview: 'Overview',
    tabPaymentList: 'Payment List',
    tabSearchPerson: 'Search by Person',
    tabDownloadReports: 'Download Reports',
    tabFinishMonth: 'Finish Month',
    tabSettings: 'Settings',
    moneyIn: 'Money In (Income)',
    moneyOut: 'Money Out (Expenses)',
    moneyRemaining: 'Money Remaining',
    financialTrend: 'Financial Trend',
    incomeByCategory: 'Income by Category',
    transactionRegistry: 'Transaction Registry',
    completeFinancialHistory: 'Complete Financial History',
    searchTransactionsPlaceholder: 'Search transactions...',
    filterAll: 'All',
    filterIncome: 'Income',
    filterExpense: 'Expense',
    filterPayroll: 'Payroll',
    tableIdDate: 'ID / Date',
    tableClientType: 'Client / Type',
    tableDescription: 'Description',
    tableAmount: 'Amount',
    tableAction: 'Action',
    noTransactionsFound: 'No transactions found',
    deleteTransactionConfirm: 'Delete this transaction?',
    searchPersonPlaceholder: 'Search for Student or Staff by Name, ID, or Email...',
    noMatchingRecordsRegistry: 'No matching records found in registry.',
    systemRegistryCount: 'System Registry: {n} Identities Indexed',
    profileBadge: '{type} Profile',
    printStatement: 'Print Statement',
    newTransaction: 'New Transaction',
    totalInvoiced: 'Total Invoiced',
    totalPaid: 'Total Paid',
    outstandingBalance: 'Outstanding Balance',
    financialLedger: 'Financial Ledger',
    recordsCountBadge: '{n} Records',
    tableDate: 'Date',
    tableCategory: 'Category',
    noHistoryFound: 'No history found.',
    financialIntelligenceCenter: 'Financial Intelligence Center',
    financialIntelligenceSubtitle: 'Generate institutional audit reports and performance summaries',
    exportBoardPdf: 'Export Board PDF',
    exportDataCsv: 'Export Data CSV',
    reportScope: 'Report Scope',
    dataSector: 'Data Sector',
    endDateLabel: 'End Date',
    totalRevenue: 'Total Revenue',
    totalExpenditure: 'Total Expenditure',
    netPosition: 'Net Position',
    surplusRecommendation: 'Financial trajectory represents a surplus. Recommend allocating excess reserves to departmental upgrades.',
    deficitRecommendation: 'Deficit detected for this period. Review discretionary spending immediately.',
    trendAnalysis: 'Trend Analysis',
    dataPointsBadge: '{n} Data Points',
    reportLedgerPreview: 'Report Ledger Preview',
    recordsFoundBadge: '{n} Records Found',
    tableEntityPayer: 'Entity / Payer',
    noTransactionsPeriod: 'No transactions found for this period.',
    periodClosureProtocol: 'Period Closure Protocol',
    periodClosureSubtitle: 'Lock financial cycles and generate official audit archives',
    systemCycleActive: 'System Cycle: Active',
    closeAndArchivePeriod: 'Close & Archive Period',
    periodDesignation: 'Period Designation',
    cycleStart: 'Cycle Start',
    cycleEnd: 'Cycle End',
    preliminaryAuditPreview: 'Preliminary Audit Preview',
    inflowMetric: 'Inflow',
    outflowMetric: 'Outflow',
    netMetric: 'Net',
    transactionsPendingArchive: '{n} Transactions pending archive',
    sealAndArchivePeriod: 'Seal & Archive Period',
    immutableSnapshotNote: 'This action generates an immutable snapshot.',
    archivalVault: 'Archival Vault',
    closedByLabel: 'Closed by {name}',
    vaultEmpty: 'Vault Empty',
    financeConfigurations: 'Medical Finance Configurations',
    financeConfigurationsSubtitle: 'Manage hospital billing rules, taxation, and clinical invoice formats',
    globalBillingInfo: 'Hospital & Agency Billing Info',
    schoolBusinessName: 'Medical Center / Agency Name',
    currencySymbolLabel: 'Currency Symbol',
    currencyCodeLabel: 'Currency Code',
    contactPhoneReceipts: 'Contact Phone (Invoices)',
    taxNameLabel: 'Tax Name',
    taxRateLabel: 'Tax Rate (%)',
    receiptFooterText: 'Invoice Footer Text',
    discardChanges: 'Discard Changes',
    saveConfigurations: 'Save Configurations',
    addNewFinancialRecord: 'Add New Clinical Financial Record',
    recordTransactionTitle: 'Record Medical Financial Transaction',
    transactionTypeLabel: 'Transaction Type',
    clientOrEntityLabel: 'Patient / Doctor / Interpreter',
    selectStudentOrStaffPrompt: 'Select Patient, Doctor, or Interpreter...',
    externalEntityPlaceholder: 'Entity Name (if external)',
    paymentMethodLabel: 'Payment Method',
    methodCash: 'Cash',
    methodBankTransfer: 'Bank Transfer',
    methodMobileMoney: 'Mobile Money',
    methodCheque: 'Cheque',
    totalBillAmountLabel: 'Total Bill Amount',
    amountPaidNowLabel: 'Amount Paid Now',
    remainingBalanceLabel: 'Remaining Balance',
    paymentReferenceLabel: 'Reference / Receipt #',
    cancelBtn: 'Cancel',
    recordAndGenerateReceiptBtn: 'Record & Print Receipt',
    recordTransactionBtn: 'Record Transaction',
    confirmClosePeriodTitle: 'Confirm Period Closure',
    confirmClosePeriodDesc: 'Are you sure you want to seal and archive this financial period? This action cannot be reversed.',
    confirmCloseBtn: 'Confirm & Seal Period',
    timeframeWeekly: 'This Week',
    timeframeMonthly: 'This Month',
    timeframeQuarterly: 'Last 3 Months',
    timeframeAnnual: 'Full Year',
    timeframeCustom: 'Custom Dates',
    sectorFull: 'Full Ledger (All)',
    sectorIncome: 'Revenue Only',
    sectorExpense: 'Expenditures Only',
    sectorPayroll: 'Payroll Only',
    // HR Page Translations
    hrManagement: 'Human Resources',
    hrSubtitle: 'Manage personnel, recruitment, and compensation',
    tabHRDashboard: 'Dashboard',
    tabEmployees: 'Employees',
    tabAttendance: 'Attendance',
    tabLeaveManagement: 'Leave Management',
    tabRecruitment: 'Recruitment',
    tabPayroll: 'Payroll',
    totalStaff: 'Total Staff',
    onLeave: 'On Leave',
    openPositions: 'Open Positions',
    staffByDepartment: 'Staff by Department',
    leaveRequestsBreakdown: 'Leave Requests Breakdown',
    bulkImport: 'Bulk Import',
    exportLabel: 'Export',
    exportCsv: 'Export CSV',
    exportPdf: 'Export PDF',
    selectEmployeePrompt: 'Select Employee...',
    allEmployeesCount: 'All ({n} Employees)',
    registeredEmployees: 'Registered Employees',
    searchDropdownPlaceholder: 'Search dropdown...',
    allEmployees: 'All Employees',
    showAllStaffRecords: 'Show all employee records',
    searchEmployeesPlaceholder: 'Search employees...',
    filterBtn: 'Filter',
    addStaffBtn: 'Add Staff',
    filterOptions: 'Filter Options',
    resetFilters: 'Reset',
    departmentLabel: 'Department',
    allDepartments: 'All Departments',
    statusActive: 'Active',
    statusOnLeave: 'On Leave',
    statusTerminated: 'Terminated',
    selectedEmployeeBadge: 'Selected Employee',
    showAllBtn: 'Show All',
    photoVerifiedBadge: 'Photo Verified',
    joinedLabel: 'Joined',
    viewProfileBtn: 'View Profile',
    editProfileAndPhotoTooltip: 'Edit Employee Profile & Photo',
    leaveRequestsHeader: 'Leave Requests',
    newRequestBtn: 'New Request',
    colEmployee: 'Employee',
    colType: 'Type',
    colDuration: 'Duration',
    colStatus: 'Status',
    colActions: 'Actions',
    appliedOnLabel: 'Applied: {date}',
    statusApproved: 'Approved',
    statusRejected: 'Rejected',
    statusPending: 'Pending',
    activeVacanciesHeader: 'Active Vacancies',
    postVacancyBtn: 'Post Vacancy',
    statusOpen: 'Open',
    statusClosed: 'Closed',
    statusDraft: 'Draft',
    applicantsCountLabel: 'Applicants: {n}',
    payrollCenterHeader: 'Payroll Center',
    payrollReadyNotice: 'Ready to process salaries for {n} active employees.',
    totalPayout: 'Total Payout',
    nextPayDate: 'Next Pay Date',
    initiatePayrollRun: 'Initiate Payroll Run',
    payrollHistoryHeader: 'Payroll History',
    colDate: 'Date',
    colBeneficiary: 'Beneficiary',
    colDescription: 'Description',
    colAmount: 'Amount',
    noPayrollRecordsFound: 'No payroll records found.',
    matrixProtocolHeader: 'Matrix Protocol',
    matrixProtocolDesc: 'Paste CSV data or use file upload. Format depends on active tab (Employees, Leave, Vacancy, Payroll).',
    dropRegistryPrompt: 'Drop registry file or browse disk',
    selectFileBtn: 'Select File',
    pasteCsvPlaceholder: 'Paste CSV data here...',
    verifyDataBtn: 'Verify Data',
    dataVerificationFeed: 'Data Verification Feed',
    validatingRecordsCount: 'Validating {n} Records',
    recordsVerifiedBadge: '{n} Verified',
    recordsBlockedBadge: '{n} Blocked',
    colRowDataPreview: 'Row Data Preview',
    backToMatrixBtn: 'Back to Matrix',
    commitVerifiedStaffBtn: 'Commit Verified Records ({n})',
    updateEmployeeProfileTitle: 'Update Employee Profile',
    registerNewStaffTitle: 'Register New Staff',
    staffAvatarLabel: 'Employee Profile Picture',
    staffAvatarDesc: 'Upload a clear, high-quality photo (PNG, JPG, WebP) for the personnel dossier.',
    choosePhotoBtn: 'Choose Photo',
    deletePhotoBtn: 'Delete Photo',
    noPhotoBadge: 'No Photo',
    firstNameLabel: 'First Name',
    lastNameLabel: 'Last Name',
    institutionalEmailLabel: 'Institutional Email',
    rolePositionLabel: 'Role / Position',
    monthlySalaryLabel: 'Monthly Salary ($)',
    contactPhoneLabel: 'Contact Phone',
    employeeProfileDossierTitle: 'Employee Profile Dossier',
    emailAddressLabel: 'Email Address',
    phoneLabel: 'Phone',
    closeBtn: 'Close',
    editProfilePhotoBtn: 'Edit Profile & Photo',
    updateLeaveRequestTitle: 'Update Leave Request',
    newLeaveRequestTitle: 'New Leave Request',
    leaveTypeLabel: 'Leave Type',
    reasonLabel: 'Reason',
    submitRequestBtn: 'Submit Request',
    jobPostingTitle: 'Job Posting',
    jobTitleLabel: 'Job Title',
    employmentTypeLabel: 'Employment Type',
    closingDateLabel: 'Closing Date',
    jobDescriptionLabel: 'Description',
    postVacancySubmitBtn: 'Post Vacancy',
    confirmPayrollRunTitle: 'Confirm Payroll Run',
    confirmPayrollPrompt: 'Process {month} Salaries?',
    confirmPayrollDesc: 'This will generate {count} transactions totaling ${amount} in the Finance ledger.',
    confirmAndPayBtn: 'Confirm & Pay',
    accessControlCenter: 'Access Control & Security',
    accessControlSubtitle: 'Role governance and cryptographic audit logs',
    defineRolePreset: 'Define Role Preset',
    registerPersonnel: 'Register Personnel',
    systemUsersTab: 'System Users',
    powersRolesTab: 'Powers & Roles',
    historyActionsTab: 'History Actions',
    securityAuditTab: 'Security Audit',
    searchUsersPlaceholder: 'Search by name, ID or email...',
    registryCountBadge: 'Registry Count: {n}',
    colIdentityRef: 'Identity Ref',
    colSystemId: 'System ID',
    colRolePreset: 'Role Preset',
    colAccountStatus: 'Account Status',
    colAdministrative: 'Administrative',
    statusActiveBadge: 'Active',
    statusLockedBadge: 'Locked',
    statusDisabledBadge: 'Disabled',
    viewProfileTooltip: 'View Profile',
    unlockAccountTooltip: 'Unlock Account',
    lockAccountTooltip: 'Lock Account',
    editUserTooltip: 'Edit User',
    deleteUserTooltip: 'Delete User',
    modulesCountBadge: '{n} Modules',
    actionsCountBadge: '{n} Actions',
    configurePowersBtn: 'Configure Powers',
    cloneRoleTooltip: 'Clone Role Preset',
    deleteRoleTooltip: 'Delete Role Preset',
    searchLogsPlaceholder: 'Search logs by user, action or details...',
    allActionsFilter: 'All Actions',
    createsFilter: 'Creates',
    updatesFilter: 'Updates',
    deletesFilter: 'Deletes',
    loginsFilter: 'Logins',
    colTimestamp: 'Timestamp',
    colActor: 'Actor',
    colActionType: 'Action Type',
    colTargetNode: 'Target Node',
    colDetails: 'Details',
    noLogsFoundMsg: 'No logs found',
    systemRootNode: 'System Root',
    securityConsoleTitle: 'Security Console',
    securityConsoleDesc: 'Real-time threat monitoring and cryptographic access logs.',
    systemSecureBadge: 'System Secure',
    monitoringActiveBadge: 'Monitoring Active',
    highPriorityEventsHeader: 'High Priority Events',
    noCriticalEventsMsg: 'No critical security events recorded.',
    fullAccessLedgerHeader: 'Full Access Ledger',
    colTime: 'Time',
    colUserIdentity: 'User Identity',
    colEvent: 'Event',
    colDeviceFingerprint: 'Device Fingerprint',
    searchAuditLogsPlaceholder: 'Search audit logs by actor, action, node, IP, or details...',
    auditStatusFilter: 'Status',
    auditActionFilter: 'Action Category',
    auditEntityFilter: 'Module / Entity',
    colUserAction: 'User Action & Description',
    colNode: 'Subsystem / Node',
    colIpDevice: 'IP, MAC & Device',
    colMacAddress: 'Device MAC',
    deviceMacLabelText: 'Device MAC ID',
    statusSuccess: 'Success',
    statusWarning: 'Warning',
    statusFailed: 'Failed',
    statusFlagged: 'Flagged',
    allStatuses: 'All Statuses',
    allModules: 'All Modules',
    auditMetricsTotal: 'Total Logs',
    auditMetricsSuccess: 'Success Operations',
    auditMetricsWarnings: 'Warnings & Locks',
    auditMetricsFlagged: 'Flagged & Critical',
    exportAuditCsvBtn: 'Export CSV',
    clearAuditFilters: 'Reset Filters',
    auditShowingCount: 'Showing {shown} of {total} audit records',
    auditLiveMonitoring: 'System-Wide Audit Logs',
    auditLiveMonitoringSubtitle: 'Real-time ledger of institutional operations, user actions, and state modifications across all system nodes.',
    modifyUserModalTitle: 'Modify Personnel Record',
    registerUserModalTitle: 'Institutional Identity Registration',
    fullNameInputLabel: 'Full Name',
    fullNamePlaceholder: 'e.g. Robert Johnson',
    systemUsernameInputLabel: 'System Username',
    systemUsernamePlaceholder: 'r.johnson',
    institutionalEmailInputLabel: 'Clinical Email',
    institutionalEmailPlaceholder: 'doctor@medibridge.health',
    secretPassphraseInputLabel: 'Secret Passphrase',
    roleAssignmentInputLabel: 'Role Assignment',
    assignedFacultyJurisdictionHeader: 'Assigned Medical Department',
    selectFacultyOptionPrompt: 'Select Medical Department...',
    facultyRestrictionNotice: 'This user will be restricted to managing the selected medical department.',
    accountRegistryStatusInputLabel: 'Account Registry Status',
    statusActiveOperationalOption: 'Active (Operational Access)',
    statusLockedSuspendedOption: 'Locked (Access Suspended)',
    statusDisabledExpungedOption: 'Disabled (Expunged)',
    abortBtnLabel: 'Abort',
    commitRegistryBtnLabel: 'Commit Registry',
    userProfileDetailsModalTitle: 'User Profile Details',
    emailAddressLabelText: 'Email Address',
    assignedRoleLabelText: 'Assigned Role',
    assignedFacultyLabelText: 'Assigned Department',
    unknownFacultyText: 'General Clinical Wing',
    recentActivityHeader: 'Recent Activity',
    noRecentActivityMsg: 'No recent activity found for this user.',
    unlockAccountBtnLabel: 'Unlock Account',
    lockAccountBtnLabel: 'Lock Account',
    editUserBtnLabel: 'Edit User',
    deepAuditLogModalTitle: 'Deep Audit Log Inspection',
    targetEntityLabelText: 'Target Entity',
    actorProfileLabelText: 'Actor Profile',
    deviceNetworkLabelText: 'Device & Network',
    cryptographicEventDetailsHeader: 'Cryptographic Event Details',
    systemNodeLabelText: 'System Node: {node}',
    refIdLabelText: 'Ref ID: {id}',
    closeInspectionBtnLabel: 'Close Inspection',
    configureRoleModalTitle: 'Configure Role Powers',
    defineNewRoleModalTitle: 'Define New Role',
    roleDesignationInputLabel: 'Role Designation',
    roleDesignationPlaceholder: 'e.g. Senior Medical Officer',
    systemCapabilitiesHeader: 'System Capabilities',
    grantAllBtnLabel: 'Grant All',
    revokeAllBtnLabel: 'Revoke All',
    allBtnLabel: 'All',
    noneBtnLabel: 'None',
    saveConfigurationBtnLabel: 'Save Configuration',
    personalTab: 'Personal Profile',
    institutionTab: 'Medical Center',
    appearanceTab: 'Appearance & Language',
    systemTab: 'System & PHI',
    identityManagementTitle: 'Clinical Identity Management',
    identityManagementSubtitle: 'Configure your medical board & staff credentials',
    identityVerifiedBadge: 'PHI Identity Verified',
    uploadPhotoLabel: 'Upload Photo',
    savingPhotoLabel: 'Saving...',
    visualBrandingHeader: 'Visual Branding',
    savingToDbMsg: 'Saving to database...',
    avatarUploadDesc: 'Upload or update your profile photo. Your avatar will be saved directly to the database.',
    changePhotoBtn: 'Change Photo',
    uploadPhotoBtn: 'Upload Photo',
    removePhotoBtn: 'Remove Photo',
    changeBtn: 'Change',
    removeBtn: 'Remove',
    photoSavedSuccessMsg: 'Profile photo successfully saved to the database!',
    photoRemovedSuccessMsg: 'Profile photo was removed from the database!',
    fullLegalNameLabel: 'Full Legal Name & Title',
    displayNamePlaceholder: 'Dr. / Specialist Name',
    institutionalRoleLabel: 'Clinical / System Role',
    primaryEmailLabel: 'Primary Clinical Email',
    identityLockedNotice: 'Identity metadata is synchronized with the Medical HR registry. Contact System Admin to update official credentials.',
    saveVisualChangesBtn: 'Save Visual Changes',
    registrySynchronizedBtn: 'Registry Synchronized',
    systemAestheticsTitle: 'System Aesthetics',
    themeModeLabel: 'Theme Mode',
    dayModeLabel: 'Day Mode',
    midnightModeLabel: 'Midnight',
    systemModeLabel: 'System Auto',
    accentCalibrationLabel: 'Accent Calibration',
    customColorTooltip: 'Custom Color',
    activeAccentLabel: 'Active Accent:',
    localizationSupportTitle: 'Localization & Support',
    systemLanguageLabel: 'System Language',
    helpResourcesLabel: 'Help Resources',
    documentationCardTitle: 'Clinical Protocols',
    documentationCardDesc: 'SOAP, ICD-10 & Triage Guides',
    liveSupportCardTitle: '24/7 Medical Desk',
    liveSupportCardDesc: 'Liaison & Interpreter Support',
    ticketCenterCardTitle: 'Incident Center',
    ticketCenterCardDesc: 'Report Clinical IT Issues',
    securityAuditCardTitle: 'PHI Security Audit',
    securityAuditCardDesc: 'View HIPAA Access Logs',
    systemPreferencesTitle: 'System Preferences',
    systemPreferencesSubtitle: 'Advanced hospital & facilitation settings',
    enableLandingPageLabel: 'Enable Public Medical Portal Page',
    updatedToast: 'Updated',
    landingPageToggleDesc: 'When disabled, root traffic bypasses the public portal and lands directly on the clinical login gateway',
    continuousBackupsLabel: 'Continuous PHI Registry Backups',
    continuousBackupsDesc: 'Hourly encrypted redundancy',
    pushAlertsLabel: 'Urgent Triage & Critical Lab Push Alerts',
    pushAlertsDesc: 'Desktop & Mobile triggers',
    institutionDetailsTitle: 'Medical Center & Agency Details',
    institutionDetailsSubtitle: 'Configure official Medi-Bridge hospital & facilitation branding for clinical dossiers, E-Prescriptions, and lab reports',
    updateLogoLabel: 'Update Logo',
    institutionLogoHeader: 'Medical Center Logo',
    institutionLogoDesc: 'Upload a high-resolution logo to appear on printed SOAP reports, E-Prescriptions, and diagnostic lab sheets.',
    institutionNameLabel: 'Medical Center Name (English)',
    institutionNamePlaceholder: 'e.g. Medi-Bridge Enterprise Hospital',
    contactEmailLabel: 'Clinical Contact Email',
    phoneNumberLabel: 'Emergency & Triage Phone',
    websiteUrlLabel: 'Official Website URL',
    physicalAddressLabel: 'Hospital / Agency Address',
    physicalAddressPlaceholder: 'Km4 Medical District, Hodan, Mogadishu',
    docHeaderImageLabel: 'Clinical Report Header Banner',
    uploadHeaderPrompt: 'Upload Header',
    headerTextFallbackLabel: 'Or Header Text Fallback',
    headerTextFallbackPlaceholder: 'Directorate of Clinical Services & International Referrals',
    docFooterImageLabel: 'Clinical Report Footer Stamp Banner',
    uploadFooterPrompt: 'Upload Footer',
    footerTextFallbackLabel: 'Or Footer Text Fallback',
    footerTextFallbackPlaceholder: 'This clinical record is confidential PHI and verified by the Medi-Bridge Medical Board.',
    saveDetailsBtn: 'Save Medical Center Details',
    savedBtn: 'Saved',
    notificationHubTitle: 'Clinical Notification Hub',
    notificationHubSubtitle: 'System alerts, updates, and institutional notifications',
    deletionAuditTitle: 'Deletion Audit System',
    deletionAuditSubtitle: 'Record deletion approval & cryptographic audit monitor',
    alertsTabLabel: 'Alerts',
    auditTabLabel: 'Deletion Audit',
    preferencesTabLabel: 'Notification Preferences',
    filterUnread: 'Unread',
    filterRead: 'Read',
    searchAlertsPlaceholder: 'Search alerts by keyword...',
    markAllReadBtn: 'Mark All as Read',
    clearAllBtn: 'Clear All',
    newBadge: 'New',
    dismissNotificationTooltip: 'Dismiss',
    silentArchivesTitle: 'Silent Archives',
    silentArchivesDesc: 'There are currently no notifications matching your active filters.',
    resetViewBtn: 'Reset View',
    authorizationProtocolTitle: 'Authorization Protocol',
    authorizationProtocolDesc: 'The following entities have been flagged for removal by department staff. As a Super Administrator, you must audit the reason and authorize final data wiping.',
    awaitingSignatureLabel: 'Awaiting Signature',
    auditRequestsCount: 'Requests',
    auditTag: 'Audit',
    auditEntityTypeStudent: 'Student Audit',
    auditEntityTypeInstructor: 'Instructor Audit',
    auditEntityTypeFinance: 'Finance Audit',
    auditEntityTypeCourse: 'Course Audit',
    auditEntityTypeOther: 'System Audit',
    requestedByLabel: 'Requested By:',
    timestampLabel: 'Timestamp:',
    recordIdLabel: 'Record ID:',
    authorizeDeletionBtn: 'Authorize Deletion',
    blockDeletionBtn: 'Block Deletion',
    vaultSecuredTitle: 'Vault Secured',
    vaultSecuredDesc: 'No pending deletion requests require administrative attention.',
    accessRestrictedTitle: 'Access Restricted',
    accessRestrictedDesc: 'You do not have the required security clearance to access the Deletion Audit System.',
    notificationPreferencesTitle: 'Notification Preferences',
    notificationPreferencesSubtitle: 'Configure delivery channels, frequency, and urgent system alerts',
    channelPreferencesHeader: 'Delivery Channels & Triggers',
    channelPreferencesDesc: 'Choose how and where you want to receive operational alerts',
    eventTriggersHeader: 'Event Categories & Subscriptions',
    eventTriggersDesc: 'Toggle automated event notices across institutional sectors',
    recipientProfileHeader: 'Recipient Profile & Routing',
    recipientProfileDesc: 'Verify notification endpoints synchronized with your staff profile',
    scheduleRetentionHeader: 'Schedule & Retention Policy',
    scheduleRetentionDesc: 'Define notification delivery intervals and archive lifespans',
    recipientNameLabel: 'Recipient Full Name',
    recipientEmailLabel: 'Notification Dispatch Email',
    recipientPhoneLabel: 'Urgent SMS Alert Phone',
    recipientRoleLabel: 'Assigned Security Clearance',
    profileSyncedNotice: 'Notification routing coordinates are linked to your institutional credentials.',
    toggleDesktopPushLabel: 'Desktop Push Notifications',
    toggleDesktopPushDesc: 'Show instant on-screen banners when critical events occur',
    toggleEmailDigestLabel: 'Email Summary Digest',
    toggleEmailDigestDesc: 'Receive compiled daily activity reports directly to your inbox',
    toggleSoundAlertsLabel: 'Audible Emergency Alerts',
    toggleSoundAlertsDesc: 'Play alert chimes for critical security or administrative actions',
    toggleAuditAlertsLabel: 'Deletion & Cryptographic Audits',
    toggleAuditAlertsDesc: 'Real-time warnings when records are submitted for deletion',
    toggleAcademicAlertsLabel: 'Academic & Exam Dispatches',
    toggleAcademicAlertsDesc: 'Alerts on student enrollment, exam scheduling, and grade approvals',
    toggleFinanceAlertsLabel: 'Finance & Ledger Transactions',
    toggleFinanceAlertsDesc: 'Instant notices for large fee settlements and payroll approvals',
    deliveryFrequencyLabel: 'Delivery Frequency',
    freqInstant: 'Real-time (Instant)',
    freqHourly: 'Hourly Batch',
    freqDaily: 'Daily Consolidated Digest',
    retentionPeriodLabel: 'Archive Retention Period',
    retention7Days: '7 Days (Standard)',
    retention30Days: '30 Days (Extended)',
    retention90Days: '90 Days (Institutional Archive)',
    quietHoursLabel: 'Quiet Hours / Do Not Disturb',
    quietHoursDesc: 'Mute non-critical alerts between specified hours',
    quietHoursEnabled: 'Enabled',
    quietHoursDisabled: 'Disabled',
    savePreferencesBtn: 'Save Notification Preferences',
    preferencesSavedSuccess: 'Preferences saved successfully!',
    automatedMonitorTitle: 'Automated System Monitor',
    integrityEngineTitle: 'Integrity Verification Engine',
    automatedMonitorDesc: 'EduBahsane is currently running optimized validation checks across all registry sectors.',
    integrityEngineDesc: 'Advanced cryptographic ledger checks completed. All record identities are synchronized and valid.',
    statusNominalLabel: 'Status: Nominal',
    allMarkedReadToast: 'All notifications marked as read',
    allClearedToast: 'All notifications cleared',
    recipientNamePlaceholder: 'Enter recipient full name...',
    recipientEmailPlaceholder: 'Enter routing email address...',
    recipientPhonePlaceholder: 'Enter urgent phone number...',
    systemAdminRole: 'System Administrator',
    verifiedClearanceBadge: 'Verified Clearance',
    inspectNotificationTooltip: 'Inspect Notification',
    viewAllAlertsLabel: 'Showing all institutional alerts and security dispatches'
  },
  // ... other languages (kept as is for brevity, HR logic doesn't depend heavily on them yet)
  so: {
    dashboard: 'Warbixinta Guud',
    notes: 'Xusuus-qor & Xasuusin',
    patients: 'Bukaannada & Triage',
    appointments: 'Ballamaha (Appointments)',
    'doctors-translators': 'Turjubaannada Caafimaadka',
    hospitals: 'Cisbitaallada (Hospitals)',
    diagnostics: 'Jawaabaha Baadhitaanada',
    students: 'Bukaannada',
    instructors: 'Dhakhaatiirta & Shaqaalaha',
    courses: 'Adeegyada Caafimaadka',
    academics: 'Waaxyaha Caafimaadka',
    exams: 'Baadhitaanada',
    attendance: 'Safafka Ballamaha',
    finance: 'Maaliyadda & Lacag-bixinta',
    management: 'Maamulka Nidaamka',
    hr: 'Maamulka Shaqaalaha',
    credentials: 'Warqadaha Caafimaadka',
    credentialsSub: 'Warbixinada Caafimaadka, Gudbinta & Caddeymaha',
    settings: 'Habaynta Guud',
    overview: 'Guudmarka Cisbitaalka',
    academic: 'Adeegyada Caafimaadka',
    operations: 'Maamulka & Hawlaha',
    system: 'Amniga & Nidaamka',
    signOut: 'Ka Bax Nidaamka',
    findModule: 'Raadi qaybaha caafimaadka...',
    securedSession: 'Kulan Caafimaad oo Sugan',
    phiSecuredBadge: 'XOGTA BUKAANKA WAA SUGAN TAHAY',
    collapseSidebar: 'Yaree Liiska Dhinaca',
    expandSidebar: 'Ballaari Liiska Dhinaca',
    role_Admin: 'Maamulaha Sare (Super Admin)',
    role_System_Administrator: 'Maamulaha Nidaamka',
    role_Chief_Medical_Officer: 'Agaasimaha Caafimaadka (CMO)',
    role_Triage_Officer: 'Sarkaalka Qaabilaadda (Triage)',
    role_Specialist_Doctor: 'Dhakhtar Takhasus Leh',
    role_Medical_Interpreter: 'Turjubaan Caafimaad',
    role_Finance_Officer: 'Sarkaalka Maaliyadda',
    role_HR_Manager: 'Maamulaha Shaqaalaha',
    systemAlerts: 'Ogeysiisyada Caafimaadka',
    identitySettings: 'Habaynta Aqoonsiga',
    active: 'Firfircoon',
    welcome: 'Soo Dhawow',
    accessDenied: 'Gelitaanka Waa La Diiday',
    returnDashboard: 'Ku Laabo Warbixinta Guud',
    enterprise: 'Nidaamka Caafimaadka',
    executiveSummary: 'Xarunta Sare ee Maamulka Caafimaadka & Bukaanka',
    institutionalMetrics: 'Xogta tooska ah ee bukaanka, ballamaha dhakhaatiirta, jawaabaha shaybaadhka iyo maaliyadda',
    activeStudents: 'Bukaannada Diiwaan-gashan',
    academicUnits: 'Dhakhaatiirta Takhasuska',
    staffPersonnel: 'Turjubaannada Caafimaadka',
    cycleAssessments: 'Jawaabaha Baadhitaanada',
    vsLastCycle: 'marka loo eego bishii hore',
    cycleRevenue: 'Dakhliga Adeegyada Caafimaadka',
    financialVelocity: 'Xawaaraha Lacag-bixinta (Zaad / e-Dahab / Bank)',
    populationSpread: 'Kiisaska Bukaanka & Takhasusyada',
    enrollmentByUnit: 'Bukaanka Waax kasta',
    restrictedSummaryNode: 'Qaybta Kooban Waa Xaddidan Tahay',
    revenue: 'Dakhliga',
    studentsCount: 'Tirada Bukaanka',
    faculty: 'Waaxda Caafimaadka',
    month1: 'Bisha 1aad',
    month2: 'Bisha 2aad',
    month3: 'Bisha 3aad',
    month4: 'Bisha 4aad',
    month5: 'Bisha 5aad',
    activeCourses: 'Adeegyada Shaqaynaya',
    systemHealth: 'Xaaladda Nidaamka',
    operational: 'Wuu Shaqaynayaa',
    recentActivity: 'Dhaqdhaqaaqyadii Caafimaad ee Ugu Dambeeyay',
    recentActivitySub: 'Diiwaanka tooska ah ee qaabilaadda bukaanka, la-talinta SOAP, iyo jawaabaha shaybaarka',
    viewAllRecords: 'Eeg Dhammaan Diiwaannada',
    studentRegistry: 'Diiwaanka Ardayda',
    studentRegistrySub: 'Maamul diiwaangelinta, xogta waxbarashada iyo anshaxa',
    bulkSync: 'Isku-dhaf Wadareed',
    registryExport: 'Dhoofinta Diiwaanka',
    institutionalAuditFormats: 'Qaababka Hantidhawrka Machadka',
    registryCsv: 'CSV Diiwaanka',
    registryPdf: 'PDF Diiwaanka',
    excelCompatible: 'La jaanqaada Excel',
    officialAuditLog: 'Diiwaanka Rasmiga ah',
    searchStudents: 'Raadi ardayda...',
    newAdmission: 'Qorid Cusub',
    filterFaculty: 'Kala shaandhee Kulliyad',
    filterProgram: 'Kala shaandhee Barnaamij',
    filterClass: 'Kala shaandhee Fasalka',
    allFaculties: 'Dhammaan Kulliyadaha',
    allPrograms: 'Dhammaan Barnaamijyada',
    allClasses: 'Dhammaan Fasalada',
    registryId: 'Aqoonsiga Diiwaanka',
    studentIdentity: 'Aqoonsiga Ardayga',
    cycle: 'Wareegga',
    gpa: 'GPA',
    semesterFee: 'Kharashka Simistarka',
    status: 'Xaaladda',
    adminActions: 'Maamulka',
    activeStatus: 'Firfircoon',
    suspendedStatus: 'Hakad',
    dismissedStatus: 'La eryay',
    onAcademicLeaveStatus: 'Fasax Waxbarasho',
    completedStatus: 'Dhammaystiray',
    graduatedStatus: 'Qalinjabiyey',
    newStudentAdmission: 'Qorista Arday Cusub',
    updateAcademicDossier: 'Cusboonaysii Faylka Ardayga',
    firstName: 'Magaca Koowaad',
    lastName: 'Magaca Qoyska',
    emailAddress: 'Cinwaanka Iimaylka',
    enrollmentDate: 'Taariikhda Qorista',
    tuitionFeeLabel: 'Kharashka Simistarka ($)',
    assignCohort: 'U qoondee Fasalka',
    updateCohort: 'Wax ka beddel Fasalka',
    noCohortAssigned: 'Lama qoondeyn fasal',
    classAutoNotice: 'Doorashada fasalku waxay si toos ah u dejinaysaa Kulliyadda, Barnaamijka, Sanadka & Simistarka ardayga.',
    commitRegistry: 'Kaydi Diiwaanka',
    abort: 'Ka Noqo',
    certifiedStudentDossier: 'Faylka Rasmiga ah ee Ardayga',
    gpaIndex: 'Heerka GPA',
    activeLevel: 'Heerka Firfircoon',
    financialObligation: 'Waajibka Maaliyadeed',
    admitted: 'Sanadkii La Qoray',
    assessmentHistory: 'Taariikhda Qiimeynta',
    behavioralConductLedger: 'Diiwaanka Anshaxa',
    addAuditEntry: 'Ku dar Diiwaan Anshax',
    cleanConductLedger: 'Diiwaan Anshax oo Nadiif ah',
    noBehaviorEvents: 'Wax dhacdooyin anshaxeed ah looma diiwaangelin ardaygan.',
    exportDossierDetail: 'Dhoofi Faahfaahinta Faylka',
    certifiedPdfDossier: 'Faylka PDF ee Shahaadaysan',
    officialEvaluationSummary: 'Warbixinta Qiimeynta Rasmiga ah',
    msWordProtocol: 'Qoraalka Word (.doc)',
    structuredAcademicRecord: 'Diiwaan Waxbarasho oo Habaysan',
    dismissDossier: 'Xidh Faylka',
    logBehaviorEvent: 'Diiwaangeli Dhacdo Anshaxeed',
    eventDate: 'Taariikhda Dhacdada',
    logTime: 'Waqtiga Diiwaangelinta',
    behaviorType: 'Nooca Anshaxa',
    positive: 'Togan',
    negative: 'Taban',
    reportingOfficial: 'Masuulka Soo Tebiyey',
    selectReporter: 'Dooro Masuulka...',
    detailedNarrative: 'Faahfaahinta Dhacdada',
    commitConduct: 'Kaydi Diiwaanka Anshaxa',
    securityPurge: 'Hab-maamuuska Amniga: Oggolaanshaha Tirtiridda',
    authorizationRequired: 'Waxaa Loo Baahan Yahay Oggolaansho',
    purgeWarning: 'Waxaad bilaabaysaa tirtiridda diiwaanka ardayga',
    immutableAction: 'Falkan dib loogama noqon karo marka la oggolaado.',
    purgeJustification: 'Sababta Tirtiridda',
    reasonForRemoval: 'Sababta meesha looga saarayo...',
    abortPurge: 'Jooji Tirtiridda',
    authorizePurge: 'Oggolow Tirtiridda',
    massRegistrySync: 'Isku-dhafka Diiwaanka Guud',
    matrixProtocol: 'Hab-maamuuska Xogta',
    downloadTemplate: 'Soo Dejiso Qaabka',
    dropRegistryFile: 'Soo jiid faylka ama ka raadi kombiyuutarka',
    selectCsvFile: 'Dooro Faylka CSV',
    clearMatrix: 'Nadiifi Xogta',
    auditRegistryBoard: 'Hubi Diiwaanka',
    backToBoard: 'Ku noqo Qoraalka',
    commitVerifiedRecords: 'Kaydi Diiwaannada La Hubiyey',
    incident: 'Dhacdo',
    reporter: 'Soo Gudbiyey',
    noAssessmentFound: 'Wax xog imtixaan ah lama helin.',
    pageOf: 'Bogga',
    personnelRegistry: 'Diiwaanka Macallimiinta',
    personnelRegistrySub: 'Maamul shaqaalaha tacliinta iyo faylalka macallimiinta',
    searchStaff: 'Raadi diiwaanka shaqaalaha...',
    addStaffMember: 'Ku dar Macallin Cusub',
    allDisciplines: 'Dhammaan Maadooyinka / Takhasusyada',
    activeRegistryCount: 'Tirada Guud ee Macallimiinta',
    noStaffMatch: 'Ma jiraan shaqaale tacliin oo ku habboon shaandhayntaada.',
    clearFilters: 'Dib u celi Shaandhaynta',
    staffId: 'Aqoonsiga Shaqaalaha',
    facultyAssignment: 'Kulliyadda & Qeybta',
    coreDiscipline: 'Maaddada Koowaad',
    monthlyPayroll: 'Mushaharka Bishii',
    viewProfessionalDossier: 'Eeg Faylka Xirfadeed',
    certifiedAcademicProfile: 'Faylka Shaqaalaha: Xogta Aqooneed ee Rasmiga ah',
    institutionalFaculty: 'Xubin Kulliyadeed',
    photoVerified: 'Sawir La Xaqiijiyey',
    departmentalHead: 'Madaxa Qeybta',
    registryVoid: 'Lama Heli Karin',
    administrativeAssignment: 'Shaqada Maamul & Tacliin',
    primaryFaculty: 'Kulliyadda Koowaad',
    unitSpecialization: 'Takhasuska Qeybta',
    operationalInsights: 'Xogta Shaqada & Dakhliga',
    studentMentorship: 'Hagidda Ardayda',
    mentees: 'Arday',
    facultyRank: 'Darajada Aqooneed',
    seniorProctor: 'Macallin Sare',
    professionalMessaging: 'Fariimaha Xirfadeed',
    personnelExport: 'Dhoofi Xogta Macallinka',
    officialSpecSheets: 'Waraaqaha Rasmiga ah ee Shaqaalaha',
    academicPdf: 'PDF Aqooneed',
    certifiedDocument: 'Dukumenti La Xaqiijiyey',
    rawAuditData: 'Xogta Hantidhawrka Tooska ah',
    dismissPersonnelAudit: 'Xidh Faylka',
    massPersonnelSync: 'Isku-dhafka Diiwaanka Shaqaalaha Guud',
    importMatrix: 'Matrix-ka Soo Dejinta',
    registryAudit: 'Hubinta Diiwaanka',
    pasteStaffHelp: 'Ku dhaji xogta macallimiinta ama dooro fayl. Tiirarka loo baahan yahay:',
    manualRegistryMatrix: 'Geli Xogta Matrix-ka Gacanta',
    autoMapperActive: 'Kala-soocaha Tooska ah Wuu Shaqaynayaa',
    wipeMatrixBoard: 'Tirtir Xogta Matrix-ka',
    verifyMatrixRegistry: 'Xaqiiji Matrix-ka Shaqaalaha',
    auditVerificationFeed: 'Natiijada Hubinta Hantidhawrka',
    validatingRecords: 'Hubinta Xogta Shaqaalaha',
    verified: 'La Xaqiijiyey',
    blocked: 'La Diiday',
    audit: 'Hubinta',
    personnelIdentity: 'Aqoonsiga Macallinka',
    verdict: 'Go\'aanka',
    verifiedPass: 'Wuu Gudbay',
    backToMatrix: 'Ku noqo Matrix-ka',
    refinePersonnelRecord: 'Cusboonaysii Xogta Macallinka',
    newStaffAppointment: 'Diiwaangelinta Macallin Cusub',
    staffProfilePhoto: 'Sawirka Profile-ka Shaqaalaha',
    photoUploadHelp: 'Soo geli sawir tayo leh (PNG, JPG, WebP) oo loogu talagalay profile-ka macallinka ama shaqaalaha.',
    selectPhoto: 'Dooro Sawir',
    removePhoto: 'Tirtir Sawirka',
    institutionalEmail: 'Iimaylka Jaamacadda',
    institutionalFacultyField: 'Kulliyadda',
    unitDepartment: 'Qeybta / Barnaamijka',
    coreInstructionSubject: 'Maaddada Koowaad',
    monthlySalary: 'Mushaharka Bishii ($)',
    directPhone: 'Telefoonka Tooska ah',
    discard: 'Ka Noqo',
    synchronizeRecord: 'Cusboonaysii Xogta',
    commitRegistryRecord: 'Kaydi Xogta Macallinka',
    personnelPurgeTitle: 'Hab-maamuuska Amniga: Oggolaanshaha Tirtiridda Shaqaalaha',
    purgePersonnelWarning: 'Waxaad bilaabaysaa tirtiridda diiwaanka macallinka',
    purgeReasonPlaceholder: 'Qor sababta rasmiga ah ee meesha looga saarayo (tusaale: Is-casilaad, Beddel)...',
    requestFinalSignature: 'Codso Saxiixa Tirtiridda',
    academicCatalog: 'Buug-yaraha Maadooyinka Tacliinta',
    academicCatalogSub: 'Nidaamka maamulka manhajka iyo maadooyinka tacliinta',
    searchCatalog: 'Raadi maaddada ama koodhka...',
    defineNewModule: 'Ku dar Maaddo Cusub',
    catalogExport: 'Dhoofi Maadooyinka',
    catalogCsv: 'Maadooyinka CSV',
    catalogPdf: 'Maadooyinka PDF',
    creditsUnit: 'Dhibcood',
    creditUnits: 'Cutubyo Dhibco ah',
    placementDomain: 'Kulliyadda & Qeybta',
    generalCourse: 'Maaddo Guud',
    generalInstitutional: 'Maaddo Guud oo Kulliyadaha Dhan ah',
    assignedStaff: 'Macallimiinta Loo Qoondeeyey',
    pendingAssignment: 'Lama Qoondeyn',
    modularLevel: 'Heerka Tacliinta',
    year: 'Sanadka',
    semester: 'Simistarka',
    activeCensus: 'Ardayda Diiwaangashan',
    noCoursesMatch: 'Ma jiraan maadooyin ku habboon shaandhayntaada.',
    modifyCatalogModule: 'Wax ka beddel Maaddada',
    defineNewCourseEntry: 'Diiwaangeli Maaddo Cusub',
    registryCode: 'Koodhka Maaddada',
    modularTitle: 'Magaca Maaddada',
    generalCourseDesc: 'Maaddadan waxaa wadaaga dhammaan kulliyadaha iyo barnaamijyada.',
    creditUnitValue: 'Qiimaha Dhibcaha Muxaadarada',
    moduleSyllabus: 'Sharaxaadda & Manhajka Maaddada',
    moduleSyllabusPlaceholder: 'Hadafyada iyo nuxurka waxbarasho ee maaddadan...',
    synchronizeModule: 'Cusboonaysii Maaddada',
    commitToCatalog: 'Kaydi Maaddada',
    massCatalogSync: 'Isku-dhafka Guud ee Maadooyinka',
    manualCatalogEntry: 'Geli Maadooyinka Gacanta',
    verifyRegistryData: 'Xaqiiji Xogta Maadooyinka',
    catalogAuditVerification: 'Hubinta Hantidhawrka Maadooyinka',
    validatingCurricularUnits: 'Hubinta Cutubyada Maadooyinka',
    moduleDesignation: 'Magaca & Koodhka Maaddada',
    commitValidModules: 'Kaydi Maadooyinka La Hubiyey',
    curriculumPurgeTitle: 'Hab-maamuuska Amniga: Oggolaanshaha Tirtiridda Maaddada',
    purgeCurriculumWarning: 'Waxaad bilaabaysaa tirtiridda maaddada manhajka',
    requestPurgeClearance: 'Codso Oggolaanshaha Tirtiridda',
    curriculumUnitDossier: 'Faylka Rasmiga ah ee Maaddada',
    certifiedSyllabusUnit: 'Cutub Manhaj oo La Xaqiijiyey',
    syllabusNarrative: 'Faahfaahinta Manhajka & Nuxurka',
    noSyllabusText: 'Qoraal faahfaahsan oo manhaj ah lagama bixin maaddadan.',
    resourceRegistry: 'Diiwaanka Kheyraadka & Ardayda',
    academicCensus: 'Tirada Ardayda',
    studentsUnit: 'Arday',
    activeProctors: 'Macallimiinta Shaqaynaysa',
    assignedStaffUnit: 'Qoondaysan',
    enrolledClusters: 'Fasallada Dhiganaya',
    noClustersAssigned: 'Fasalna looma qoondeyn.',
    printOfficialDossier: 'Daabac Faylka Rasmiga ah',
    selectFacultyPrompt: 'Dooro Kulliyadda...',
    targetProgram: 'Barnaamijka la Doortay',
    selectProgramPrompt: 'Dooro Barnaamijka...',
    generalCoursePrompt: 'Maaddo Guud',
    generalCourseNote: 'Maaddadan waxaa wadaaga dhammaan kulliyadaha iyo barnaamijyada.',
    institutionalPlacement: 'Qeybta & Kulliyadda',
    statusOperational: 'Shaqaynaysa',
    // Academic Resources Page Translations
    academicResourcesTitle: 'Kheyraadka & Xarumaha Tacliinta',
    academicResourcesSubtitle: 'Maamul qaab-dhismeedka kulliyadaha, xarumaha, iyo jadwallada',
    facultiesTab: 'Kulliyadaha',
    classesTab: 'Fasallada',
    facilitiesTab: 'Xarumaha / Qollada',
    shiftsTab: 'Wareegyada / Xilliyada',
    searchFaculties: 'Baadh kulliyadaha...',
    searchClasses: 'Baadh fasallada...',
    searchFacilities: 'Baadh xarumaha...',
    searchShifts: 'Baadh wareegyada...',
    addFaculty: 'Kudar Kulliyad',
    addClass: 'Kudar Fasal',
    addFacility: 'Kudar Qol/Xarun',
    addShift: 'Kudar Wareeg/Waqti',
    dean: 'Guddoomiyaha',
    tbd: 'Lama magacaabin',
    programs: 'Barnaamijyada',
    activeUnits: 'Qaybood oo Shaqaynaya',
    viewFacultyProfile: 'Eeg Xogta Kulliyadda',
    institutionalFacultyDomain: 'Nidaamka Kulliyadda ee Xarunta',
    leadAdmin: 'Maamulaha Sare',
    searchPending: 'Magacaabis sugaysa',
    totalBudget: 'Wadarta Miisaaniyadda',
    totalStudents: 'Wadarta Ardayda',
    staffCount: 'Tirada Shaqaalaha/Macallimiinta',
    activeClasses: 'Fasallada Shaqaynaya',
    academicPrograms: 'Barnaamijyada Tacliinta',
    noProgramsDefined: 'Barnaamijyo looma qeexin.',
    noClassesFoundFaculty: 'Fasallo lagama helin kulliyaddan.',
    noInstructorsFoundFaculty: 'Macallimiin lagama helin kulliyaddan.',
    noStudentsFoundFaculty: 'Arday lagama helin kulliyaddan.',
    instructionalCohort: 'Dufcadda Fasalka',
    academicUnit: 'Qaybta Tacliinta',
    leadInstructor: 'Macallinka Hormuudka ah',
    unassigned: 'Aan la qoondayn',
    locationAndTime: 'Goobta & Waqtiga',
    flexible: 'Dabacsan',
    operationalContext: 'Xogta Howlgalka Fasalka',
    academicLevel: 'Heerka Tacliinta',
    enrolledStudents: 'Ardayda Diiwaangashan',
    curriculumBySemester: 'Manhajka Simistarka',
    assignModules: 'Qoondee Maadooyin',
    noModulesAssignedYet: 'Weli maadooyin looma qoondeyn',
    presenceRate: 'Heerka Imaanshaha',
    totalRecords: 'Wadarta Diiwaannada',
    fullAttendance: 'Imaanshaha Buuxa',
    recentActivityLog: 'Diiwaanka Dhowaan',
    activeStudentRoster: 'Liiska Ardayda Firfircoon',
    noAttendanceRecords: 'Diiwaan imaansho lama helin.',
    noCohortStudents: 'Arday hadda kuma qorna dufcaddan.',
    capacityLoad: 'Qaadashada Xarunta',
    paxUnit: 'Qof',
    facilityHub: 'Xarunta Qolka',
    classroomType: 'Fasal',
    labType: 'Sheybaar',
    lectureHallType: 'Hoolka Muxaadarada',
    officeType: 'Xafiis',
    shiftCycleCommencement: 'Bilaawga Wareegga',
    shiftCycleConclusion: 'Dhamaadka Wareegga',
    shiftTimeline: 'Jadwalka Waqtiga',
    shiftCycle: 'Wareeg',
    assignCurriculumModules: 'Qoondee Maadooyinka Manhajka',
    cohortSpecification: 'Qeexidda Dufcadda',
    cohortSpecificationDesc: 'Dooro maadooyinka diiwaanka si aad ugu qoondeyso fasalkan.',
    noMatchingCoursesInCatalog: 'Maadooyin ku habboon lagama helin diiwaanka.',
    saveAssignments: 'Keydi Qoondeynta',
    updateResource: 'Cusboonaysii',
    registerNewResource: 'Diiwaangeli Cusub',
    registryCodeLabel: 'Koodhka Diiwaanka',
    facultyNameLabel: 'Magaca Kulliyadda',
    appointedDean: 'Guddoomiyaha la Magacaabay',
    estimatedBudget: 'Miisaaniyadda Qiyaasta ah',
    programsUnderFaculty: 'Barnaamijyada hoos taga Kulliyaddan',
    programNamePlaceholder: 'Magaca Barnaamijka (tusaale B.Sc Computer Science)',
    yearsLabel: 'Sanado',
    semestersPerYearLabel: 'Simistar/Sanad',
    roomNameLabel: 'Magaca Qolka / Aqoonsiga',
    buildingLabel: 'Dhismaha',
    capacityLabel: 'Qaadashada',
    facilityTypeLabel: 'Nooca Qolka/Xarunta',
    shiftIdentityLabel: 'Magaca Wareegga/Waqtiga',
    classNameLabel: 'Magaca Fasalka',
    scheduleShiftLabel: 'Wareegga Waqtiga',
    allocatedRoomLabel: 'Qolka loo Qoondeeyey',
    startDateLabel: 'Taariikhda Bilaawga',
    selectShiftPrompt: 'Dooro Wareegga...',
    selectRoomPrompt: 'Dooro Qolka...',
    selectInstructorPrompt: 'Dooro Macallinka...',
    dismissRegistryAudit: 'Xidh Baaritaanka Diiwaanka',
    institutionalSyncTitle: 'Isku-dhafka Guud ee Xarunta',
    importMatrixStep: 'Hab-raaca Xogta',
    registryAuditStep: 'Hubinta Diiwaanka',
    dropRegistryFilePrompt: 'Soo geli faylka diiwaanka ama ka raadi kombiyuutarka',
    selectFileLabel: 'Dooro Fayl',
    pasteMatrixPlaceholder: 'Ku dhaji xogta halkan...',
    wipeMatrixButton: 'Tirtir Qoraalka',
    verifyAuditRegistry: 'Xaqiiji & Baar Diiwaanka',
    institutionalIdentifier: 'Aqoonsiga Xarunta',
    auditMessage: 'Farriinta Hubinta',
    backToWorkspace: 'Ku noqo Goobta Shaqada',
    securityDataPurgeTitle: 'Hab-maamuuska Amniga: Oggolaanshaha Tirtiridda Xogta',
    purgeInitiatePrompt: 'Waxaad bilaabaysaa tirtiridda',
    purgeImmutableWarning: 'Tallaabadan lagama noqon karo marka la oggolaado.',
    allYears: 'Dhammaan Sanadaha',
    allSemesters: 'Dhammaan Simistarrada',
    classLabelHeader: 'Magaca Fasalka',
    levelHeader: 'Heerka',
    timelineHeader: 'Waqtiga',
    curriculumTab: 'Manhajka',
    rosterTab: 'Liiska Ardayda',
    importingPercent: 'Waa la soo dejinayaa...',
    // Assessment & Exams Page Translations
    assessmentRegistry: 'Diiwaanka Imtixaannada',
    assessmentRegistrySub: 'Jadwaley qiimeynta oo diiwaangeli natiijooyinka waxbarashada',
    transcriptHistory: 'Taariikhda Natiijooyinka (Transcript)',
    bulkSyncAssessments: 'Isku-dhafka Guud',
    scheduleAssessment: 'Jadwaley Imtixaan',
    modifyAssessment: 'Wax ka beddel Imtixaanka',
    searchAssessments: 'Raadi imtixaannada...',
    objective: 'Maaddada / Ujeeddada',
    academicDomain: 'Kulliyadda & Barnaamijka',
    chronology: 'Waqtiga & Taariikhda',
    administrative: 'Maamulka',
    viewDossier: 'Eeg Faylka & Natiijooyinka',
    editAssessment: 'Wax ka beddel Imtixaanka',
    deleteAssessment: 'Tirtir Imtixaanka',
    assessmentDossierTitle: 'Faylka Imtixaanka & Maamulka Natiijooyinka',
    meanScore: 'Celceliska Dhibcaha',
    peakPerf: 'Dhibcaha Ugu Sarreeya',
    passRate: 'Boqolkiiba Baasay',
    enrolledCandidates: 'Ardayda Diiwaangashan',
    modifyScoresSub: 'Wax ka beddel dhibcaha ama ku dar feylasha dhibcaha',
    bulkSyncScores: 'Isku-dhafka Dhibcaha CSV',
    scoreMatrix: 'Dhibcaha Imtixaanka',
    certified: 'Baasay (Gudbay)',
    failVerdict: 'Dhacay (Haray)',
    cancelAudit: 'Ka Noqo',
    saveScoreLedger: 'Kaydi Diiwaanka Natiijooyinka',
    massResultsSyncTitle: 'Isku-dhafka Guud ee Natiijooyinka',
    scoreMatrixProtocol: 'Hab-raaca Matrix-ka Dhibcaha',
    scoreFormatHelp: 'Qaabka: AqoonsigaArdayga, Dhibcaha (tusaale: UNI-2023-1234, 85)',
    dropScoresFile: 'Ku rid faylka dhibcaha halkan ama ka dooro kumbuyuutarka',
    selectScoresFile: 'Dooro Faylka CSV',
    clearScoreMatrix: 'Nadiifi Shaxda',
    auditScoreBoard: 'Hubi Shaxda Dhibcaha',
    candidateId: 'Aqoonsiga Ardayga',
    candidateName: 'Magaca Ardayga',
    score: 'Dhibcaha',
    auditStatus: 'Xaaladda Hubinta',
    backToEditor: 'Ku Laabo Qoraalka',
    commitVerifiedScores: 'Kaydi Dhibcaha La Xaqiijiyey',
    assessmentTitle: 'Cinwaanka Imtixaanka',
    scheduledDate: 'Taariikhda La Qabanayo',
    totalMarks: 'Wadarta Dhibcaha',
    assessmentDuration: 'Muddada Imtixaanka',
    minutesUnit: 'Daqiiqo',
    hoursUnit: 'Saacadood',
    classCohort: 'Fasalka',
    selectClassCohortPrompt: 'Dooro Fasalka...',
    courseModule: 'Maaddada Manhajka',
    selectCourseModulePrompt: 'Dooro Maaddada...',
    shift: 'Wareegga / Waqtiga',
    abortAssessment: 'Ka Noqo',
    studentTranscriptTitle: 'Warqadda Natiijooyinka Rasmiga ah (Transcript)',
    selectStudentTranscriptPrompt: 'Dooro Arday si aad u aragto taariikhdiisa waxbarasho...',
    chooseCandidate: 'Dooro Ardayga...',
    cumulativeAvg: 'Celceliska Guud',
    creditsEarned: 'Dhibcaha La Helay',
    successRate: 'Heerka Guusha',
    officialTranscriptPdf: 'Dhoofi Transcript PDF',
    assessmentCode: 'Koodhka',
    gradePoint: 'GP',
    officialTranscriptHeader: 'WARQADDA NATIIJOOYINKA RASMIGA AH EE ARDAYGA',
    studentName: 'Magaca Ardayga',
    studentIdLabel: 'Aqoonsiga Ardayga',
    enrollmentYearLabel: 'Sanadkii La Qoray',
    dateGenerated: 'Taariikhda La Soo Saaray',
    institutionalAssessmentSync: 'Isku-dhafka Guud ee Imtixaannada Machadka',
    examMatrixProtocol: 'Hab-raaca Jadwalka Imtixaannada',
    examImportFormat: 'Qaabka: Maaddada, Taariikhda, Daqiiqadaha, DhibcahaGuud, Kulliyadda, Barnaamijka, Sanadka, Simistarka',
    dropExamFile: 'Ku rid faylka jadwalka halkan ama dooro',
    commitVerifiedAssessments: 'Kaydi Imtixaannada La Xaqiijiyey',
    noMatchingAssessments: 'Ma jiraan imtixaanno ku habboon baadhitaankaaga.',
    allDisciplinesNotice: 'Hubi xogta la xaqiijiyey ka hor inta aan diiwaanka lagu darin.',
    // Attendance Page Translations
    institutionalAttendance: 'Xaadirinta Rasmiga ah',
    attendanceSubtitle: 'La socodka xaadirinta maalinlaha ah iyo ka qaybgalka waxbarashada',
    logPresence: 'Diiwaangeli Xaadirinta',
    bulkSyncAttendance: 'Isku-dhafka Guud',
    dailyCsv: 'CSV Maalinle ah',
    presentToday: 'Jooga Maanta',
    absentCount: 'Tirada Maqan',
    lateArrivals: 'Soo Daahay',
    excusedCount: 'Cudurdaar leh',
    searchAttendancePlaceholder: 'Raadi magac, aqoonsi...',
    allCohorts: 'Dhammaan Fasalada',
    allFacultiesAttendance: 'Dhammaan Kulliyadaha',
    allYearsAttendance: 'Dhammaan Sanadaha',
    yearN: 'Sanadka {n}',
    studentIdentityHeader: 'Aqoonsiga Ardayga',
    academicPlacementHeader: 'Kulliyadda & Heerka',
    statusCheckHeader: 'Xaaladda Xaadirinta',
    statusPresent: 'Jooga',
    statusAbsent: 'Maqan',
    statusLate: 'Soo Daahay',
    statusExcused: 'Cudurdaar leh',
    noAttendanceRecordsFound: 'Lama helin wax diiwaan xaadirin ah taariikhdan',
    logStudentPresenceTitle: 'Diiwaangeli Xaadirinta Ardayga',
    filterByClassOptional: 'Ku kala saar Fasalka (ikhtiyaari)',
    allStudentsOption: 'Dhammaan Ardayda',
    selectStudentLabel: 'Dooro Ardayga',
    selectStudentPromptAttendance: 'Dooro Ardayga...',
    dateLabel: 'Taariikhda',
    statusLabel: 'Xaaladda',
    saveRecord: 'Kaydi Diiwaanka',
    purgeAttendanceTitle: 'Hab-raaca Amniga: Oggolaanshaha Tirtirka Xaadirinta',
    authorizationSequenceRequired: 'Waxaa loo baahan yahay fasax amni',
    purgeAttendanceDesc: 'Waxaad bilaabaysaa tirtirka diiwaanka',
    purgeAttendanceImmutable: 'Tallaabadan lama noqon karo marka la oggolaado.',
    purgeJustificationLabel: 'Sababta Tirtirka',
    purgeReasonPlaceholderText: 'Geli sababta loo tirtirayo...',
    abortPurgeButton: 'Ka Noqo Tirtirka',
    authorizePurgeButton: 'Oggolow Tirtirka',
    massAttendanceSyncTitle: 'Isku-dhafka Guud ee Xaadirinta',
    importMatrixStepTitle: 'Soo Dejinta Shaxda',
    registryAuditStepTitle: 'Hubinta Diiwaanka',
    matrixProtocolTitle: 'Hab-raaca Shaxda',
    attendanceMatrixFormatDesc: 'Qaabka: Taariikhda (YYYY-MM-DD), Aqoonsiga, Xaaladda (Present/Absent/Late/Excused)',
    downloadTemplateBtn: 'Soo Dejiso Tusaale',
    dropRegistryFilePromptAttendance: 'Ku rid faylka halkan ama dooro kumbuyuutarka',
    selectCsvFileBtn: 'Dooro Faylka CSV',
    clearMatrixBtn: 'Nadiifi Shaxda',
    auditRegistryBoardBtn: 'Hubi Shaxda Xaadirinta',
    auditColHeader: 'Hubin',
    attendanceRecordColHeader: 'Diiwaanka Xaadirinta',
    verdictColHeader: 'Go\'aanka',
    verifiedBadge: 'La Xaqiijiyey',
    backToBoardBtn: 'Ku Laabo Shaxda',
    commitVerifiedRecordsBtn: 'Kaydi Diiwaannada La Xaqiijiyey',
    institutionalPresenceAuditPdfTitle: 'WARBIXINTA RASMIGA AH EE XAADIRINTA',
    presenceRateMetric: 'Boqolkiiba Joogitaanka',
    // Finance Page Translations
    financeManagement: 'Maamulka Maaliyadda',
    financeSubtitle: 'La socodka qaansheegyada bukaanada, khidmadaha dhakhaatiirta, bixinta turjubaannada iyo dakhliga',
    addNewRecord: 'Ku dar Diiwaan Cusub',
    tabOverview: 'Guudmar',
    tabPaymentList: 'Liiska Lacag-bixinta',
    tabSearchPerson: 'Ku Raadi Qofka',
    tabDownloadReports: 'Degso Warbixinada',
    tabFinishMonth: 'Xiritaanka Bisha',
    tabSettings: 'Habaynta',
    moneyIn: 'Lacagta Soo Gashay (Dakhli)',
    moneyOut: 'Lacagta Baxday (Kharash)',
    moneyRemaining: 'Lacagta Harta (Haraaga)',
    financialTrend: 'Isqormada Maaliyadda',
    incomeByCategory: 'Dakhliga Nooc ahaan',
    transactionRegistry: 'Diiwaanka Dhaqdhaqaaqa Maaliyadeed',
    completeFinancialHistory: 'Taariikhda Maaliyadeed ee Buuxda',
    searchTransactionsPlaceholder: 'Raadi dhaqdhaqaaqyada...',
    filterAll: 'Dhammaan',
    filterIncome: 'Dakhli',
    filterExpense: 'Kharash',
    filterPayroll: 'Mushaaraadka',
    tableIdDate: 'Aqoonsiga / Taariikhda',
    tableClientType: 'Macaamiilka / Nooca',
    tableDescription: 'Faahfaahinta',
    tableAmount: 'Qaddarka',
    tableAction: 'Tallaabada',
    noTransactionsFound: 'Lama helin wax dhaqdhaqaaq ah',
    deleteTransactionConfirm: 'Ma hubtaa inaad tirtirto dhaqdhaqaaqan?',
    searchPersonPlaceholder: 'Raadi Arday ama Shaqaale magaca, aqoonsiga ama iimaylka...',
    noMatchingRecordsRegistry: 'Lama helin diiwaan ku habboon.',
    systemRegistryCount: 'Diiwaanka Nidaamka: {n} Aqoonsi',
    profileBadge: 'Xogta {type}',
    printStatement: 'Daabac Warbixinta Koontada',
    newTransaction: 'Dhaqdhaqaaq Cusub',
    totalInvoiced: 'Wadarta Biilka',
    totalPaid: 'Wadarta Lacagta La Bixiyey',
    outstandingBalance: 'Haraaga Lagu Leeyahay',
    financialLedger: 'Buugga Dhaqdhaqaaqa Maaliyadda',
    recordsCountBadge: '{n} Diiwaan',
    tableDate: 'Taariikhda',
    tableCategory: 'Qaybta',
    noHistoryFound: 'Lama helin taariikh maaliyadeed.',
    financialIntelligenceCenter: 'Xarunta Xogta Maaliyadda',
    financialIntelligenceSubtitle: 'Soo saar warbixinada hubinta rasmiga ah iyo koobanaha waxqabadka',
    exportBoardPdf: 'Dhoofi Warbixin PDF',
    exportDataCsv: 'Dhoofi Xogta CSV',
    reportScope: 'Xadiga Warbixinta',
    dataSector: 'Qaybta Xogta',
    endDateLabel: 'Taariikhda Dhammaadka',
    totalRevenue: 'Wadarta Dakhliga',
    totalExpenditure: 'Wadarta Kharashaadka',
    netPosition: 'Mawqifka Saafiga ah',
    surplusRecommendation: 'Dhaqaalaha wuxuu muujinayaa dheeraad. Waxaa lagu talinayaa in loo qoondeeyo horumarinta.',
    deficitRecommendation: 'Waxaa la arkay hoos u dhac muddadan. Dib u eeg kharashaadka si degdeg ah.',
    trendAnalysis: 'Falanqaynta Isbeddelka',
    dataPointsBadge: '{n} Qodob',
    reportLedgerPreview: 'Horudhaca Diiwaanka Warbixinta',
    recordsFoundBadge: '{n} Diiwaan ayaa la helay',
    tableEntityPayer: 'Qofka / Bixiyaha',
    noTransactionsPeriod: 'Lama helin wax dhaqdhaqaaq ah muddadan.',
    periodClosureProtocol: 'Hab-raaca Xiritaanka Xilliga',
    periodClosureSubtitle: 'Xir meertada maaliyadeed oo samee kaydka hubinta',
    systemCycleActive: 'Meertada Nidaamka: Firfircoon',
    closeAndArchivePeriod: 'Xir oo Kaydi Xilliga',
    periodDesignation: 'Magaca Xilliga',
    cycleStart: 'Bilowga Meertada',
    cycleEnd: 'Dhammaadka Meertada',
    preliminaryAuditPreview: 'Horudhaca Hubinta Hore',
    inflowMetric: 'Dakhli Soo Galay',
    outflowMetric: 'Kharash Baxay',
    netMetric: 'Safi',
    transactionsPendingArchive: '{n} Dhaqdhaqaaq oo sugaya kaydin',
    sealAndArchivePeriod: 'Xaqiiji oo Kaydi Xilliga',
    immutableSnapshotNote: 'Tallaabadani waxay samaynaysaa kayd aan la beddeli karin.',
    archivalVault: 'Qasnadda Kaydka',
    closedByLabel: 'Waxaa xiray {name}',
    vaultEmpty: 'Qasnadu way maran tahay',
    financeConfigurations: 'Habaynta Maaliyadda',
    financeConfigurationsSubtitle: 'Maamul xeerarka maaliyadda, cashuuraha, iyo qaababka rasiidhka',
    globalBillingInfo: 'Xogta Biilasha Guud',
    schoolBusinessName: 'Magaca Jaamacadda / Dugsiga',
    currencySymbolLabel: 'Astaanta Lacagta',
    currencyCodeLabel: 'Koodhka Lacagta',
    contactPhoneReceipts: 'Telefoonka Xiriirka',
    taxNameLabel: 'Magaca Cashuurta',
    taxRateLabel: 'Heerka Cashuurta (%)',
    receiptFooterText: 'Qoraalka Hoose ee Rasiidhka',
    discardChanges: 'Ka Noqo Isbedelada',
    saveConfigurations: 'Kaydi Habaynta',
    addNewFinancialRecord: 'Ku dar Diiwaan Maaliyadeed oo Caafimaad',
    recordTransactionTitle: 'Diiwaangeli Lacag-bixin Caafimaad',
    transactionTypeLabel: 'Nooca Dhaqdhaqaaqa',
    clientOrEntityLabel: 'Bukaanka / Dhakhtarka / Turjubaanka',
    selectStudentOrStaffPrompt: 'Dooro Bukaan, Dhakhtar ama Turjubaan...',
    externalEntityPlaceholder: 'Magaca Hay\'adda ama Bukaanka',
    paymentMethodLabel: 'Habka Lacag-bixinta',
    methodCash: 'Kaash',
    methodBankTransfer: 'Xawilaad Bangi',
    methodMobileMoney: 'Zaad / e-Dahab / M-Pesa',
    methodCheque: 'Jeeg',
    totalBillAmountLabel: 'Wadarta Biilka Caafimaadka',
    amountPaidNowLabel: 'Lacagta Hadda La Bixiyey',
    remainingBalanceLabel: 'Haraaga Dhiman',
    paymentReferenceLabel: 'Tixraaca / Lambarka Rasiidhka',
    cancelBtn: 'Jooji',
    recordAndGenerateReceiptBtn: 'Diiwaangeli oo Daabac Rasiidhka',
    recordTransactionBtn: 'Diiwaangeli Lacagta',
    confirmClosePeriodTitle: 'Xaqiiji Xiritaanka Xilliga',
    confirmClosePeriodDesc: 'Ma hubtaa inaad xirto oo kaydiso xilligan maaliyadeed? Tallaabadan dib looma noqon karo.',
    confirmCloseBtn: 'Xaqiiji oo Xir Xilliga',
    timeframeWeekly: 'Toddobaadkan',
    timeframeMonthly: 'Bishan',
    timeframeQuarterly: '3-dii Bilood ee u Dambeeyey',
    timeframeAnnual: 'Sannadka oo Dhan',
    timeframeCustom: 'Taariikho Gaar ah',
    sectorFull: 'Dhammaan Diiwaannada',
    sectorIncome: 'Dakhliga Kaliya',
    sectorExpense: 'Kharashaadka Kaliya',
    sectorPayroll: 'Mushaaraadka Kaliya',
    // HR Page Translations
    hrManagement: 'Maamulka Shaqaalaha Caafimaadka',
    hrSubtitle: 'Maamul dhakhaatiirta, turjubaannada, hawl-wadeennada, iyo mushaaraadka',
    tabHRDashboard: 'Warbixinta Guud',
    tabEmployees: 'Shaqaalaha & Dhakhaatiirta',
    tabAttendance: 'Joogitaanka Shaqaalaha',
    tabLeaveManagement: 'Fasaxyada',
    tabRecruitment: 'Shaqooyinka Bannaan',
    tabPayroll: 'Mushaaraadka',
    totalStaff: 'Wadarta Shaqaalaha',
    onLeave: 'Fasax Ku Maqan',
    openPositions: 'Boosaska Bannaan',
    staffByDepartment: 'Shaqaalaha Waaxda Caafimaadka',
    leaveRequestsBreakdown: 'Fasaxyada la Codsaday',
    bulkImport: 'Soo Dejinta Guud',
    exportLabel: 'Dhoofi',
    exportCsv: 'Dhoofi CSV',
    exportPdf: 'Dhoofi PDF',
    selectEmployeePrompt: 'Dooro Shaqaale / Dhakhtar...',
    allEmployeesCount: 'Dhammaan ({n} Shaqaale)',
    registeredEmployees: 'Shaqaalaha Caafimaadka ee Diiwaan-gashan',
    searchDropdownPlaceholder: 'Ka raadi liiska...',
    allEmployees: 'Dhammaan Shaqaalaha',
    showAllStaffRecords: 'Tus dhammaan xogta shaqaalaha caafimaadka',
    searchEmployeesPlaceholder: 'Raadi dhakhtar ama shaqaale...',
    filterBtn: 'Kala Saar',
    addStaffBtn: 'Ku Dar Shaqaale',
    filterOptions: 'Xulashooyinka Kala Saarista',
    resetFilters: 'Dib u Deji',
    departmentLabel: 'Waaxda Caafimaadka',
    allDepartments: 'Dhammaan Waaxyaha Caafimaadka',
    statusActive: 'Shaqeynaya',
    statusOnLeave: 'Fasax Ku Maqan',
    statusTerminated: 'Shaqada Ka Tagay',
    selectedEmployeeBadge: 'Shaqaalaha La Doortay',
    showAllBtn: 'Tus Dhammaan',
    photoVerifiedBadge: 'Sawirka Waa La Xaqiijiyay',
    joinedLabel: 'Ku Biiray',
    viewProfileBtn: 'Arag Xogta',
    editProfileAndPhotoTooltip: 'Wax Ka Beddel Xogta & Sawirka',
    leaveRequestsHeader: 'Codsiyada Fasaxa',
    newRequestBtn: 'Codsi Cusub',
    colEmployee: 'Shaqaalaha',
    colType: 'Nooca',
    colDuration: 'Muddada',
    colStatus: 'Xaaladda',
    colActions: 'Hawlaha',
    appliedOnLabel: 'La Codsaday: {date}',
    statusApproved: 'La Aqbalay',
    statusRejected: 'La Diiday',
    statusPending: 'La Sugayo',
    activeVacanciesHeader: 'Shaqooyinka Caafimaad ee Bannaan',
    postVacancyBtn: 'Geli Shaqo Bannaan',
    statusOpen: 'Furan',
    statusClosed: 'Xiran',
    statusDraft: 'Qabyo',
    applicantsCountLabel: 'Codsadayaasha: {n}',
    payrollCenterHeader: 'Xarunta Mushaaraadka & Gunnooyinka',
    payrollReadyNotice: 'Diyaar u ah bixinta mushaarka {n} hawl-wadeen caafimaad.',
    totalPayout: 'Wadarta Lacagta',
    nextPayDate: 'Taariikhda Bixinta Xigta',
    initiatePayrollRun: 'Bilow Bixinta Mushaarka',
    payrollHistoryHeader: 'Taariikhda Mushaaraadka',
    colDate: 'Taariikhda',
    colBeneficiary: 'Qofka Qaatay',
    colDescription: 'Faahfaahinta',
    colAmount: 'Lacagta',
    noPayrollRecordsFound: 'Lama helin diiwaan mushaar.',
    matrixProtocolHeader: 'Hab-raaca Matrix-ka',
    matrixProtocolDesc: 'Geli xogta CSV ama soo geli fayl. Qaabku wuxuu ku xiran yahay tab-ka furan.',
    dropRegistryPrompt: 'Ku rid faylka halkan ama ka dooro kumbuyuutarka',
    selectFileBtn: 'Dooro Fayl',
    pasteCsvPlaceholder: 'Halkan ku dheji xogta CSV...',
    verifyDataBtn: 'Hubi Xogta',
    dataVerificationFeed: 'Xaqiijinta Xogta',
    validatingRecordsCount: 'Waxaa la hubinayaa {n} diiwaan',
    recordsVerifiedBadge: '{n} Waa Sax',
    recordsBlockedBadge: '{n} Waa Cilad',
    colRowDataPreview: 'Muujinta Xogta',
    backToMatrixBtn: 'Ku Noqo Shaxda',
    commitVerifiedStaffBtn: 'Keydi Xogta La Xaqiijiyay ({n})',
    updateEmployeeProfileTitle: 'Wax Ka Beddel Xogta Shaqaalaha',
    registerNewStaffTitle: 'Diiwaangeli Shaqaale Caafimaad oo Cusub',
    staffAvatarLabel: 'Sawirka Profile-ka Shaqaalaha',
    staffAvatarDesc: 'Soo geli sawir tayo leh (PNG, JPG, WebP) oo loogu talagalay profile-ka hawl-wadeenka caafimaadka.',
    choosePhotoBtn: 'Dooro Sawir',
    deletePhotoBtn: 'Tirtir Sawirka',
    noPhotoBadge: 'Sawir Ma Leh',
    firstNameLabel: 'Magaca Koowaad',
    lastNameLabel: 'Magaca Qoyska',
    institutionalEmailLabel: 'Email-ka Xarunta Caafimaadka',
    rolePositionLabel: 'Takhasuska / Xilka',
    monthlySalaryLabel: 'Mushaarka Bishii ($)',
    contactPhoneLabel: 'Telefoonka Xiriirka',
    employeeProfileDossierTitle: 'Faylka Xogta Hawl-wadeenka Caafimaadka',
    emailAddressLabel: 'Cinwaanka Email-ka',
    phoneLabel: 'Telefoonka',
    closeBtn: 'Xir',
    editProfilePhotoBtn: 'Wax Ka Beddel Xogta & Sawirka',
    updateLeaveRequestTitle: 'Wax Ka Beddel Codsiga Fasaxa',
    newLeaveRequestTitle: 'Codsi Fasax oo Cusub',
    leaveTypeLabel: 'Nooca Fasaxa',
    reasonLabel: 'Sababta',
    submitRequestBtn: 'Gudbi Codsiga',
    jobPostingTitle: 'Xayeysiiska Shaqada',
    jobTitleLabel: 'Magaca Shaqada',
    employmentTypeLabel: 'Nooca Shaqada',
    closingDateLabel: 'Taariikhda Xiritaanka',
    jobDescriptionLabel: 'Faahfaahinta Shaqada',
    postVacancySubmitBtn: 'Geli Shaqada',
    confirmPayrollRunTitle: 'Xaqiiji Bixinta Mushaarka',
    confirmPayrollPrompt: 'Ma bixisaa mushaarka bisha {month}?',
    confirmPayrollDesc: 'Tani waxay abuuri doontaa {count} xawaaladood oo wadartoodu tahay ${amount} diiwaanka Maaliyadda.',
    confirmAndPayBtn: 'Xaqiiji oo Bixi',
    accessControlCenter: 'Amniga & Xeerarka Ogolaanshaha',
    accessControlSubtitle: 'Maamulka doorarka iyo diiwaanka amniga nidaamka',
    defineRolePreset: 'Qeex Doorka & Awoodaha',
    registerPersonnel: 'Diiwaangeli Shaqaale Cusub',
    systemUsersTab: 'Isticmaalayaasha Nidaamka',
    powersRolesTab: 'Doorka & Awoodaha',
    historyActionsTab: 'Diiwaanka Hawlgallada',
    securityAuditTab: 'Baaritaanka Amniga',
    searchUsersPlaceholder: 'Ku raadi magac, aqoonsi ama email...',
    registryCountBadge: 'Tirada Diiwaangashan: {n}',
    colIdentityRef: 'Magaca & Aqoonsiga',
    colSystemId: 'Aqoonsiga Nidaamka',
    colRolePreset: 'Doorka Gaarka ah',
    colAccountStatus: 'Xaaladda Koontada',
    colAdministrative: 'Maamulka',
    statusActiveBadge: 'Shaqeynaya',
    statusLockedBadge: 'Xiran',
    statusDisabledBadge: 'Hawl-gab',
    viewProfileTooltip: 'Eeg Xogta',
    unlockAccountTooltip: 'Fur Koontada',
    lockAccountTooltip: 'Xir Koontada',
    editUserTooltip: 'Wax Ka Beddel Isticmaalaha',
    deleteUserTooltip: 'Tirtir Isticmaalaha',
    modulesCountBadge: '{n} Qaybood',
    actionsCountBadge: '{n} Hawlgal',
    configurePowersBtn: 'Habee Awoodaha',
    cloneRoleTooltip: 'Koobiyeey Doorka',
    deleteRoleTooltip: 'Tirtir Doorka',
    searchLogsPlaceholder: 'Ku raadi diiwaanka magac, hawlgal ama faahfaahin...',
    allActionsFilter: 'Dhammaan Hawlgallada',
    createsFilter: 'Abuuris',
    updatesFilter: 'Cusbooneysiin',
    deletesFilter: 'Tirtiris',
    loginsFilter: 'Gelitaanno',
    colTimestamp: 'Waqtiga & Taariikhda',
    colActor: 'Fulgaliyaha',
    colActionType: 'Nooca Hawlgalka',
    colTargetNode: 'Barta La Beegsaday',
    colDetails: 'Faahfaahinta',
    noLogsFoundMsg: 'Lama helin wax diiwaan ah',
    systemRootNode: 'Xididka Nidaamka',
    securityConsoleTitle: 'Xarunta Amniga',
    securityConsoleDesc: 'La socodka halista iyo diiwaanka amniga ee waqtiga dhabta ah.',
    systemSecureBadge: 'Nidaamku Waa Nabdoon',
    monitoringActiveBadge: 'La Socodka Waa Shaqeynayaa',
    highPriorityEventsHeader: 'Dhacdooyinka Mudnaanta Sare',
    noCriticalEventsMsg: 'Lama diiwaangelin wax dhacdooyin ammaan oo daran.',
    fullAccessLedgerHeader: 'Diiwaanka Buuxa ee Gelitaanka',
    colTime: 'Waqtiga',
    colUserIdentity: 'Aqoonsiga Isticmaalaha',
    colEvent: 'Dhacdada',
    colDeviceFingerprint: 'Astaanta Qalabka & Shabakadda',
    searchAuditLogsPlaceholder: 'Ka raadi diiwaanka adeegsadaha, ficilka, qaybta, IP...',
    auditStatusFilter: 'Xaaladda',
    auditActionFilter: 'Nooca Ficilka',
    auditEntityFilter: 'Qaybta',
    colUserAction: 'Ficilka Adeegsadaha & Faahfaahinta',
    colNode: 'Qaybta Nidaamka',
    colIpDevice: 'IP, MAC & Qalabka',
    colMacAddress: 'Cinwaanka MAC',
    deviceMacLabelText: 'Cinwaanka MAC ee Qalabka',
    statusSuccess: 'Guuleystay',
    statusWarning: 'Digniin',
    statusFailed: 'Fashilmay',
    statusFlagged: 'La Calameeyay',
    allStatuses: 'Dhammaan Xaaladaha',
    allModules: 'Dhammaan Qaybaha',
    auditMetricsTotal: 'Wadarta Diiwaannada',
    auditMetricsSuccess: 'Hawlgallada Guuleystay',
    auditMetricsWarnings: 'Digniino & Qufullo',
    auditMetricsFlagged: 'Dhacdooyinka Amniga',
    exportAuditCsvBtn: 'Dhoofi CSV',
    clearAuditFilters: 'Dib u celi shaandhada',
    auditShowingCount: 'Muujinaya {shown} ka mid ah {total} diiwaan',
    auditLiveMonitoring: 'Diiwaanka Hawlgallada Guud ee Nidaamka',
    auditLiveMonitoringSubtitle: 'Diiwaanka waqtiga dhabta ah ee dhammaan ficillada adeegsadayaasha iyo isbeddellada nidaamka.',
    modifyUserModalTitle: 'Wax Ka Beddel Xogta Shaqaalaha',
    registerUserModalTitle: 'Diiwaangelinta Isticmaale Cusub',
    fullNameInputLabel: 'Magaca Buuxa',
    fullNamePlaceholder: 'tusaale, Axmed Cali',
    systemUsernameInputLabel: 'Magaca Isticmaalaha Nidaamka',
    systemUsernamePlaceholder: 'a.ali',
    institutionalEmailInputLabel: 'Email-ka Xarunta Caafimaadka',
    institutionalEmailPlaceholder: 'doctor@medibridge.health',
    secretPassphraseInputLabel: 'Furaha Sirta ah',
    roleAssignmentInputLabel: 'U Xilsaaridda Doorka',
    assignedFacultyJurisdictionHeader: 'Waaxda Caafimaadka Loo Xilsaaray',
    selectFacultyOptionPrompt: 'Dooro Waaxda Caafimaadka...',
    facultyRestrictionNotice: 'Isticmaalahani wuxuu ku koobnaan doonaa maamulka waaxda caafimaadka la doortay.',
    accountRegistryStatusInputLabel: 'Xaaladda Diiwaanka Koontada',
    statusActiveOperationalOption: 'Shaqeynaya (Fasax Buuxa)',
    statusLockedSuspendedOption: 'Xiran (Hakad La Geliyay)',
    statusDisabledExpungedOption: 'Hawl-gab (La Joojiyay)',
    abortBtnLabel: 'Ka Noqo',
    commitRegistryBtnLabel: 'Xaqiiji Diiwaangelinta',
    userProfileDetailsModalTitle: 'Faahfaahinta Xogta Isticmaalaha',
    emailAddressLabelText: 'Ciwaanka Email-ka',
    assignedRoleLabelText: 'Doorka Loo Xilsaaray',
    assignedFacultyLabelText: 'Waaxda Loo Xilsaaray',
    unknownFacultyText: 'Waaxda Caafimaadka Guud',
    recentActivityHeader: 'Hawlgalladii Ugu Dambeeyay',
    noRecentActivityMsg: 'Wax hawlgal ah lama helin isticmaalahan.',
    unlockAccountBtnLabel: 'Fur Koontada',
    lockAccountBtnLabel: 'Xir Koontada',
    editUserBtnLabel: 'Wax Ka Beddel Isticmaalaha',
    deepAuditLogModalTitle: 'Baaritaanka Qoto-dheer ee Diiwaanka',
    targetEntityLabelText: 'Barta La Beegsaday',
    actorProfileLabelText: 'Xogta Fuliyaha',
    deviceNetworkLabelText: 'Qalabka & Shabakadda',
    cryptographicEventDetailsHeader: 'Faahfaahinta Amniga Dhacdada',
    systemNodeLabelText: 'Barta Nidaamka: {node}',
    refIdLabelText: 'Aqoonsiga Tixraaca: {id}',
    closeInspectionBtnLabel: 'Xir Baaritaanka',
    configureRoleModalTitle: 'Habee Awoodaha Doorka',
    defineNewRoleModalTitle: 'Qeex Door Cusub',
    roleDesignationInputLabel: 'Magaca Doorka',
    roleDesignationPlaceholder: 'tusaale, Kormeere Caafimaad',
    systemCapabilitiesHeader: 'Awoodaha Nidaamka',
    grantAllBtnLabel: 'Oggolow Dhammaan',
    revokeAllBtnLabel: 'Ka Noqo Dhammaan',
    allBtnLabel: 'Dhammaan',
    noneBtnLabel: 'Waxba',
    saveConfigurationBtnLabel: 'Keydi Habeynta',
    personalTab: 'Xogta Shakhsiga',
    institutionTab: 'Xarunta Caafimaadka',
    appearanceTab: 'Muuqaalka & Luuqadda',
    systemTab: 'Nidaamka & Amniga',
    identityManagementTitle: 'Maamulka Aqoonsiga Hawl-wadeenka',
    identityManagementSubtitle: 'Habee macluumaadkaaga rasmiga ah ee Xarunta Caafimaadka Medi-Bridge',
    identityVerifiedBadge: 'Aqoonsi Caafimaad oo La Xaqiijiyay',
    uploadPhotoLabel: 'Soo Geli Sawir',
    savingPhotoLabel: 'Waa la keydinayaa...',
    visualBrandingHeader: 'Muuqaalka Profile-ka',
    savingToDbMsg: 'Waxaa lagu keydinayaa database-ka...',
    avatarUploadDesc: 'Kala bixi ama soo geli sawirkaaga profile-ka. Sawirka aad soo geliso wuxuu si toos ah ugu kaydsamayaa database-ka.',
    changePhotoBtn: 'Baddel Sawirka',
    uploadPhotoBtn: 'Soo Geli Sawir',
    removePhotoBtn: 'Kasaar Sawirka',
    changeBtn: 'Beddel',
    removeBtn: 'Tirtir',
    photoSavedSuccessMsg: 'Sawirka si guul leh ayaa loo kaydiyay database-ka!',
    photoRemovedSuccessMsg: 'Sawirkii waa laga saaray database-ka!',
    fullLegalNameLabel: 'Magaca Buuxa & Darajada',
    displayNamePlaceholder: 'Magaca Dhakhtarka / Sarkaal',
    institutionalRoleLabel: 'Doorka Xarunta Caafimaadka',
    primaryEmailLabel: 'Email-ka Rasmiga ah',
    identityLockedNotice: 'Xogta aqoonsiga waxay ku xiran tahay diiwaanka Shaqaalaha Caafimaadka. La xiriir Maamulka Sare si wax looga beddelo.',
    saveVisualChangesBtn: 'Keydi Beddelka Muuqaalka',
    registrySynchronizedBtn: 'Diiwaanka Waa La Isku Aadiyay',
    systemAestheticsTitle: 'Muuqaalka Nidaamka',
    themeModeLabel: 'Nooca Muuqaalka',
    dayModeLabel: 'Habka Maalinta',
    midnightModeLabel: 'Habka Habeenka',
    systemModeLabel: 'Nidaamka (Auto)',
    accentCalibrationLabel: 'Midabka Nidaamka',
    customColorTooltip: 'Midab Gaar ah',
    activeAccentLabel: 'Midabka Shaqeynaya:',
    localizationSupportTitle: 'Luuqadda & Caawinta',
    systemLanguageLabel: 'Luuqadda Nidaamka',
    helpResourcesLabel: 'Ilo-wareedyada Caawinta',
    documentationCardTitle: 'Hab-raaca Caafimaadka',
    documentationCardDesc: 'Tilmaamaha SOAP, ICD-10 & Triage',
    liveSupportCardTitle: 'Taageerada Caafimaadka',
    liveSupportCardDesc: 'La xiriir Xafiiska Xiriirka',
    ticketCenterCardTitle: 'Xarunta Ciladaha IT',
    ticketCenterCardDesc: 'Soo Warbixi Ciladaha Nidaamka',
    securityAuditCardTitle: 'Baaritaanka Amniga PHI',
    securityAuditCardDesc: 'Eeg Diiwaanka Gelitaanka',
    systemPreferencesTitle: 'Dookhyada Nidaamka Caafimaadka',
    systemPreferencesSubtitle: 'Habaynta sare ee cisbitaalka iyo adeegyada bukaanka',
    enableLandingPageLabel: 'Oggolow Bogga Hore ee Xarunta Caafimaadka',
    updatedToast: 'Waa La Cusbooneysiiyay',
    landingPageToggleDesc: 'Markii la damiyo, isticmaalayaashu waxay si toos ah u tagayaan bogga gelitaanka (Login)',
    continuousBackupsLabel: 'Keydinta Joogtada ah ee Diiwaanka Bukaanka (PHI)',
    continuousBackupsDesc: 'Keydin sir ah saacad kasta',
    pushAlertsLabel: 'Ogeysiisyada Degdegga ah (Emergency & Lab)',
    pushAlertsDesc: 'Ogeysiisyada Kumbuyuutarka & Moobaylka',
    institutionDetailsTitle: 'Faahfaahinta Xarunta Caafimaadka Medi-Bridge',
    institutionDetailsSubtitle: 'Habee macluumaadka rasmiga ah ee cisbitaalka iyo warbixinada caafimaadka, warqadaha daawada (E-Rx), iyo jawaabaha shaybaarka',
    updateLogoLabel: 'Cusbooneysii Astaanta',
    institutionLogoHeader: 'Astaanta Xarunta Caafimaadka',
    institutionLogoDesc: 'Soo geli astaan tayo sare leh oo ka muuqan doonta warbixinnada SOAP, warqadaha daawada (E-Prescriptions), iyo jawaabaha baadhitaanada.',
    institutionNameLabel: 'Magaca Xarunta Caafimaadka (Ingiriisi)',
    institutionNamePlaceholder: 'tusaale, Medi-Bridge Enterprise Hospital',
    contactEmailLabel: 'Email-ka Xarunta Caafimaadka',
    phoneNumberLabel: 'Lambarka Telefoonka & Gurmadka',
    websiteUrlLabel: 'Websaydhka Rasmiga ah',
    physicalAddressLabel: 'Ciwaanka Cisbitaalka / Xarunta',
    physicalAddressPlaceholder: 'Degmada Hodan, Km4, Muqdisho',
    docHeaderImageLabel: 'Sawirka Madaxa Warbixinta Caafimaadka (Header)',
    uploadHeaderPrompt: 'Soo Geli Madaxa',
    headerTextFallbackLabel: 'Ama Qoraalka Madaxa Warbixinta',
    headerTextFallbackPlaceholder: 'Waaxda Adeegyada Caafimaadka & Gudbinta Bukaanka',
    docFooterImageLabel: 'Sawirka Shaabadda Hoose ee Warbixinta (Footer)',
    uploadFooterPrompt: 'Soo Geli Qaybta Hoose',
    footerTextFallbackLabel: 'Ama Qoraalka Hoose ee Warbixinta',
    footerTextFallbackPlaceholder: 'Warbixintan caafimaad waa sir u gaar ah bukaanka (PHI) waxaana xaqiijiyay Guddiga Caafimaadka Medi-Bridge.',
    saveDetailsBtn: 'Keydi Xogta Xarunta Caafimaadka',
    savedBtn: 'Waa La Keydiyay',
    notificationHubTitle: 'Xarunta Ogeysiisyada & Digniinaha Caafimaadka',
    notificationHubSubtitle: 'Digniinaha nidaamka, jawaabaha degdegga ah ee shaybaarka, iyo ogeysiisyada rasmiga ah',
    deletionAuditTitle: 'Nidaamka Baaritaanka Tirtirka',
    deletionAuditSubtitle: 'Ansixinta codsiyada tirtirka iyo kormeerka diiwaanka sirta ah',
    alertsTabLabel: 'Digniinaha',
    auditTabLabel: 'Baaritaanka Tirtirka',
    preferencesTabLabel: 'Dookhyada Ogeysiisyada',
    filterUnread: 'Aan La Akhriyin',
    filterRead: 'La Akhriyay',
    searchAlertsPlaceholder: 'Ku raadi digniinaha erayga muhiimka ah...',
    markAllReadBtn: 'Kala Dhig Dhammaan La Akhriyay',
    clearAllBtn: 'Tirtir Dhammaan',
    newBadge: 'Cusub',
    dismissNotificationTooltip: 'Kasaar Digniinta',
    silentArchivesTitle: 'Kaydka Wuu Deggan Yahay',
    silentArchivesDesc: 'Ma jiraan hadda wax ogeysiis ah oo ku habboon shaandhayntaada.',
    resetViewBtn: 'Dib u Deji Muuqaalka',
    authorizationProtocolTitle: 'Habka Idanka & Ansixinta',
    authorizationProtocolDesc: 'Diiwaannada soo socda waxaa calaamadeeyay shaqaalaha waaxyaha si loo tirtiro. Maamule ahaan, waa inaad dib u eegtaa sababta oo aad ansixisaa tirtirka ugu dambeeya.',
    awaitingSignatureLabel: 'Waxay Sugayaan Saxeex',
    auditRequestsCount: 'Codsiyo',
    auditTag: 'Baaritaan',
    auditEntityTypeStudent: 'Baaritaanka Bukaanka',
    auditEntityTypeInstructor: 'Baaritaanka Dhakhtarka',
    auditEntityTypeFinance: 'Baaritaanka Maaliyadda',
    auditEntityTypeCourse: 'Baaritaanka Adeegga',
    auditEntityTypeOther: 'Baaritaanka Nidaamka',
    requestedByLabel: 'Waxaa Codsaday:',
    timestampLabel: 'Waqtiga & Taariikhda:',
    recordIdLabel: 'Aqoonsiga Diiwaanka:',
    authorizeDeletionBtn: 'Oggolow Tirtirka',
    blockDeletionBtn: 'Diid oo Jooji Tirtirka',
    vaultSecuredTitle: 'Kaydka Waa La Xaqiijiyay',
    vaultSecuredDesc: 'Ma jiraan codsiyo tirtir ah oo u baahan faragelin maamul.',
    accessRestrictedTitle: 'Gelitaanka Waa La Xadiday',
    accessRestrictedDesc: 'Ma lihid oggolaanshaha amniga ee looga baahan yahay gelitaanka Nidaamka Baaritaanka Tirtirka.',
    notificationPreferencesTitle: 'Dookhyada Ogeysiisyada',
    notificationPreferencesSubtitle: 'Habee dariiqooyinka gaarsiinta, jadwalka, iyo xogta qaataha',
    channelPreferencesHeader: 'Waddooyinka Gaarsiinta & Digniinaha',
    channelPreferencesDesc: 'Dooro sida iyo meesha aad rabto inaad ku hesho digniinaha hawlgalka',
    eventTriggersHeader: 'Qeybaha Dhacdooyinka & Ogeysiisyada',
    eventTriggersDesc: 'Daar ama dami ogeysiisyada tooska ah ee waaxyaha kala duwan',
    recipientProfileHeader: 'Xogta Qaataha & Tilmaamaha',
    recipientProfileDesc: 'Hubi macluumaadka xiriirka ee ku xiran astaantaada shaqaalenimo',
    scheduleRetentionHeader: 'Jadwalka & Mudada Kaydinta',
    scheduleRetentionDesc: 'Xadido mudada digniinaha la soo dirayo iyo inta ay ku jirayaan kaydka',
    recipientNameLabel: 'Magaca Buuxa ee Qaataha',
    recipientEmailLabel: 'Email-ka Ogeysiisyada',
    recipientPhoneLabel: 'Taleefanka Digniinaha Degdegga ah (SMS)',
    recipientRoleLabel: 'Heerka Oggolaanshaha Amniga',
    profileSyncedNotice: 'Macluumaadka ogeysiisyada waxay si rasmi ah ugu xiran yihiin diiwaankaaga shaqaalaha.',
    toggleDesktopPushLabel: 'Ogeysiisyada Tooska ah ee Shaashadda (Push)',
    toggleDesktopPushDesc: 'Muuji ogeysiis degdeg ah marka ay dhacdo howlgal muhiim ah',
    toggleEmailDigestLabel: 'Warbixinta Kooban ee Email-ka',
    toggleEmailDigestDesc: 'Hel warbixin kooban oo maalinle ah oo toos ugu socota sanduuqaaga',
    toggleSoundAlertsLabel: 'Codadka Digniinta Degdegga ah',
    toggleSoundAlertsDesc: 'Daar dhawaaq digniin ah marka ay dhacaan arrimo ammaan ama maamul',
    toggleAuditAlertsLabel: 'Digniinaha Baaritaanka Tirtirka',
    toggleAuditAlertsDesc: 'Ogeysiis degdeg ah marka diiwaan loo gudbiyo tirtiris',
    toggleAcademicAlertsLabel: 'Ogeysiisyada Shaybaarka & Ballamaha',
    toggleAcademicAlertsDesc: 'Digniino ku saabsan bukaannada cusub, ballamaha iyo jawaabaha baadhitaanada',
    toggleFinanceAlertsLabel: 'Ogeysiisyada Dhaqdhaqaaqa Maaliyadda',
    toggleFinanceAlertsDesc: 'Ogeysiisyo degdeg ah oo ku saabsan bixinta khidmadaha iyo mushaharka',
    deliveryFrequencyLabel: 'Xilliyada Gaarsiinta',
    freqInstant: 'Toos ah (Isla markiiba)',
    freqHourly: 'Saacad Kasta',
    freqDaily: 'Warbixin Maalinle ah',
    retentionPeriodLabel: 'Mudada Kaydinta Ogeysiisyada',
    retention7Days: '7 Maalmood (Caadi)',
    retention30Days: '30 Maalmood (Dheeraad)',
    retention90Days: '90 Maalmood (Kayd Buuxa)',
    quietHoursLabel: 'Saacadaha Aamusnaanta (Ha I Qasin)',
    quietHoursDesc: 'Aamusii digniinaha aan degdegga ahayn waqtiyada la cayimay',
    quietHoursEnabled: 'Waa Daaran Yahay',
    quietHoursDisabled: 'Waa Dami San Yahay',
    savePreferencesBtn: 'Keydi Dookhyada Ogeysiisyada',
    preferencesSavedSuccess: 'Dookhyada ogeysiisyada si guul leh ayaa loo keydiyay!',
    automatedMonitorTitle: 'Kormeeraha Tooska ah ee Nidaamka',
    integrityEngineTitle: 'Mashiinka Xaqiijinta Xogta Caafimaadka',
    automatedMonitorDesc: 'Medi-Bridge wuxuu hadda wadaa hubin heer sare ah oo ku saabsan dhammaan diiwaannada caafimaadka.',
    integrityEngineDesc: 'Hubinta sirta ah ee diiwaannada waa la dhammaystiray. Dhammaan xogaha bukaanka waa sax waana la isku aadiyay.',
    statusNominalLabel: 'Xaaladda: Waa Caadi',
    allMarkedReadToast: 'Dhammaan ogeysiisyada waxaa laga dhigay kuwo la akhriyay',
    allClearedToast: 'Dhammaan ogeysiisyada waa la tirtiray',
    recipientNamePlaceholder: 'Geli magaca buuxa ee qaataha...',
    recipientEmailPlaceholder: 'Geli cinwaanka iimaylka...',
    recipientPhonePlaceholder: 'Geli lambarka taleefanka degdegga ah...',
    systemAdminRole: 'Maamulaha Guud ee Nidaamka',
    verifiedClearanceBadge: 'Ogolaansho La Hubiyay',
    inspectNotificationTooltip: 'Kormeero Digniinta',
    viewAllAlertsLabel: 'Muujinaya dhammaan digniinaha xarunta caafimaadka iyo dirista amniga'
  },
  ar: {
    dashboard: 'لوحة القيادة الطبية',
    notes: 'الملاحظات والتذكيرات',
    patients: 'المرضى والفرز الطبي',
    appointments: 'المواعيد والاستشارات',
    'doctors-translators': 'المترجمون الطبيون',
    hospitals: 'المستشفيات والمراكز الطبية',
    diagnostics: 'نتائج الفحوصات والمختبر',
    clinical: 'العيادات والرعاية الطبية',
    students: 'المرضى',
    instructors: 'الأطباء المختصون',
    courses: 'الأقسام الطبية',
    academics: 'الأجنحة والمرافق',
    exams: 'الفحوصات المخبرية',
    attendance: 'سجل المواعيد',
    finance: 'المالية والفوترة',
    management: 'إدارة النظام والأمان',
    hr: 'الموارد البشرية الطبية',
    credentials: 'الشهادات والتقارير الطبية',
    credentialsSub: 'إدارة التقارير الطبية المعتمدة والشهادات الصحية الرسمية',
    settings: 'الإعدادات العامة',
    overview: 'نظرة عامة',
    academic: 'الرعاية السريرية',
    operations: 'العمليات والتشخيص',
    system: 'النظام والأمان',
    signOut: 'تسجيل الخروج',
    findModule: 'البحث في الأقسام الطبية...',
    securedSession: 'جلسة طبية محمية (PHI)',
    phiSecuredBadge: 'بيانات المرضى محمية',
    collapseSidebar: 'طي القائمة الجانبية',
    expandSidebar: 'توسيع القائمة الجانبية',
    role_Admin: 'مدير النظام الأعلى',
    role_System_Administrator: 'مسؤول النظام',
    role_Chief_Medical_Officer: 'المدير الطبي التنفيذي',
    role_Triage_Officer: 'مسؤول الفرز والاستقبال',
    role_Specialist_Doctor: 'طبيب استشاري مختص',
    role_Medical_Interpreter: 'مترجم طبي معتمد',
    role_Finance_Officer: 'مسؤول المالية والفوترة',
    role_HR_Manager: 'مدير الموارد البشرية',
    systemAlerts: 'التنبيهات الطبية',
    identitySettings: 'إعدادات الهوية',
    active: 'نشط',
    welcome: 'أهلاً بك',
    accessDenied: 'تم رفض الوصول',
    returnDashboard: 'العودة إلى اللوحة',
    enterprise: 'نظام الرعاية الطبية',
    executiveSummary: 'مركز القيادة الطبية والتنسيق العلاجي',
    institutionalMetrics: 'متابعة فورية لفرز المرضى، الاستشارات الطبية، نتائج المختبر، والأداء المالي',
    activeStudents: 'المرضى المسجلون',
    academicUnits: 'الأطباء الاستشاريون',
    staffPersonnel: 'الكادر التدريسي',
    cycleAssessments: 'التقييمات الدورية',
    vsLastCycle: 'مقارنة بالدورة السابقة',
    cycleRevenue: 'إيرادات الدورة المالية',
    financialVelocity: 'التدفق والتحصيل المالي',
    populationSpread: 'توزيع الطلاب',
    enrollmentByUnit: 'نسب التسجيل حسب الكلية',
    restrictedSummaryNode: 'تم تقييد الوصول إلى ملخص اللوحة',
    revenue: 'الإيرادات',
    studentsCount: 'عدد الطلاب',
    faculty: 'الكلية',
    month1: 'الشهر 1',
    month2: 'الشهر 2',
    month3: 'الشهر 3',
    month4: 'الشهر 4',
    month5: 'الشهر 5',
    activeCourses: 'المواد والمناهج النشطة',
    systemHealth: 'حالة وأمان النظام',
    operational: 'يعمل بكفاءة',
    recentActivity: 'أحدث الأنشطة والعمليات',
    recentActivitySub: 'سجل التحديثات الحية وسجلات الطلاب والأنظمة في الوقت الفعلي',
    viewAllRecords: 'عرض كافة السجلات',
    studentRegistry: 'سجل الطلاب الأكاديمي',
    studentRegistrySub: 'إدارة التسجيل، السجلات الأكاديمية، والمسار السلوكي',
    bulkSync: 'مزامنة جماعية',
    registryExport: 'تصدير السجل',
    institutionalAuditFormats: 'صيغ التدقيق والاعتماد المؤسسي',
    registryCsv: 'سجل بصيغة CSV',
    registryPdf: 'سجل رسمي PDF',
    excelCompatible: 'متوافق مع جداول Excel',
    officialAuditLog: 'سجل معتمد وموثق',
    searchStudents: 'البحث عن طالب بالاسم أو رقم القيد...',
    newAdmission: 'قبول طالب جديد',
    filterFaculty: 'تصفية حسب الكلية',
    filterProgram: 'تصفية حسب التخصص',
    filterClass: 'تصفية حسب الفصل',
    allFaculties: 'جميع الكليات',
    allPrograms: 'جميع التخصصات',
    allClasses: 'جميع الفصول',
    registryId: 'رقم القيد',
    studentIdentity: 'بيانات وهوية الطالب',
    cycle: 'المستوى الأكاديمي',
    gpa: 'المعدل (GPA)',
    semesterFee: 'رسوم الفصل',
    status: 'الحالة',
    adminActions: 'إجراءات الإدارة',
    activeStatus: 'نشط',
    suspendedStatus: 'موقوف',
    dismissedStatus: 'مفصول',
    onAcademicLeaveStatus: 'إجازة أكاديمية',
    completedStatus: 'مكتمل',
    graduatedStatus: 'متخرج',
    newStudentAdmission: 'تسجيل وقبول طالب جديد',
    updateAcademicDossier: 'تحديث الملف الأكاديمي للطالب',
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    emailAddress: 'البريد الإلكتروني',
    enrollmentDate: 'تاريخ التسجيل',
    tuitionFeeLabel: 'الرسوم الدراسية الفصلية ($)',
    assignCohort: 'تسكين الطالب في فصل دراسي',
    updateCohort: 'تعديل الفصل الدراسي للطالب',
    noCohortAssigned: 'غير مسجل في أي فصل',
    classAutoNotice: 'اختيار الفصل سيحدد تلقائياً الكلية والتخصص والسنة والفصل الدراسي للطالب.',
    commitRegistry: 'حفظ وتثبيت القيد',
    abort: 'إلغاء التراجع',
    certifiedStudentDossier: 'الملف الأكاديمي المعتمد للطالب',
    gpaIndex: 'مؤشر المعدل التراكمي',
    activeLevel: 'المستوى الأكاديمي الفعلي',
    financialObligation: 'الالتزامات والرسوم الدراسية',
    admitted: 'سنة الالتحاق',
    assessmentHistory: 'سجل التقييمات والاختبارات الدورية',
    behavioralConductLedger: 'سجل السلوك والانضباط الأكاديمي',
    addAuditEntry: 'إضافة واقعة سلوكية',
    cleanConductLedger: 'سجل انضباط نظيف ومثالي',
    noBehaviorEvents: 'لا توجد أي وقائع أو ملاحظات سلوكية مسجلة لهذا الطالب.',
    exportDossierDetail: 'تصدير تفاصيل الملف الأكاديمي',
    certifiedPdfDossier: 'ملف معتمد بصيغة PDF',
    officialEvaluationSummary: 'ملخص التقييم والاعتماد الرسمي',
    msWordProtocol: 'مستند وورد MS Word (.doc)',
    structuredAcademicRecord: 'سجل أكاديمي منظم وتفصيلي',
    dismissDossier: 'إغلاق الملف',
    logBehaviorEvent: 'تسجيل واقعة سلوكية في سجل الطالب',
    eventDate: 'تاريخ الواقعة',
    logTime: 'توقيت التسجيل',
    behaviorType: 'تصنيف السلوك',
    positive: 'إيجابي / تميز',
    negative: 'سلبي / مخالفة',
    reportingOfficial: 'المسؤول الموثّق للواقعة',
    selectReporter: 'اختر المسؤول الموثق...',
    detailedNarrative: 'التفاصيل وملاحظات الواقعة',
    commitConduct: 'حفظ القيد السلوكي',
    securityPurge: 'بروتوكول الأمان: تفويض حذف السجل الأكاديمي',
    authorizationRequired: 'إجراء يتطلب تفويضاً أمنياً معتمداً',
    purgeWarning: 'أنت على وشك بدء إجراء حذف وإتلاف سجل الطالب',
    immutableAction: 'هذا الإجراء نهائي ولا يمكن التراجع عنه بمجرد تفويضه وتنفيذه.',
    purgeJustification: 'سبب ومبررات الحذف',
    reasonForRemoval: 'اكتب سبب الحذف والتبرير الإداري...',
    abortPurge: 'إلغاء وإيقاف الحذف',
    authorizePurge: 'تفويض الحذف نهائياً',
    massRegistrySync: 'مزامنة السجلات الجماعية للطلاب',
    matrixProtocol: 'بروتوكول مصفوفة استيراد البيانات',
    downloadTemplate: 'تحميل نموذج CSV القياسي',
    dropRegistryFile: 'اسحب ملف السجل هنا أو استعرض الجهاز',
    selectCsvFile: 'اختيار ملف CSV من الجهاز',
    clearMatrix: 'مسح البيانات المدخلة',
    auditRegistryBoard: 'تدقيق ومراجعة البيانات قبل الإدخال',
    backToBoard: 'العودة لبيانات الإدخال',
    commitVerifiedRecords: 'اعتماد وحفظ السجلات المتحقق منها',
    incident: 'واقعة',
    reporter: 'الموثّق',
    noAssessmentFound: 'لا توجد بيانات تقييم أو اختبارات مسجلة.',
    pageOf: 'صفحة',
    personnelRegistry: 'سجل الكادر التدريسي',
    personnelRegistrySub: 'إدارة تعيينات الكادر التدريسي والأكاديمي وملفات أعضاء هيئة التدريس',
    searchStaff: 'البحث في سجل الكادر التدريسي...',
    addStaffMember: 'إضافة عضو هيئة تدريس',
    allDisciplines: 'جميع التخصصات والمقررات',
    activeRegistryCount: 'إجمالي الكادر الفعلي',
    noStaffMatch: 'لا يوجد أعضاء هيئة تدريس يطابقون معايير التصفية الحالية.',
    clearFilters: 'إعادة ضبط خيارات التصفية',
    staffId: 'الرقم الوظيفي',
    facultyAssignment: 'الكلية والقسم التابع له',
    coreDiscipline: 'المادة / التخصص الرئيسي',
    monthlyPayroll: 'الراتب الشهري',
    viewProfessionalDossier: 'عرض الملف الأكاديمي والمهني',
    certifiedAcademicProfile: 'الملف المهني: السجل الأكاديمي المعتمد',
    institutionalFaculty: 'هيئة تدريس معتمدة',
    photoVerified: 'صورة معتمدة',
    departmentalHead: 'رئيس القسم الأكاديمي',
    registryVoid: 'غير مسجل',
    administrativeAssignment: 'التكليف الإداري والأكاديمي',
    primaryFaculty: 'الكلية الرئيسية',
    unitSpecialization: 'التخصص الدقيق',
    operationalInsights: 'مؤشرات الأداء الأكاديمي',
    studentMentorship: 'الإشراف على الطلاب',
    mentees: 'طالباً',
    facultyRank: 'الرتبة الأكاديمية',
    seniorProctor: 'أستاذ محاضر أول',
    professionalMessaging: 'المراسلات الأكاديمية الرسمية',
    personnelExport: 'تصدير ملف الأستاذ',
    officialSpecSheets: 'نماذج السجلات المعتمدة',
    academicPdf: 'ملف أكاديمي PDF',
    certifiedDocument: 'وثيقة رسمية معتمدة',
    rawAuditData: 'بيانات التدقيق المباشرة',
    dismissPersonnelAudit: 'إغلاق الملف الأكاديمي',
    massPersonnelSync: 'المزامنة الجماعية لسجل الكادر التدريسي',
    importMatrix: 'مصفوفة الاستيراد',
    registryAudit: 'تدقيق السجل',
    pasteStaffHelp: 'الصق بيانات الكادر التدريسي أو اختر ملفاً. الأعمدة المطلوبة:',
    manualRegistryMatrix: 'إدخال مصفوفة السجل يدوياً',
    autoMapperActive: 'المطابقة التلقائية نشطة',
    wipeMatrixBoard: 'مسح لوحة المصفوفة',
    verifyMatrixRegistry: 'التحقق وتدقيق مصفوفة البيانات',
    auditVerificationFeed: 'نتائج تدقيق ومطابقة السجلات',
    validatingRecords: 'التحقق من صحة السجلات',
    verified: 'سجلات صحيحة',
    blocked: 'سجلات مرفوضة',
    audit: 'التدقيق',
    personnelIdentity: 'بيانات وهوية الأستاذ',
    verdict: 'الحالة / القرار',
    verifiedPass: 'معتمد وصحيح',
    backToMatrix: 'العودة للمصفوفة',
    refinePersonnelRecord: 'تعديل وتحديث بيانات الأستاذ',
    newStaffAppointment: 'تسجيل وتعيين عضو هيئة تدريس جديد',
    staffProfilePhoto: 'الصورة الشخصية لعضو هيئة التدريس',
    photoUploadHelp: 'ارفع صورة شخصية عالية الدقة (PNG, JPG, WebP) لملف الأستاذ أو الموظف.',
    selectPhoto: 'اختيار صورة',
    removePhoto: 'حذف الصورة',
    institutionalEmail: 'البريد الإلكتروني الجامعي',
    institutionalFacultyField: 'الكلية التابع لها',
    unitDepartment: 'القسم الأكاديمي / التخصص',
    coreInstructionSubject: 'المادة التدريسية الأساسية',
    monthlySalary: 'الراتب الشهري ($)',
    directPhone: 'رقم الهاتف المباشر',
    discard: 'إلغاء التغييرات',
    synchronizeRecord: 'تحديث واعتماد السجل',
    commitRegistryRecord: 'حفظ وتثبيت القيد',
    personnelPurgeTitle: 'بروتوكول الأمان: تفويض حذف سجل عضو هيئة التدريس',
    purgePersonnelWarning: 'أنت على وشك بدء إجراء حذف وإتلاف سجل عضو التدريس',
    purgeReasonPlaceholder: 'اذكر المبرر الإداري لحذف السجل (مثل الاستقالة، النقل، التقاعد)...',
    requestFinalSignature: 'طلب التوقيع والاعتماد النهائي للحذف',
    academicCatalog: 'دليل المقررات الأكاديمية',
    academicCatalogSub: 'نظام إدارة المناهج والمقررات والخطط الدراسية المتكامل',
    searchCatalog: 'البحث عن مادة أو رمز المقرر...',
    defineNewModule: 'إضافة مقرر دراسي جديد',
    catalogExport: 'تصدير دليل المقررات',
    catalogCsv: 'المقررات بصيغة CSV',
    catalogPdf: 'دليل المقررات PDF',
    creditsUnit: 'ساعات معتمدة',
    creditUnits: 'وحدات دراسية معتمدة',
    placementDomain: 'التبعية والبرنامج الأكاديمي',
    generalCourse: 'مقرر عام',
    generalInstitutional: 'مقرر عام لكافة الكليات',
    assignedStaff: 'أعضاء هيئة التدريس المكلفون',
    pendingAssignment: 'قيد التكليف',
    modularLevel: 'المستوى والفصل الدراسي',
    year: 'السنة',
    semester: 'الفصل',
    activeCensus: 'الطلاب المسجلون فعلياً',
    noCoursesMatch: 'لا توجد مقررات دراسية تطابق معايير التصفية الحالية.',
    modifyCatalogModule: 'تعديل وتحديث المقرر الدراسي',
    defineNewCourseEntry: 'إضافة وتوصيف مقرر دراسي جديد',
    registryCode: 'رمز المقرر الدراسي',
    modularTitle: 'اسم وعنوان المقرر',
    generalCourseDesc: 'هذا المقرر مشترك وعام لجميع الكليات والتخصصات الدراسية.',
    creditUnitValue: 'عدد الساعات / الوحدات المعتمدة',
    moduleSyllabus: 'التوصيف ومفردات المنهج',
    moduleSyllabusPlaceholder: 'أهداف ومخرجات التعلم ومفردات هذا المقرر...',
    synchronizeModule: 'تحديث واعتماد المقرر',
    commitToCatalog: 'إضافة المقرر إلى الدليل',
    massCatalogSync: 'المزامنة الجماعية للمناهج والمقررات',
    manualCatalogEntry: 'إدخال مصفوفة المقررات يدوياً',
    verifyRegistryData: 'التحقق وتدقيق بيانات المقررات',
    catalogAuditVerification: 'نتائج تدقيق ومطابقة المقررات',
    validatingCurricularUnits: 'التحقق من صحة المقررات الأكاديمية',
    moduleDesignation: 'المقرر والرمز الأكاديمي',
    commitValidModules: 'اعتماد وحفظ المقررات المعتمدة',
    curriculumPurgeTitle: 'بروتوكول الأمان: تفويض حذف وإلغاء المقرر الدراسي',
    purgeCurriculumWarning: 'أنت على وشك بدء إجراء حذف وإتلاف مقرر دراسي معتمد',
    requestPurgeClearance: 'طلب الإذن والاعتماد النهائي للحذف',
    curriculumUnitDossier: 'الملف الأكاديمي الشامل للمقرر',
    certifiedSyllabusUnit: 'مقرر منهجي معتمد رسمياً',
    syllabusNarrative: 'التوصيف المنهجي ومحتوى المقرر',
    noSyllabusText: 'لم يتم إدخال نص التوصيف التفصيلي لهذا المقرر بعد.',
    resourceRegistry: 'سجل الموارد والطلبة المسجلين',
    academicCensus: 'التسجيل الأكاديمي الفعلي',
    studentsUnit: 'طالباً',
    activeProctors: 'المحاضرون المكلفون بالتدريس',
    assignedStaffUnit: 'مكلفاً',
    enrolledClusters: 'الفصول والشُعب الدراسية المسجلة',
    noClustersAssigned: 'لا توجد فصول أو شُعب مسجلة حالياً.',
    printOfficialDossier: 'طباعة الملف الأكاديمي الرسمي',
    selectFacultyPrompt: 'اختر الكلية التابع لها المقرر...',
    targetProgram: 'التخصص / البرنامج الأكاديمي',
    selectProgramPrompt: 'اختر البرنامج الأكاديمي...',
    generalCoursePrompt: 'مقرر عام ومشترك',
    generalCourseNote: 'هذا المقرر مشترك وعام لجميع الكليات والتخصصات الدراسية.',
    institutionalPlacement: 'التبعية الأكاديمية والكلية',
    statusOperational: 'مفعّل ونشط',
    // Academic Resources Page Translations
    academicResourcesTitle: 'إدارة الشؤون والموارد الأكاديمية',
    academicResourcesSubtitle: 'إدارة الهيكل المؤسسي، المرافق والقاعات، والجداول والورديات',
    facultiesTab: 'الكليات والأقسام',
    classesTab: 'الفصول الدراسية',
    facilitiesTab: 'المرافق والقاعات',
    shiftsTab: 'الورديات وأوقات الدوام',
    searchFaculties: 'بحث في الكليات والأقسام...',
    searchClasses: 'بحث في الفصول الدراسية...',
    searchFacilities: 'بحث في المرافق والقاعات...',
    searchShifts: 'بحث في الورديات والدوام...',
    addFaculty: 'إضافة كلية',
    addClass: 'إضافة فصل دراسي',
    addFacility: 'إضافة قاعة / مرفق',
    addShift: 'إضافة وردية / دوام',
    dean: 'العميد',
    tbd: 'قيد التعيين',
    programs: 'البرامج الأكاديمية',
    activeUnits: 'برامج معتمدة',
    viewFacultyProfile: 'عرض السجل الأكاديمي للكلية',
    institutionalFacultyDomain: 'بيانات وإدارة الكلية الأكاديمية',
    leadAdmin: 'عميد وإدارة الكلية',
    searchPending: 'قيد التعيين',
    totalBudget: 'الميزانية المعتمدة',
    totalStudents: 'إجمالي الطلاب المقيدين',
    staffCount: 'أعضاء هيئة التدريس',
    activeClasses: 'الفصول الدراسية النشطة',
    academicPrograms: 'البرامج والتخصصات الأكاديمية',
    noProgramsDefined: 'لا توجد برامج محددة بعد.',
    noClassesFoundFaculty: 'لا توجد فصول دراسية تابعة لهذه الكلية.',
    noInstructorsFoundFaculty: 'لا يوجد أعضاء هيئة تدريس مسجلون لهذه الكلية.',
    noStudentsFoundFaculty: 'لا يوجد طلاب مسجلون في هذه الكلية.',
    instructionalCohort: 'بيانات الدفعة والفصل الدراسي',
    academicUnit: 'الوحدة والتبعية الأكاديمية',
    leadInstructor: 'الأستاذ المشرف',
    unassigned: 'غير محدد',
    locationAndTime: 'القاعة والتوقيت',
    flexible: 'مرن',
    operationalContext: 'السياق التشغيلي للفصل',
    academicLevel: 'المستوى الدراسي',
    enrolledStudents: 'الطلاب المقيدون فعلياً',
    curriculumBySemester: 'الخطة والمقررات حسب الفصول',
    assignModules: 'تعيين وإسناد مقررات',
    noModulesAssignedYet: 'لم يتم إسناد أي مقررات دراسية بعد',
    presenceRate: 'نسبة الحضور والالتزام',
    totalRecords: 'إجمالي السجلات',
    fullAttendance: 'الحضور الكامل',
    recentActivityLog: 'سجل الحضور والغياب الحديث',
    activeStudentRoster: 'قائمة الطلاب المقيدين بالفصل',
    noAttendanceRecords: 'لا توجد سجلات حضور مسجلة.',
    noCohortStudents: 'لا يوجد طلاب مقيدون في هذا الفصل حالياً.',
    capacityLoad: 'الطاقة الاستيعابية',
    paxUnit: 'مقعد',
    facilityHub: 'تفاصيل القاعة والمرفق',
    classroomType: 'قاعة دراسية',
    labType: 'معمل ومختبر',
    lectureHallType: 'مدرج محاضرات',
    officeType: 'مكتب إداري',
    shiftCycleCommencement: 'بداية الوردية / الدوام',
    shiftCycleConclusion: 'نهاية الوردية / الدوام',
    shiftTimeline: 'الجدول الزمني',
    shiftCycle: 'فترة',
    assignCurriculumModules: 'إسناد وتعيين المقررات الدراسية',
    cohortSpecification: 'تحديد وتخصيص الدفعة',
    cohortSpecificationDesc: 'حدد المقررات الدراسية من الدليل المعتمد لإسنادها لهذا الفصل.',
    noMatchingCoursesInCatalog: 'لم يتم العثور على مقررات مطابقة في الدليل.',
    saveAssignments: 'حفظ وتثبيت المقررات',
    updateResource: 'تعديل وتحديث',
    registerNewResource: 'تسجيل وإضافة',
    registryCodeLabel: 'رمز الكود المعتمد',
    facultyNameLabel: 'اسم الكلية',
    appointedDean: 'العميد المعين',
    estimatedBudget: 'الميزانية التقديرية',
    programsUnderFaculty: 'البرامج والتخصصات التابعة للكلية',
    programNamePlaceholder: 'اسم البرنامج (مثال: بكالوريوس علوم الحاسوب)',
    yearsLabel: 'سنوات',
    semestersPerYearLabel: 'فصول / سنة',
    roomNameLabel: 'اسم القاعة / المعرف',
    buildingLabel: 'المبنى',
    capacityLabel: 'السعة',
    facilityTypeLabel: 'نوع المرفق',
    shiftIdentityLabel: 'مسمى الوردية / الدوام',
    classNameLabel: 'اسم الفصل الدراسي',
    scheduleShiftLabel: 'الوردية / وقت الدوام',
    allocatedRoomLabel: 'القاعة المخصصة',
    startDateLabel: 'تاريخ البدء',
    selectShiftPrompt: 'اختر الوردية / الدوام...',
    selectRoomPrompt: 'اختر القاعة المخصصة...',
    selectInstructorPrompt: 'اختر الأستاذ المشرف...',
    dismissRegistryAudit: 'إغلاق سجل التدقيق',
    institutionalSyncTitle: 'المزامنة المؤسسية الشاملة',
    importMatrixStep: 'مصفوفة الاستيراد',
    registryAuditStep: 'تدقيق ومراجعة السجل',
    dropRegistryFilePrompt: 'اسحب ملف السجل هنا أو تصفح من جهازك',
    selectFileLabel: 'اختيار الملف',
    pasteMatrixPlaceholder: 'الصق بيانات السجل هنا...',
    wipeMatrixButton: 'مسح البيانات',
    verifyAuditRegistry: 'فحص وتدقيق السجل',
    institutionalIdentifier: 'المعرف المؤسسي',
    auditMessage: 'رسالة وتقرير التدقيق',
    backToWorkspace: 'العودة لمساحة العمل',
    securityDataPurgeTitle: 'البروتوكول الأمني: ترخيص حذف البيانات',
    purgeInitiatePrompt: 'أنت بصدد بدء إجراء حذف وإلغاء',
    purgeImmutableWarning: 'هذا الإجراء نهائي ولا يمكن الرجوع عنه بمجرد الترخيص.',
    allYears: 'جميع السنوات',
    allSemesters: 'جميع الفصول',
    classLabelHeader: 'اسم الفصل',
    levelHeader: 'المستوى',
    timelineHeader: 'التوقيت',
    curriculumTab: 'الخطة والمقررات',
    rosterTab: 'قائمة الطلاب',
    importingPercent: 'جاري الاستيراد والتثبيت...',
    // Assessment & Exams Page Translations
    assessmentRegistry: 'سجل الامتحانات والتقييمات الأكاديمية',
    assessmentRegistrySub: 'جدولة التقييمات وتوثيق النتائج ومتابعة الأداء الأكاديمي للطلاب',
    transcriptHistory: 'السجل الأكاديمي (كشف الدرجات)',
    bulkSyncAssessments: 'مزامنة جماعية',
    scheduleAssessment: 'جدولة تقييم جديد',
    modifyAssessment: 'تعديل التقييم',
    searchAssessments: 'البحث في جدول الامتحانات...',
    objective: 'المادة / التقييم',
    academicDomain: 'الكلية والتخصص',
    chronology: 'التاريخ والتوقيت',
    administrative: 'الإجراءات الإدارية',
    viewDossier: 'عرض الملف والنتائج',
    editAssessment: 'تعديل التقييم',
    deleteAssessment: 'حذف التقييم',
    assessmentDossierTitle: 'ملف التقييم وإدارة النتائج والدرجات',
    meanScore: 'متوسط الدرجات',
    peakPerf: 'أعلى درجة',
    passRate: 'نسبة النجاح',
    enrolledCandidates: 'الطلاب المسجلون',
    modifyScoresSub: 'تعديل الدرجات مباشرة أو مزامنة جماعية من ملفات السجلات',
    bulkSyncScores: 'استيراد الدرجات من CSV',
    scoreMatrix: 'درجة الاختبار',
    certified: 'ناجح / معتمد',
    failVerdict: 'راسب',
    cancelAudit: 'إلغاء المراجعة',
    saveScoreLedger: 'حفظ واعتماد سجل الدرجات',
    massResultsSyncTitle: 'المزامنة الجماعية لنتائج الطلاب',
    scoreMatrixProtocol: 'بروتوكول مصفوفة استيراد الدرجات',
    scoreFormatHelp: 'الصيغة المطلوبة: رقم_القيد, الدرجة (مثال: UNI-2023-1234, 85)',
    dropScoresFile: 'اسحب ملف درجات الطلاب هنا أو استعرض جهازك',
    selectScoresFile: 'اختيار ملف CSV للدرجات',
    clearScoreMatrix: 'مسح البيانات المدخلة',
    auditScoreBoard: 'تدقيق ومراجعة درجات الطلاب',
    candidateId: 'رقم القيد الجامعي',
    candidateName: 'اسم الطالب',
    score: 'الدرجة',
    auditStatus: 'حالة التدقيق',
    backToEditor: 'العودة لمحرر الدرجات',
    commitVerifiedScores: 'تثبيت وحفظ الدرجات المعتمدة',
    assessmentTitle: 'عنوان المادة / التقييم',
    scheduledDate: 'تاريخ انعقاد الاختبار',
    totalMarks: 'الدرجة الكلية القصوى',
    assessmentDuration: 'مدة الاختبار',
    minutesUnit: 'دقيقة',
    hoursUnit: 'ساعة',
    classCohort: 'الشعبة / الفصل الدراسي',
    selectClassCohortPrompt: 'اختر الشعبة / الفصل...',
    courseModule: 'المقرر الدراسي (المنهج)',
    selectCourseModulePrompt: 'اختر المقرر الدراسي...',
    shift: 'الفترة / الوردية',
    abortAssessment: 'إلغاء والتراجع',
    studentTranscriptTitle: 'السجل الأكاديمي المعتمد وكشف الدرجات',
    selectStudentTranscriptPrompt: 'اختر طالباً لعرض سجله الأكاديمي الشامل...',
    chooseCandidate: 'اختر الطالب المراد استعراضه...',
    cumulativeAvg: 'المعدل التراكمي المئوي',
    creditsEarned: 'الساعات المكتسبة',
    successRate: 'معدل النجاح',
    officialTranscriptPdf: 'تصدير كشف درجات رسمي PDF',
    assessmentCode: 'الرمز',
    gradePoint: 'نقاط التقدير (GP)',
    officialTranscriptHeader: 'كشف الدرجات والسجل الأكاديمي الرسمي',
    studentName: 'اسم الطالب',
    studentIdLabel: 'رقم القيد',
    enrollmentYearLabel: 'سنة الالتحاق',
    dateGenerated: 'تاريخ الإصدار',
    institutionalAssessmentSync: 'المزامنة الجماعية لجدول الامتحانات',
    examMatrixProtocol: 'بروتوكول مصفوفة استيراد الامتحانات',
    examImportFormat: 'الصيغة: المادة، التاريخ، المدة(دقيقة)، الدرجة، الكلية، التخصص، السنة، الفصل',
    dropExamFile: 'اسحب ملف جدول الامتحانات هنا أو اختر ملفاً',
    commitVerifiedAssessments: 'اعتماد وتثبيت الامتحانات المحققة',
    noMatchingAssessments: 'لا توجد اختبارات تطابق معايير البحث الحالية.',
    allDisciplinesNotice: 'يرجى مراجعة كافة السجلات والتحقق من صحتها قبل الحفظ النهائي.',
    // Attendance Page Translations
    institutionalAttendance: 'سجل الحضور والغياب الأكاديمي',
    attendanceSubtitle: 'متابعة الحضور اليومي وتدقيق الالتزام الأكاديمي للطلاب',
    logPresence: 'تسجيل الحضور',
    bulkSyncAttendance: 'المزامنة الجماعية',
    dailyCsv: 'ملف CSV يومي',
    presentToday: 'الحاضرون اليوم',
    absentCount: 'عدد الغائبين',
    lateArrivals: 'حالات التأخر',
    excusedCount: 'غياب بعذر',
    searchAttendancePlaceholder: 'البحث بالاسم أو رقم القيد...',
    allCohorts: 'جميع الفصول والشعب',
    allFacultiesAttendance: 'جميع الكليات',
    allYearsAttendance: 'جميع السنوات الدراسية',
    yearN: 'السنة {n}',
    studentIdentityHeader: 'بيانات وهوية الطالب',
    academicPlacementHeader: 'الانتساب الأكاديمي',
    statusCheckHeader: 'حالة الحضور',
    statusPresent: 'حاضر',
    statusAbsent: 'غائب',
    statusLate: 'متأخر',
    statusExcused: 'معذور',
    noAttendanceRecordsFound: 'لا توجد سجلات حضور مطابقة لهذا التاريخ',
    logStudentPresenceTitle: 'تسجيل حضور وغياب طالب',
    filterByClassOptional: 'تصفية حسب الفصل الدراسي (اختياري)',
    allStudentsOption: 'جميع الطلاب',
    selectStudentLabel: 'اختيار الطالب',
    selectStudentPromptAttendance: 'اختر الطالب...',
    dateLabel: 'التاريخ',
    statusLabel: 'الحالة',
    saveRecord: 'حفظ السجل',
    purgeAttendanceTitle: 'بروتوكول الأمان: تفويض حذف سجل الحضور',
    authorizationSequenceRequired: 'مطلوب تفويض أمني معتمد',
    purgeAttendanceDesc: 'أنت بصدد بدء عملية حذف لسجل',
    purgeAttendanceImmutable: 'هذا الإجراء نهائي ولا يمكن الرجوع عنه فور اعتماده.',
    purgeJustificationLabel: 'مبررات وأسباب الحذف',
    purgeReasonPlaceholderText: 'اكتب سبب طلب الحذف...',
    abortPurgeButton: 'إلغاء الحذف',
    authorizePurgeButton: 'طلب اعتماد الحذف',
    massAttendanceSyncTitle: 'المزامنة الجماعية لسجلات الحضور',
    importMatrixStepTitle: 'مصفوفة الاستيراد',
    registryAuditStepTitle: 'تدقيق السجلات',
    matrixProtocolTitle: 'بروتوكول الاستيراد',
    attendanceMatrixFormatDesc: 'الصيغة: التاريخ (YYYY-MM-DD)، رقم القيد، الحالة (Present/Absent/Late/Excused)',
    downloadTemplateBtn: 'تحميل النموذج',
    dropRegistryFilePromptAttendance: 'اسحب ملف الحضور هنا أو استعرض جهازك',
    selectCsvFileBtn: 'اختيار ملف CSV',
    clearMatrixBtn: 'مسح البيانات',
    auditRegistryBoardBtn: 'تدقيق مصفوفة الحضور',
    auditColHeader: 'التدقيق',
    attendanceRecordColHeader: 'سجل الحضور',
    verdictColHeader: 'النتيجة',
    verifiedBadge: 'تم التحقق',
    backToBoardBtn: 'العودة للوحة',
    commitVerifiedRecordsBtn: 'اعتماد السجلات المحققة',
    institutionalPresenceAuditPdfTitle: 'سجل تدقيق الحضور الأكاديمي الرسمي',
    presenceRateMetric: 'نسبة الحضور',
    // Finance Page Translations
    financeManagement: 'إدارة الشؤون المالية',
    financeSubtitle: 'متابعة فواتير المرضى ومستحقات الأطباء الاستشاريين ومدفوعات المترجمين والإيرادات',
    addNewRecord: 'إضافة سجل مالي',
    tabOverview: 'نظرة عامة',
    tabPaymentList: 'قائمة المدفوعات',
    tabSearchPerson: 'البحث حسب الشخص',
    tabDownloadReports: 'تحميل التقارير',
    tabFinishMonth: 'إغلاق الشهر',
    tabSettings: 'الإعدادات',
    moneyIn: 'الإيرادات المالية (الدخل)',
    moneyOut: 'المصروفات المالية (الإنفاق)',
    moneyRemaining: 'الرصيد المتبقي (الصافي)',
    financialTrend: 'المسار المالي العام',
    incomeByCategory: 'الإيرادات حسب التصنيف',
    transactionRegistry: 'سجل المعاملات المالية',
    completeFinancialHistory: 'السجل المالي الشامل',
    searchTransactionsPlaceholder: 'البحث في المعاملات المالية...',
    filterAll: 'الكل',
    filterIncome: 'إيرادات',
    filterExpense: 'مصروفات',
    filterPayroll: 'الرواتب',
    tableIdDate: 'المعرف / التاريخ',
    tableClientType: 'الجهة / النوع',
    tableDescription: 'الوصف والبيان',
    tableAmount: 'المبلغ',
    tableAction: 'الإجراء',
    noTransactionsFound: 'لا توجد معاملات مسجلة',
    deleteTransactionConfirm: 'هل أنت متأكد من حذف هذه المعاملة؟',
    searchPersonPlaceholder: 'ابحث عن طالب أو موظف بالاسم، الرقم الجامعي، أو البريد...',
    noMatchingRecordsRegistry: 'لم يتم العثور على سجلات مطابقة في الدليل.',
    systemRegistryCount: 'دليل النظام: {n} هوية مفهرسة',
    profileBadge: 'ملف {type}',
    printStatement: 'طباعة كشف الحساب',
    newTransaction: 'معاملة جديدة',
    totalInvoiced: 'إجمالي الفواتير المطالب بها',
    totalPaid: 'إجمالي المبلغ المدفوع',
    outstandingBalance: 'الرصيد المتبقي المستحق',
    financialLedger: 'دفتر الأستاذ المالي',
    recordsCountBadge: '{n} سجلات',
    tableDate: 'التاريخ',
    tableCategory: 'التصنيف',
    noHistoryFound: 'لا يوجد سجل مالي سابق.',
    financialIntelligenceCenter: 'مركز التقارير والذكاء المالي',
    financialIntelligenceSubtitle: 'إصدار تقارير التدقيق المؤسسي وملخصات الأداء المالي',
    exportBoardPdf: 'تصدير تقرير PDF لمجلس الإدارة',
    exportDataCsv: 'تصدير البيانات CSV',
    reportScope: 'نطاق التقرير الزمني',
    dataSector: 'قطاع البيانات المالي',
    endDateLabel: 'تاريخ الانتهاء',
    totalRevenue: 'إجمالي الإيرادات',
    totalExpenditure: 'إجمالي النفقات',
    netPosition: 'صافي المركز المالي',
    surplusRecommendation: 'المسار المالي يظهر فائضاً نقدياً. يُوصى بتخصيص الاحتياطي لتطوير الأقسام الأكاديمية.',
    deficitRecommendation: 'تم رصد عجز مالي خلال هذه الفترة. يُرجى مراجعة وترشيد النفقات التشغيلية فوراً.',
    trendAnalysis: 'تحليل الاتجاه المالي',
    dataPointsBadge: '{n} نقطة بيانات',
    reportLedgerPreview: 'معاينة سجل التقرير المالي',
    recordsFoundBadge: 'تم العثور على {n} سجل',
    tableEntityPayer: 'الجهة / الدافع',
    noTransactionsPeriod: 'لا توجد معاملات مسجلة لهذه الفترة.',
    periodClosureProtocol: 'بروتوكول إغلاق الفترة المالية',
    periodClosureSubtitle: 'إقفال الدورات المالية وإنشاء الأرشيف المالي المعتمد',
    systemCycleActive: 'دورة النظام المالية: نشطة',
    closeAndArchivePeriod: 'إقفال وأرشفة الفترة',
    periodDesignation: 'تسمية الفترة المالية',
    cycleStart: 'بداية الدورة',
    cycleEnd: 'نهاية الدورة',
    preliminaryAuditPreview: 'معاينة التدقيق المالي الأولي',
    inflowMetric: 'الوارد (الدخل)',
    outflowMetric: 'الصادر (المصروفات)',
    netMetric: 'الصافي',
    transactionsPendingArchive: '{n} معاملة بانتظار الأرشفة',
    sealAndArchivePeriod: 'اعتماد وتثبيت إقفال الفترة',
    immutableSnapshotNote: 'ينتج عن هذا الإجراء لقطة تدقيق تاريخية غير قابلة للتعديل.',
    archivalVault: 'خزينة الأرشيف المالي',
    closedByLabel: 'أُغلق بواسطة {name}',
    vaultEmpty: 'الخزينة فارغة',
    financeConfigurations: 'إعدادات الشؤون المالية',
    financeConfigurationsSubtitle: 'إدارة القواعد المالية للجامعة، الضرائب، ونماذج الإيصالات',
    globalBillingInfo: 'بيانات الفوترة والمالية العامة',
    schoolBusinessName: 'اسم الجامعة / المؤسسة التعليمية',
    currencySymbolLabel: 'رمز العملة',
    currencyCodeLabel: 'كود العملة',
    contactPhoneReceipts: 'هاتف التواصل (للإيصالات)',
    taxNameLabel: 'مسمى الضريبة',
    taxRateLabel: 'نسبة الضريبة (٪)',
    receiptFooterText: 'نص تذييل الإيصال المالي',
    discardChanges: 'إلغاء التغييرات',
    saveConfigurations: 'حفظ الإعدادات المالية',
    addNewFinancialRecord: 'إضافة معاملة مالية جديدة',
    recordTransactionTitle: 'تسجيل معاملة مالية',
    transactionTypeLabel: 'نوع المعاملة',
    clientOrEntityLabel: 'الطرف المعني / الشخص',
    selectStudentOrStaffPrompt: 'اختر طالباً أو موظفاً...',
    externalEntityPlaceholder: 'اسم الجهة (إن كان خارجياً)',
    paymentMethodLabel: 'طريقة الدفع',
    methodCash: 'نقداً',
    methodBankTransfer: 'تحويل بنكي',
    methodMobileMoney: 'دفع عبر الهاتف (Mobile Money)',
    methodCheque: 'شيك مصرفي',
    totalBillAmountLabel: 'إجمالي الفاتورة المستحقة',
    amountPaidNowLabel: 'المبلغ المدفوع الآن',
    remainingBalanceLabel: 'الرصيد المتبقي المستحق',
    paymentReferenceLabel: 'المرجع / رقم الإيصال',
    cancelBtn: 'إلغاء',
    recordAndGenerateReceiptBtn: 'تسجيل وطباعة الإيصال',
    recordTransactionBtn: 'تسجيل المعاملة',
    confirmClosePeriodTitle: 'تأكيد إغلاق الفترة المالية',
    confirmClosePeriodDesc: 'هل أنت متأكد من رغبتك في إقفال وأرشفة هذه الفترة المالية؟ لن يمكن التراجع عن هذا الإجراء بعد تنفيذه.',
    confirmCloseBtn: 'تأكيد وإقفال الفترة',
    timeframeWeekly: 'هذا الأسبوع',
    timeframeMonthly: 'هذا الشهر',
    timeframeQuarterly: 'آخر 3 أشهر',
    timeframeAnnual: 'العام كاملاً',
    timeframeCustom: 'تواريخ مخصصة',
    sectorFull: 'دفتر الأستاذ الكامل (الكل)',
    sectorIncome: 'الإيرادات فقط',
    sectorExpense: 'المصروفات فقط',
    sectorPayroll: 'الرواتب فقط',
    // HR Page Translations
    hrManagement: 'الموارد البشرية',
    hrSubtitle: 'إدارة الكادر الوظيفي والتوظيف ومسيرات الرواتب',
    tabHRDashboard: 'لوحة التحكم',
    tabEmployees: 'سجل الموظفين',
    tabAttendance: 'حضور الموظفين',
    tabLeaveManagement: 'إدارة الإجازات',
    tabRecruitment: 'التوظيف والوظائف',
    tabPayroll: 'مسير الرواتب',
    totalStaff: 'إجمالي الكادر',
    onLeave: 'في إجازة',
    openPositions: 'الوظائف الشاغرة',
    staffByDepartment: 'توزيع الكادر حسب القسم والكلية',
    leaveRequestsBreakdown: 'توزيع طلبات الإجازات',
    bulkImport: 'استيراد جماعي',
    exportLabel: 'تصدير',
    exportCsv: 'تصدير CSV',
    exportPdf: 'تصدير PDF',
    selectEmployeePrompt: 'اختر موظفاً...',
    allEmployeesCount: 'الكل ({n} موظفاً)',
    registeredEmployees: 'الموظفون المسجلون',
    searchDropdownPlaceholder: 'البحث في القائمة...',
    allEmployees: 'جميع الموظفين',
    showAllStaffRecords: 'عرض جميع بيانات وسجلات الموظفين',
    searchEmployeesPlaceholder: 'البحث عن موظف بالاسم أو البريد أو القسم...',
    filterBtn: 'تصفية',
    addStaffBtn: 'إضافة موظف',
    filterOptions: 'خيارات التصفية',
    resetFilters: 'إعادة ضبط',
    departmentLabel: 'القسم / الكلية',
    allDepartments: 'جميع الأقسام',
    statusActive: 'نشط',
    statusOnLeave: 'في إجازة',
    statusTerminated: 'منتهية خدمته',
    selectedEmployeeBadge: 'الموظف المحدد',
    showAllBtn: 'عرض الكل',
    photoVerifiedBadge: 'صورة موثقة',
    joinedLabel: 'تاريخ الانضمام',
    viewProfileBtn: 'عرض الملف',
    editProfileAndPhotoTooltip: 'تعديل ملف وبيانات الموظف',
    leaveRequestsHeader: 'طلبات الإجازات',
    newRequestBtn: 'طلب إجازة جديد',
    colEmployee: 'الموظف',
    colType: 'نوع الإجازة',
    colDuration: 'المدة والتواريخ',
    colStatus: 'حالة الطلب',
    colActions: 'الإجراءات',
    appliedOnLabel: 'تاريخ التقديم: {date}',
    statusApproved: 'معتمد',
    statusRejected: 'مرفوض',
    statusPending: 'قيد الانتظار',
    activeVacanciesHeader: 'الوظائف الشاغرة النشطة',
    postVacancyBtn: 'نشر وظيفة شاغرة',
    statusOpen: 'شاغرة',
    statusClosed: 'مغلقة',
    statusDraft: 'مسودة',
    applicantsCountLabel: 'المتقدمون: {n}',
    payrollCenterHeader: 'مركز مسير الرواتب',
    payrollReadyNotice: 'جاهز لمعالجة الرواتب لـ {n} موظف نشط.',
    totalPayout: 'إجمالي المستحقات',
    nextPayDate: 'تاريخ الصرف القادم',
    initiatePayrollRun: 'بدء معالجة مسير الرواتب',
    payrollHistoryHeader: 'سجل الرواتب السابقة',
    colDate: 'التاريخ',
    colBeneficiary: 'المستفيد',
    colDescription: 'البيان / الوصف',
    colAmount: 'المبلغ',
    noPayrollRecordsFound: 'لا توجد سجلات رواتب مسجلة حتى الآن.',
    matrixProtocolHeader: 'بروتوكول البيانات',
    matrixProtocolDesc: 'الصق بيانات CSV أو ارفع ملفاً. يعتمد التنسيق على التبويب النشط (الموظفون، الإجازات، الوظائف، الرواتب).',
    dropRegistryPrompt: 'أسقط ملف السجل هنا أو تصفح جهازك',
    selectFileBtn: 'اختر ملفاً',
    pasteCsvPlaceholder: 'الصق بيانات CSV هنا...',
    verifyDataBtn: 'فحص وتدقيق البيانات',
    dataVerificationFeed: 'شريط تدقيق البيانات',
    validatingRecordsCount: 'جاري التحقق من {n} سجلات',
    recordsVerifiedBadge: '{n} مؤكد وسليم',
    recordsBlockedBadge: '{n} مرفوض / به خطأ',
    colRowDataPreview: 'معاينة بيانات السطر',
    backToMatrixBtn: 'العودة للمصفوفة',
    commitVerifiedStaffBtn: 'اعتماد السجلات الموثقة ({n})',
    updateEmployeeProfileTitle: 'تعديل ملف الموظف',
    registerNewStaffTitle: 'تسجيل موظف جديد',
    staffAvatarLabel: 'صورة الملف الشخصي للموظف',
    staffAvatarDesc: 'قم برفع صورة واضحة وعالية الجودة (PNG, JPG, WebP) للملف الوظيفي.',
    choosePhotoBtn: 'اختر صورة',
    deletePhotoBtn: 'حذف الصورة',
    noPhotoBadge: 'بدون صورة',
    firstNameLabel: 'الاسم الأول',
    lastNameLabel: 'اسم العائلة / اللقب',
    institutionalEmailLabel: 'البريد الإلكتروني المؤسسي',
    rolePositionLabel: 'المسمى الوظيفي / الرتبة',
    monthlySalaryLabel: 'الراتب الشهري ($)',
    contactPhoneLabel: 'رقم الهاتف للتواصل',
    employeeProfileDossierTitle: 'الملف الوظيفي التفصيلي',
    emailAddressLabel: 'البريد الإلكتروني',
    phoneLabel: 'رقم الهاتف',
    closeBtn: 'إغلاق',
    editProfilePhotoBtn: 'تعديل الملف والصورة',
    updateLeaveRequestTitle: 'تحديث طلب الإجازة',
    newLeaveRequestTitle: 'طلب إجازة جديد',
    leaveTypeLabel: 'نوع الإجازة',
    reasonLabel: 'سبب الإجازة',
    submitRequestBtn: 'تقديم الطلب',
    jobPostingTitle: 'إعلان وظيفي',
    jobTitleLabel: 'المسمى الوظيفي',
    employmentTypeLabel: 'نوع الدوام',
    closingDateLabel: 'تاريخ انتهاء التقديم',
    jobDescriptionLabel: 'الوصف والمتطلبات',
    postVacancySubmitBtn: 'نشر الوظيفة',
    confirmPayrollRunTitle: 'تأكيد صرف الرواتب',
    confirmPayrollPrompt: 'صرف رواتب شهر {month}؟',
    confirmPayrollDesc: 'سيؤدي هذا إلى إنشاء {count} معاملة بقيمة إجمالية ${amount} في سجل الحسابات المالية.',
    confirmAndPayBtn: 'تأكيد واعتماد الصرف',
    accessControlCenter: 'الأمان وإدارة الصلاحيات',
    accessControlSubtitle: 'حوكمة الأدوار وسجلات التدقيق المشفرة',
    defineRolePreset: 'تحديد دور مخصص',
    registerPersonnel: 'تسجيل مستخدم جديد',
    systemUsersTab: 'مستخدمو النظام',
    powersRolesTab: 'الأدوار والصلاحيات',
    historyActionsTab: 'سجل العمليات',
    securityAuditTab: 'التدقيق الأمني',
    searchUsersPlaceholder: 'البحث بالاسم أو المعرف أو البريد...',
    registryCountBadge: 'إجمالي المسجلين: {n}',
    colIdentityRef: 'الاسم والهوية',
    colSystemId: 'معرف النظام',
    colRolePreset: 'الدور المخصص',
    colAccountStatus: 'حالة الحساب',
    colAdministrative: 'الإجراءات الإدارية',
    statusActiveBadge: 'نشط',
    statusLockedBadge: 'مقفول',
    statusDisabledBadge: 'معطل',
    viewProfileTooltip: 'عرض الملف الشخصي',
    unlockAccountTooltip: 'إلغاء قفل الحساب',
    lockAccountTooltip: 'قفل الحساب',
    editUserTooltip: 'تعديل المستخدم',
    deleteUserTooltip: 'حذف المستخدم',
    modulesCountBadge: '{n} وحدات',
    actionsCountBadge: '{n} صلاحيات',
    configurePowersBtn: 'تهيئة الصلاحيات',
    cloneRoleTooltip: 'نسخ الدور المحدد',
    deleteRoleTooltip: 'حذف الدور',
    searchLogsPlaceholder: 'البحث في السجلات بالمستخدم أو الإجراء أو التفاصيل...',
    allActionsFilter: 'كافة الإجراءات',
    createsFilter: 'عمليات الإنشاء',
    updatesFilter: 'عمليات التعديل',
    deletesFilter: 'عمليات الحذف',
    loginsFilter: 'تسجيلات الدخول',
    colTimestamp: 'الوقت والتاريخ',
    colActor: 'المنفذ',
    colActionType: 'نوع الإجراء',
    colTargetNode: 'العنصر المستهدف',
    colDetails: 'التفاصيل',
    noLogsFoundMsg: 'لا توجد سجلات مطابقة',
    systemRootNode: 'جذر النظام',
    securityConsoleTitle: 'لوحة الأمن الرقمي',
    securityConsoleDesc: 'مراقبة مستمرة وسجلات وصول مشفرة لحماية النظام.',
    systemSecureBadge: 'النظام آمن ومحمي',
    monitoringActiveBadge: 'المراقبة الأمنية نشطة',
    highPriorityEventsHeader: 'أحداث أمنية عالية الأهمية',
    noCriticalEventsMsg: 'لم يتم تسجيل أي أحداث أمنية حرجة.',
    fullAccessLedgerHeader: 'سجل الوصول الشامل',
    colTime: 'الوقت',
    colUserIdentity: 'هوية المستخدم',
    colEvent: 'الحدث',
    colDeviceFingerprint: 'بصمة الجهاز والشبكة',
    searchAuditLogsPlaceholder: 'بحث في سجل التدقيق حسب المستخدم، العملية، النظام، IP أو التفاصيل...',
    auditStatusFilter: 'الحالة',
    auditActionFilter: 'نوع العملية',
    auditEntityFilter: 'الوحدة / الكيان',
    colUserAction: 'إجراء المستخدم وتفاصيل العملية',
    colNode: 'النظام الفرعي / المسار',
    colIpDevice: 'عنوان IP و MAC والجهاز',
    colMacAddress: 'عنوان MAC',
    deviceMacLabelText: 'عنوان MAC للجهاز',
    statusSuccess: 'ناجح',
    statusWarning: 'تحذير',
    statusFailed: 'فشل',
    statusFlagged: 'تنبيه أمني',
    allStatuses: 'جميع الحالات',
    allModules: 'جميع الوحدات',
    auditMetricsTotal: 'إجمالي السجلات',
    auditMetricsSuccess: 'العمليات الناجحة',
    auditMetricsWarnings: 'تحذيرات وقيود',
    auditMetricsFlagged: 'تنبيهات وأحداث حرجة',
    exportAuditCsvBtn: 'تصدير CSV',
    clearAuditFilters: 'إعادة ضبط التصفية',
    auditShowingCount: 'عرض {shown} من أصل {total} سجلاً',
    auditLiveMonitoring: 'سجلات التدقيق الشاملة للنظام',
    auditLiveMonitoringSubtitle: 'سجل فوري ومباشر لجميع عمليات المستخدمين، وتعديلات البيانات، وحالة الأمان عبر كافة وحدات النظام.',
    modifyUserModalTitle: 'تعديل سجل المستخدم',
    registerUserModalTitle: 'تسجيل مستخدم مؤسسي جديد',
    fullNameInputLabel: 'الاسم الكامل',
    fullNamePlaceholder: 'مثال: أحمد عبد الله',
    systemUsernameInputLabel: 'اسم المستخدم في النظام',
    systemUsernamePlaceholder: 'a.abdullah',
    institutionalEmailInputLabel: 'البريد الإلكتروني المؤسسي',
    institutionalEmailPlaceholder: 'staff@university.edu',
    secretPassphraseInputLabel: 'كلمة المرور السرية',
    roleAssignmentInputLabel: 'تعيين الدور الوظيفي',
    assignedFacultyJurisdictionHeader: 'نطاق اختصاص الكلية المخصصة',
    selectFacultyOptionPrompt: 'اختر الكلية...',
    facultyRestrictionNotice: 'سيقتصر نطاق إدارة هذا المستخدم على الكلية المحددة.',
    accountRegistryStatusInputLabel: 'حالة تسجيل الحساب',
    statusActiveOperationalOption: 'نشط (صلاحيات تشغيلية كاملة)',
    statusLockedSuspendedOption: 'مقفول (تعليق الصلاحيات مؤقتاً)',
    statusDisabledExpungedOption: 'معطل (إلغاء الوصول بالكامل)',
    abortBtnLabel: 'إلغاء',
    commitRegistryBtnLabel: 'حفظ وتأكيد السجل',
    userProfileDetailsModalTitle: 'تفاصيل الملف الشخصي للمستخدم',
    emailAddressLabelText: 'عنوان البريد الإلكتروني',
    assignedRoleLabelText: 'الدور الوظيفي المخصص',
    assignedFacultyLabelText: 'الكلية المخصصة',
    unknownFacultyText: 'كلية غير معروفة',
    recentActivityHeader: 'النشاط الأخير',
    noRecentActivityMsg: 'لا يوجد أي نشاط أخير مسجل لهذا المستخدم.',
    unlockAccountBtnLabel: 'إلغاء قفل الحساب',
    lockAccountBtnLabel: 'قفل الحساب',
    editUserBtnLabel: 'تعديل المستخدم',
    deepAuditLogModalTitle: 'فحص دقيق لسجل التدقيق الأمني',
    targetEntityLabelText: 'الكيان المستهدف',
    actorProfileLabelText: 'ملف المنفذ',
    deviceNetworkLabelText: 'الجهاز والشبكة',
    cryptographicEventDetailsHeader: 'تفاصيل الحدث المشفر',
    systemNodeLabelText: 'عقدة النظام: {node}',
    refIdLabelText: 'رقم المرجع: {id}',
    closeInspectionBtnLabel: 'إغلاق الفحص',
    configureRoleModalTitle: 'تهيئة صلاحيات الدور',
    defineNewRoleModalTitle: 'تحديد دور وظيفي جديد',
    roleDesignationInputLabel: 'مسمى الدور',
    roleDesignationPlaceholder: 'مثال: كبير المدققين',
    systemCapabilitiesHeader: 'صلاحيات وإمكانيات النظام',
    grantAllBtnLabel: 'منح الكل',
    revokeAllBtnLabel: 'سحب الكل',
    allBtnLabel: 'الكل',
    noneBtnLabel: 'لا شيء',
    saveConfigurationBtnLabel: 'حفظ الإعدادات',
    personalTab: 'الملف الشخصي',
    institutionTab: 'بيانات المؤسسة',
    appearanceTab: 'المظهر والتخصيص',
    systemTab: 'إعدادات النظام',
    identityManagementTitle: 'إدارة الهوية والملف',
    identityManagementSubtitle: 'تخصيص بيانات ملفك الشخصي وحضورك في المؤسسة',
    identityVerifiedBadge: 'هوية موثقة رسمياً',
    uploadPhotoLabel: 'رفع صورة',
    savingPhotoLabel: 'جارٍ الحفظ...',
    visualBrandingHeader: 'الهوية البصرية للملف',
    savingToDbMsg: 'جارٍ الحفظ في قاعدة البيانات...',
    avatarUploadDesc: 'قم برفع صورتك الشخصية للملف التعريفي. سيتم حفظ الصورة مباشرة في قاعدة البيانات ومزامنتها.',
    changePhotoBtn: 'تغيير الصورة',
    uploadPhotoBtn: 'رفع صورة',
    removePhotoBtn: 'حذف الصورة',
    changeBtn: 'تغيير',
    removeBtn: 'حذف',
    photoSavedSuccessMsg: 'تم حفظ الصورة الشخصية بنجاح في قاعدة البيانات!',
    photoRemovedSuccessMsg: 'تمت إزالة الصورة الشخصية من قاعدة البيانات!',
    fullLegalNameLabel: 'الاسم القانوني الكامل',
    displayNamePlaceholder: 'اسم العرض',
    institutionalRoleLabel: 'الدور المؤسسي',
    primaryEmailLabel: 'البريد الإلكتروني الأساسي',
    identityLockedNotice: 'بيانات الهوية متزامنة مع سجل الموارد البشرية. يرجى التواصل مع إدارة تقنية المعلومات لتعديل البيانات الرسمية.',
    saveVisualChangesBtn: 'حفظ التغييرات',
    registrySynchronizedBtn: 'تمت المزامنة بنجاح',
    systemAestheticsTitle: 'تخصيص المظهر والنظام',
    themeModeLabel: 'نمط العرض',
    dayModeLabel: 'الوضع النهاري',
    midnightModeLabel: 'الوضع الليلي',
    systemModeLabel: 'تلقائي (حسب النظام)',
    accentCalibrationLabel: 'لون التمييز الأساسي',
    customColorTooltip: 'لون مخصص',
    activeAccentLabel: 'اللون النشط:',
    localizationSupportTitle: 'اللغة والدعم الفني',
    systemLanguageLabel: 'لغة النظام',
    helpResourcesLabel: 'مصادر المساعدة والدعم',
    documentationCardTitle: 'دليل الاستخدام',
    documentationCardDesc: 'أدلة النظام والواجهات البرمجية',
    liveSupportCardTitle: 'الدعم المباشر',
    liveSupportCardDesc: 'محادثة فورية مع فريق الدعم',
    ticketCenterCardTitle: 'مركز التذاكر',
    ticketCenterCardDesc: 'الإبلاغ عن المشكلات والأعطال',
    securityAuditCardTitle: 'التدقيق الأمني',
    securityAuditCardDesc: 'عرض سجلات الدخول والأمان',
    systemPreferencesTitle: 'تفضيلات وخيارات النظام',
    systemPreferencesSubtitle: 'إعدادات تشغيلية وإدارية متقدمة',
    enableLandingPageLabel: 'تفعيل الصفحة الترحيبية / الرئيسية',
    updatedToast: 'تم التحديث',
    landingPageToggleDesc: 'عند التعطيل، يتم تجاوز الصفحة الترحيبية والانتقال مباشرة إلى صفحة تسجيل الدخول',
    continuousBackupsLabel: 'النسخ الاحتياطي التلقائي للسجلات',
    continuousBackupsDesc: 'نسخ احتياطي مشفر كل ساعة لحماية البيانات',
    pushAlertsLabel: 'إشعارات وتنبيهات النظام',
    pushAlertsDesc: 'تنبيهات فورية لسطح المكتب والهاتف',
    institutionDetailsTitle: 'بيانات المركز الطبي والمؤسسة',
    institutionDetailsSubtitle: 'تهيئة البيانات الرسمية لمركز ميدي-بريدج الطبي للتقارير والوصفات الطبية ونتائج المختبر',
    updateLogoLabel: 'تحديث الشعار',
    institutionLogoHeader: 'شعار المركز الطبي',
    institutionLogoDesc: 'قم برفع شعار عالي الدقة ليظهر على التقارير الطبية والوصفات الإلكترونية ونتائج الفحوصات.',
    institutionNameLabel: 'اسم المركز الطبي (بالإنجليزية)',
    institutionNamePlaceholder: 'مثال: مركز ميدي-بريدج الطبي',
    contactEmailLabel: 'البريد الإلكتروني الطبي',
    phoneNumberLabel: 'رقم هاتف الطوارئ والتنسيق',
    websiteUrlLabel: 'الموقع الإلكتروني الرسمي',
    physicalAddressLabel: 'عنوان المركز الطبي',
    physicalAddressPlaceholder: 'المنطقة الطبية، مقديشو',
    docHeaderImageLabel: 'صورة ترويسة التقارير الطبية (Header)',
    uploadHeaderPrompt: 'رفع الترويسة',
    headerTextFallbackLabel: 'أو نص الترويسة البديل',
    headerTextFallbackPlaceholder: 'إدارة الخدمات السريرية والإحالات الطبية الدولية',
    docFooterImageLabel: 'صورة تذييل التقارير الطبية (Footer)',
    uploadFooterPrompt: 'رفع التذييل',
    footerTextFallbackLabel: 'أو نص التذييل البديل',
    footerTextFallbackPlaceholder: 'هذا التقرير الطبي سري ومعتمد رسمياً من المجلس الطبي لمركز ميدي-بريدج.',
    saveDetailsBtn: 'حفظ بيانات المركز الطبي',
    savedBtn: 'تم الحفظ',
    notificationHubTitle: 'مركز الإشعارات والتنبيهات الطبية',
    notificationHubSubtitle: 'تنبيهات النظام، التحديثات التشغيلية، والإشعارات الإدارية الرسمية',
    deletionAuditTitle: 'نظام تدقيق ومراقبة الحذف',
    deletionAuditSubtitle: 'المصادقة على طلبات الحذف ومراقبة سجلات التدقيق المشفرة',
    alertsTabLabel: 'التنبيهات',
    auditTabLabel: 'تدقيق الحذف',
    preferencesTabLabel: 'تفضيلات الإشعارات',
    filterUnread: 'غير مقروءة',
    filterRead: 'مقروءة',
    searchAlertsPlaceholder: 'البحث في التنبيهات بالكلمات الدلالية...',
    markAllReadBtn: 'تحديد الكل كمقروء',
    clearAllBtn: 'مسح جميع التنبيهات',
    newBadge: 'جديد',
    dismissNotificationTooltip: 'إلغاء التنبيه',
    silentArchivesTitle: 'الأرشيف هادئ',
    silentArchivesDesc: 'لا توجد حالياً أي تنبيهات أو إشعارات تطابق عوامل التصفية المحددة.',
    resetViewBtn: 'إعادة ضبط العرض',
    authorizationProtocolTitle: 'بروتوكول التفويض والمصادقة',
    authorizationProtocolDesc: 'تم تمييز السجلات والبيانات التالية للحذف من قِبل موظفي الأقسام. بصفتك مسؤولاً إدارياً، يتوجب عليك مراجعة الأسباب والمصادقة على الحذف النهائي.',
    awaitingSignatureLabel: 'في انتظار التوقيع والمصادقة',
    auditRequestsCount: 'طلبات',
    auditTag: 'تدقيق',
    auditEntityTypeStudent: 'تدقيق سجل طالب',
    auditEntityTypeInstructor: 'تدقيق سجل أستاذ',
    auditEntityTypeFinance: 'تدقيق قيد مالي',
    auditEntityTypeCourse: 'تدقيق مادة دراسية',
    auditEntityTypeOther: 'تدقيق سجل نظام',
    requestedByLabel: 'مقدم الطلب:',
    timestampLabel: 'التاريخ والوقت:',
    recordIdLabel: 'معرف السجل:',
    authorizeDeletionBtn: 'المصادقة على الحذف',
    blockDeletionBtn: 'رفض ومنع الحذف',
    vaultSecuredTitle: 'الخزينة آمنة تماماً',
    vaultSecuredDesc: 'لا توجد أي طلبات حذف معلقة تتطلب التدقيق الإداري حالياً.',
    accessRestrictedTitle: 'الوصول مقيد',
    accessRestrictedDesc: 'لا تملك الصلاحيات الأمنية الكافية للوصول إلى نظام تدقيق وإلغاء السجلات.',
    notificationPreferencesTitle: 'تفضيلات وخيارات الإشعارات',
    notificationPreferencesSubtitle: 'تخصيص قنوات التوزيع، جدول التكرار، وملف المستلم',
    channelPreferencesHeader: 'قنوات التوزيع والتنبيهات المباشرة',
    channelPreferencesDesc: 'حدد الوسائط الرقمية التي ترغب في تلقي التنبيهات التشغيلية من خلالها',
    eventTriggersHeader: 'فئات الأحداث والاشتراكات في التنبيهات',
    eventTriggersDesc: 'تفعيل أو تعطيل التنبيهات التلقائية لمختلف قطاعات وأقسام المؤسسة',
    recipientProfileHeader: 'ملف المستلم وتوجيه التنبيهات',
    recipientProfileDesc: 'التحقق من نقاط استلام الإشعارات المتزامنة مع ملفك الشخصي الرسمي',
    scheduleRetentionHeader: 'جدول التكرار وفترة الاحتفاظ بالتنبيهات',
    scheduleRetentionDesc: 'تحديد فترات تسليم الإشعارات والمدة الزمنية لأرشفة التنبيهات',
    recipientNameLabel: 'الاسم الكامل للمستلم',
    recipientEmailLabel: 'البريد الإلكتروني المعتمد للإشعارات',
    recipientPhoneLabel: 'رقم الهاتف للتنبيهات العاجلة (SMS)',
    recipientRoleLabel: 'مستوى التصريح والدور المؤسسي',
    profileSyncedNotice: 'بيانات ومعلومات توجيه التنبيهات مرتبطة رسمياً بسجل الموارد البشرية والحساب المعتمد.',
    toggleDesktopPushLabel: 'إشعارات سطح المكتب الفورية (Push)',
    toggleDesktopPushDesc: 'عرض نوافذ وتنبيهات فورية على الشاشة عند حدوث عمليات مهمة',
    toggleEmailDigestLabel: 'ملخصات البريد الإلكتروني الدورية',
    toggleEmailDigestDesc: 'استلام تقارير دورية مجمعة لجميع الأنشطة عبر البريد الإلكتروني',
    toggleSoundAlertsLabel: 'تنبيهات صوتية للأحداث الطارئة',
    toggleSoundAlertsDesc: 'تشغيل نغمات تنبيه عند حدوث إجراءات أمنية أو إدارية حرجة',
    toggleAuditAlertsLabel: 'تنبيهات تدقيق طلبات الحذف',
    toggleAuditAlertsDesc: 'إشعارات فورية عند تقديم أي سجل أو ملف لطلب الحذف من النظام',
    toggleAcademicAlertsLabel: 'إشعارات الامتحانات والنتائج الأكاديمية',
    toggleAcademicAlertsDesc: 'تنبيهات عند تسجيل الطلاب وجداول الامتحانات واعتماد الدرجات',
    toggleFinanceAlertsLabel: 'إشعارات المعاملات والقيود المالية',
    toggleFinanceAlertsDesc: 'إشعارات فورية لعمليات تسوية الرسوم والمدفوعات والرواتب',
    deliveryFrequencyLabel: 'معدل تسليم وتكرار الإشعارات',
    freqInstant: 'فوري (في الوقت الفعلي)',
    freqHourly: 'تجميعي (كل ساعة)',
    freqDaily: 'ملخص شامل يومي',
    retentionPeriodLabel: 'فترة الاحتفاظ بأرشيف التنبيهات',
    retention7Days: '7 أيام (قياسي)',
    retention30Days: '30 يوماً (موسع)',
    retention90Days: '90 يوماً (أرشيف مؤسسي كامل)',
    quietHoursLabel: 'وضع عدم الإزعاج (الساعات الهادئة)',
    quietHoursDesc: 'كتم التنبيهات غير الطارئة خلال الفترات المحددة',
    quietHoursEnabled: 'مفعل',
    quietHoursDisabled: 'معطل',
    savePreferencesBtn: 'حفظ تفضيلات الإشعارات',
    preferencesSavedSuccess: 'تم حفظ تفضيلات الإشعارات بنجاح!',
    automatedMonitorTitle: 'المراقب الآلي للنظام',
    integrityEngineTitle: 'محرك التحقق من سلامة البيانات',
    automatedMonitorDesc: 'يقوم نظام إدوباحساني حالياً بتشغيل عمليات فحص وتحقق محسنة عبر جميع أقسام السجل.',
    integrityEngineDesc: 'اكتملت عمليات فحص السجل المتقدمة. جميع هويات وسجلات النظام متزامنة وصحيحة.',
    statusNominalLabel: 'الحالة: مثالية وطبيعية',
    allMarkedReadToast: 'تم تعيين جميع التنبيهات كمقروءة بنجاح',
    allClearedToast: 'تم مسح جميع التنبيهات بنجاح',
    recipientNamePlaceholder: 'أدخل الاسم الكامل للمستلم...',
    recipientEmailPlaceholder: 'أدخل البريد الإلكتروني المعتمد للتوجيه...',
    recipientPhonePlaceholder: 'أدخل رقم الهاتف للتنبيهات العاجلة (SMS)...',
    systemAdminRole: 'مدير النظام المعتمد',
    verifiedClearanceBadge: 'تصريح أمني معتمد',
    inspectNotificationTooltip: 'معاينة تفاصيل التنبيه',
    viewAllAlertsLabel: 'عرض جميع التنبيهات المؤسسية والإرساليات الأمنية'
  },
  am: {
    dashboard: 'የህክምና ዳሽቦርድ',
    notes: 'ማስታወሻዎች እና አስታዋሾች',
    patients: 'ታካሚዎች እና ልየታ',
    appointments: 'ቀጠሮዎች እና ምክክር',
    'doctors-translators': 'የህክምና ተርጓሚዎች',
    hospitals: 'ሆስፒታሎች እና የህክምና ማዕከላት',
    diagnostics: 'የላብራቶሪ እና ምርመራ ውጤቶች',
    clinical: 'ክሊኒካል አገልግሎት',
    students: 'ታካሚዎች',
    instructors: 'ስፔሻሊስት ዶክተሮች',
    courses: 'የህክምና ክፍሎች',
    academics: 'የህክምና መገልገያዎች',
    exams: 'ምርመራዎች',
    attendance: 'ቀጠሮዎች',
    finance: 'ፋይናንስ እና ክፍያ',
    management: 'የሲስተም አስተዳደር',
    hr: 'የሰው ኃይል አስተዳደር',
    settings: 'አጠቃላይ ቅንብሮች',
    overview: 'አጠቃላይ እይታ',
    academic: 'ክሊኒካል አገልግሎት',
    operations: 'ክንዋኔዎች',
    system: 'ሲስተም እና ደህንነት',
    signOut: 'ውጣ',
    findModule: 'የህክምና ሞጁል ፈልግ...',
    securedSession: 'የተጠበቀ የህክምና ክፍለ ጊዜ',
    phiSecuredBadge: 'የታካሚ መረጃ የተጠበቀ',
    collapseSidebar: 'የጎን ማውጫ ሰብስብ',
    expandSidebar: 'የጎን ማውጫ ዘርጋ',
    role_Admin: 'ዋና አስተዳዳሪ',
    role_System_Administrator: 'የሲስተም አስተዳዳሪ',
    role_Chief_Medical_Officer: 'ዋና የህክምና ዳይሬክተር',
    role_Triage_Officer: 'የታካሚ ልየታ ባለሙያ',
    role_Specialist_Doctor: 'ስፔሻሊስት ዶክተር',
    role_Medical_Interpreter: 'የህክምና አስተርጓሚ',
    role_Finance_Officer: 'የፋይናንስ ባለሙያ',
    role_HR_Manager: 'የሰው ኃይል ሥራ አስኪያጅ',
    systemAlerts: 'የህክምና ማስጠንቀቂያዎች',
    identitySettings: 'የማንነት ቅንብሮች',
    active: 'ንቁ',
    welcome: 'እንኳን ደህና መጡ',
    accessDenied: 'መግባት ተከልክሏል',
    returnDashboard: 'ወደ ዳሽቦርድ ይመለሱ',
    enterprise: 'የህክምና አስተዳደር ሲስተም',
    academicResourcesTitle: 'አካዳሚክ ሀብቶች',
    academicResourcesSubtitle: 'የፋኩልቲዎች፣ መገልገያዎች እና የጊዜ ሰሌዳዎች አስተዳደር',
    facultiesTab: 'ፋኩልቲዎች',
    classesTab: 'ክፍሎች',
    facilitiesTab: 'መገልገያዎች',
    shiftsTab: 'ፈረቃዎች',
    searchFaculties: 'ፋኩልቲዎችን ፈልግ...',
    searchClasses: 'ክፍሎችን ፈልግ...',
    searchFacilities: 'መገልገያዎችን ፈልግ...',
    searchShifts: 'ፈረቃዎችን ፈልግ...',
    addFaculty: 'ፋኩልቲ አክል',
    addClass: 'ክፍል አክል',
    addFacility: 'መገልገያ አክል',
    addShift: 'ፈረቃ አክል',
    dean: 'ዲን',
    tbd: 'ገና አልተመደበም',
    programs: 'ፕሮግራሞች',
    activeUnits: 'ንቁ ክፍሎች',
    viewFacultyProfile: 'የፋኩልቲ መገለጫ ይመልከቱ',
    institutionalFacultyDomain: 'የተቋም ፋኩልቲ አስተዳደር',
    leadAdmin: 'ዋና አስተዳዳሪ',
    searchPending: 'በመጠባበቅ ላይ',
    totalBudget: 'ጠቅላላ በጀት',
    totalStudents: 'ጠቅላላ ተማሪዎች',
    staffCount: 'የሰራተኞች ብዛት',
    activeClasses: 'ንቁ ክፍሎች',
    academicPrograms: 'የትምህርት ፕሮግራሞች',
    noProgramsDefined: 'ምንም የተገለጹ ፕሮግራሞች የሉም።',
    noClassesFoundFaculty: 'ለዚህ ፋኩልቲ ክፍሎች አልተገኙም።',
    noInstructorsFoundFaculty: 'ለዚህ ፋኩልቲ አስተማሪዎች አልተገኙም።',
    noStudentsFoundFaculty: 'በዚህ ፋኩልቲ የተመዘገቡ ተማሪዎች የሉም።',
    instructionalCohort: 'የትምህርት ቡድን',
    academicUnit: 'የትምህርት ክፍል',
    leadInstructor: 'ዋና አስተማሪ',
    unassigned: 'አልተመደበም',
    locationAndTime: 'ቦታ እና ሰዓት',
    flexible: 'ተለዋዋጭ',
    operationalContext: 'የክፍል አጠቃላይ መረጃ',
    academicLevel: 'የትምህርት ደረጃ',
    enrolledStudents: 'የተመዘገቡ ተማሪዎች',
    curriculumBySemester: 'ስርዓተ-ትምህርት በሴሚስተር',
    assignModules: 'ኮርሶችን መድብ',
    noModulesAssignedYet: 'እስካሁን የተመደቡ ኮርሶች የሉም',
    presenceRate: 'የመገኘት መጠን',
    totalRecords: 'ጠቅላላ መዝገቦች',
    fullAttendance: 'ሙሉ መገኘት',
    recentActivityLog: 'የቅርብ ጊዜ እንቅስቃሴ መዝገብ',
    activeStudentRoster: 'የንቁ ተማሪዎች ዝርዝር',
    noAttendanceRecords: 'የመገኘት መዝገብ አልተገኘም።',
    noCohortStudents: 'በዚህ ቡድን የተመዘገቡ ተማሪዎች የሉም።',
    capacityLoad: 'የመያዝ አቅም',
    paxUnit: 'ሰው',
    facilityHub: 'የመገልገያ ማዕከል',
    classroomType: 'የመማሪያ ክፍል',
    labType: 'ቤተ-ሙከራ',
    lectureHallType: 'የንግግር አዳራሽ',
    officeType: 'ቢሮ',
    shiftCycleCommencement: 'የፈረቃ መጀመሪያ',
    shiftCycleConclusion: 'የፈረቃ መጨረሻ',
    shiftTimeline: 'የጊዜ ሰሌዳ',
    shiftCycle: 'ፈረቃ',
    assignCurriculumModules: 'የትምህርት ሞጁሎችን መድብ',
    cohortSpecification: 'የቡድን ዝርዝር',
    cohortSpecificationDesc: 'ለዚህ ክፍል ለመመደብ ከካታሎግ ኮርሶችን ይምረጡ።',
    noMatchingCoursesInCatalog: 'በካታሎግ ውስጥ ምንም ተዛማጅ ኮርሶች አልተገኙም።',
    saveAssignments: 'ምደባዎችን አስቀምጥ',
    updateResource: 'አዘምን',
    registerNewResource: 'አዲስ መዝግብ',
    registryCodeLabel: 'የመመዝገቢያ ኮድ',
    facultyNameLabel: 'የፋኩልቲ ስም',
    appointedDean: 'የተሾመ ዲን',
    estimatedBudget: 'የተገመተ በጀት',
    programsUnderFaculty: 'በዚህ ፋኩልቲ ስር ያሉ ፕሮግራሞች',
    programNamePlaceholder: 'የፕሮግራም ስም (ምሳሌ B.Sc Computer Science)',
    yearsLabel: 'ዓመታት',
    semestersPerYearLabel: 'ሴሚስተር/ዓመት',
    roomNameLabel: 'የክፍል ስም / መለያ',
    buildingLabel: 'ህንፃ',
    capacityLabel: 'አቅም',
    facilityTypeLabel: 'የመገልገያ አይነት',
    shiftIdentityLabel: 'የፈረቃ ስም',
    classNameLabel: 'የክፍል ስም',
    scheduleShiftLabel: 'የጊዜ ፈረቃ',
    allocatedRoomLabel: 'የተመደበ ክፍል',
    startDateLabel: 'የመጀመሪያ ቀን',
    selectShiftPrompt: 'ፈረቃ ይምረጡ...',
    selectRoomPrompt: 'ክፍል ይምረጡ...',
    selectInstructorPrompt: 'አስተማሪ ይምረጡ...',
    dismissRegistryAudit: 'የኦዲት መዝገብ ዝጋ',
    institutionalSyncTitle: 'የተቋም ማመሳሰል',
    importMatrixStep: 'የማስመጫ ማትሪክስ',
    registryAuditStep: 'የመዝገብ ኦዲት',
    dropRegistryFilePrompt: 'ፋይል እዚህ ይጣሉ ወይም ፈልገው ያግኙ',
    selectFileLabel: 'ፋይል ይምረጡ',
    pasteMatrixPlaceholder: 'የማትሪክስ መረጃ እዚህ ይለጥፉ...',
    wipeMatrixButton: 'መረጃ አጥፋ',
    verifyAuditRegistry: 'መዝገብ ያረጋግጡ እና ኦዲት ያድርጉ',
    institutionalIdentifier: 'የተቋም መለያ',
    auditMessage: 'የኦዲት መልእክት',
    backToWorkspace: 'ወደ ስራ ቦታ ይመለሱ',
    securityDataPurgeTitle: 'የደህንነት ፕሮቶኮል: የመረጃ መሰረዝ ፈቃድ',
    purgeInitiatePrompt: 'ለመሰረዝ እየጀመሩ ነው ለ',
    purgeImmutableWarning: 'ይህ እርምጃ አንዴ ከተፈቀደ ሊመለስ አይችልም።',
    allYears: 'ሁሉም ዓመታት',
    allSemesters: 'ሁሉም ሴሚስተሮች',
    classLabelHeader: 'የክፍል መለያ',
    levelHeader: 'ደረጃ',
    timelineHeader: 'የጊዜ ሰሌዳ',
    curriculumTab: 'ስርዓተ-ትምህርት',
    rosterTab: 'የተማሪዎች ዝርዝር',
    importingPercent: 'በማስመጣት ላይ...',
    // Assessment & Exams Page Translations
    assessmentRegistry: 'የፈተናዎች እና ምዘናዎች መዝገብ',
    assessmentRegistrySub: 'ምዘናዎችን ማስተዳደር እና የተማሪዎች ውጤት መመዝገቢያ',
    transcriptHistory: 'የትምህርት ውጤት ታሪክ (ትራንስክሪፕት)',
    bulkSyncAssessments: 'የጅምላ ማመሳሰል',
    scheduleAssessment: 'አዲስ ፈተና መርሐግብር ያውጡ',
    modifyAssessment: 'ፈተናውን አዘምን',
    searchAssessments: 'ፈተናዎችን ፈልግ...',
    objective: 'የትምህርት ዓላማ / ኮርስ',
    academicDomain: 'ፋኩልቲ እና ፕሮግራም',
    chronology: 'ቀን እና ቆይታ',
    administrative: 'አስተዳደራዊ እርምጃዎች',
    viewDossier: 'መገለጫ እና ውጤት ይመልከቱ',
    editAssessment: 'ፈተናውን አዘምን',
    deleteAssessment: 'ፈተና ሰርዝ',
    assessmentDossierTitle: 'የፈተና መዝገብ እና የውጤት አስተዳደር',
    meanScore: 'አማካይ ውጤት',
    peakPerf: 'ከፍተኛ ውጤት',
    passRate: 'የማለፊያ መጠን',
    enrolledCandidates: 'የተመዘገቡ ተማሪዎች',
    modifyScoresSub: 'ውጤቶችን ያስተካክሉ ወይም በጅምላ ያስመጡ',
    bulkSyncScores: 'ውጤቶችን በጅምላ አመሳስል',
    scoreMatrix: 'የውጤት ማትሪክስ',
    verdict: 'ውሳኔ',
    certified: 'አልፏል',
    failVerdict: 'ወድቋል',
    cancelAudit: 'ሰርዝ',
    saveScoreLedger: 'የውጤት መዝገብ አስቀምጥ',
    massResultsSyncTitle: 'የውጤቶች የጅምላ ማመሳሰል',
    scoreMatrixProtocol: 'የውጤት ማትሪክስ ፕሮቶኮል',
    scoreFormatHelp: 'ቅርጸት፡ የተማሪ መለያ፣ ውጤት (ምሳሌ፡ UNI-2023-1234, 85)',
    dropScoresFile: 'የውጤት ፋይል እዚህ ይጣሉ ወይም ይምረጡ',
    selectScoresFile: 'የCSV ፋይል ይምረጡ',
    clearScoreMatrix: 'ማትሪክስ አጽዳ',
    auditScoreBoard: 'የውጤት ሰሌዳ ኦዲት አድርግ',
    candidateId: 'የተማሪ መለያ',
    candidateName: 'የተማሪ ስም',
    score: 'ውጤት',
    auditStatus: 'የኦዲት ሁኔታ',
    verified: 'የተረጋገጠ',
    backToEditor: 'ወደ አርታዒው ይመለሱ',
    commitVerifiedScores: 'የተረጋገጡ ውጤቶችን አስቀምጥ',
    assessmentTitle: 'የፈተና ርዕስ',
    scheduledDate: 'የተመደበበት ቀን',
    totalMarks: 'ጠቅላላ ውጤት',
    assessmentDuration: 'የፈተና ቆይታ',
    minutesUnit: 'ደቂቃዎች',
    hoursUnit: 'ሰዓታት',
    classCohort: 'የክፍል ቡድን',
    selectClassCohortPrompt: 'ክፍል ይምረጡ...',
    courseModule: 'የትምህርት ኮርስ',
    selectCourseModulePrompt: 'ኮርስ ይምረጡ...',
    shift: 'ፈረቃ',
    commitRegistry: 'ፈተናውን መዝግብ',
    abortAssessment: 'ተመለስ',
    studentTranscriptTitle: 'ይፋዊ የትምህርት ውጤት መዝገብ (ትራንስክሪፕት)',
    selectStudentTranscriptPrompt: 'የተማሪ ታሪክ ለማየት ተማሪ ይምረጡ...',
    chooseCandidate: 'ተማሪ ይምረጡ...',
    cumulativeAvg: 'አማካይ አጠቃላይ ውጤት',
    creditsEarned: 'የተገኙ ክሬዲቶች',
    successRate: 'የስኬት መጠን',
    officialTranscriptPdf: 'ትራንስክሪፕት በPDF አውርድ',
    assessmentCode: 'ኮድ',
    gradePoint: 'GP',
    officialTranscriptHeader: 'ይፋዊ የአካዳሚክ ትራንስክሪፕት',
    studentName: 'የተማሪ ስም',
    studentIdLabel: 'የተማሪ መለያ',
    enrollmentYearLabel: 'የተመዘገበበት ዓመት',
    dateGenerated: 'የተዘጋጀበት ቀን',
    institutionalAssessmentSync: 'የተቋም ፈተናዎች የጅምላ ማመሳሰል',
    examMatrixProtocol: 'የፈተና ማትሪክስ ፕሮቶኮል',
    examImportFormat: 'ቅርጸት፡ ርዕስ፣ ቀን፣ ቆይታ(ደቂቃ)፣ ጠቅላላ ውጤት፣ ፋኩልቲ፣ ፕሮግራም፣ ዓመት፣ ሴሚስተር',
    dropExamFile: 'የጊዜ ሰሌዳ ፋይል እዚህ ይጣሉ ወይም ይምረጡ',
    commitVerifiedAssessments: 'የተረጋገጡ ፈተናዎችን መዝግብ',
    noMatchingAssessments: 'ምንም ተዛማጅ ፈተናዎች አልተገኙም።',
    allDisciplinesNotice: 'ወደ መዝገብ ከማስገባትዎ በፊት የተረጋገጡ መዝገቦችን ይፈትሹ።',
    // Attendance Page Translations
    institutionalAttendance: 'የተቋም የክትትል መዝገብ',
    attendanceSubtitle: 'ዕለታዊ የተማሪዎች መገኘትን መከታተል እና ማረጋገጥ',
    logPresence: 'መገኘትን መዝግብ',
    bulkSyncAttendance: 'የጅምላ ማመሳሰል',
    registryExport: 'መዝገብ ላክ',
    institutionalAuditFormats: 'ይፋዊ የኦዲት ቅርጸቶች',
    dailyCsv: 'ዕለታዊ CSV',
    excelCompatible: 'ከExcel ጋር የሚስማማ',
    registryPdf: 'የክትትል PDF',
    officialAuditLog: 'ይፋዊ የኦዲት መዝገብ',
    presentToday: 'ዛሬ የተገኙ',
    absentCount: 'የቀሩ ተማሪዎች',
    lateArrivals: 'የዘገዩ',
    excusedCount: 'ፈቃድ ያላቸው',
    searchAttendancePlaceholder: 'በስም ወይም በመለያ ፈልግ...',
    allCohorts: 'ሁሉም ክፍሎች',
    allFacultiesAttendance: 'ሁሉም ፋኩልቲዎች',
    allYearsAttendance: 'ሁሉም ዓመታት',
    yearN: 'ዓመት {n}',
    studentIdentityHeader: 'የተማሪ ማንነት',
    academicPlacementHeader: 'የትምህርት ደረጃ',
    statusCheckHeader: 'የመገኘት ሁኔታ',
    statusPresent: 'ተገኝቷል',
    statusAbsent: 'ቀርቷል',
    statusLate: 'ዘግይቷል',
    statusExcused: 'ፈቃድ አለው',
    noAttendanceRecordsFound: 'ለዚህ ቀን ምንም የተመዘገበ መረጃ አልተገኘም',
    logStudentPresenceTitle: 'የተማሪ መገኘትን መዝግብ',
    filterByClassOptional: 'በክፍል ለይ (አማራጭ)',
    allStudentsOption: 'ሁሉም ተማሪዎች',
    selectStudentLabel: 'ተማሪ ይምረጡ',
    selectStudentPromptAttendance: 'ተማሪ ይምረጡ...',
    dateLabel: 'ቀን',
    statusLabel: 'ሁኔታ',
    saveRecord: 'መዝገብ አስቀምጥ',
    purgeAttendanceTitle: 'የደህንነት ፕሮቶኮል: የመገኘት መረጃ መሰረዝ ፈቃድ',
    authorizationSequenceRequired: 'የደህንነት ፍቃድ ያስፈልጋል',
    purgeAttendanceDesc: 'መረጃ ለመሰረዝ እየጀመሩ ነው',
    purgeAttendanceImmutable: 'ይህ እርምጃ አንዴ ከተፈቀደ ሊመለስ አይችልም።',
    purgeJustificationLabel: 'የመሰረዝ ምክንያት',
    purgeReasonPlaceholderText: 'የመሰረዝ ምክንያት ይፃፉ...',
    abortPurgeButton: 'መሰረዝን አቁም',
    authorizePurgeButton: 'መሰረዝን ፍቀድ',
    massAttendanceSyncTitle: 'የመገኘት መዝገብ የጅምላ ማመሳሰል',
    importMatrixStepTitle: 'ማትሪክስ አስመጣ',
    registryAuditStepTitle: 'የመዝገብ ኦዲት',
    matrixProtocolTitle: 'የማትሪክስ ፕሮቶኮል',
    attendanceMatrixFormatDesc: 'ቅርጸት፡ ቀን (YYYY-MM-DD)፣ የተማሪ መለያ፣ ሁኔታ (Present/Absent/Late/Excused)',
    downloadTemplateBtn: 'ቅጽ አውርድ',
    dropRegistryFilePromptAttendance: 'ፋይል እዚህ ይጣሉ ወይም ይምረጡ',
    selectCsvFileBtn: 'የCSV ፋይል ይምረጡ',
    clearMatrixBtn: 'ማትሪክስ አጽዳ',
    auditRegistryBoardBtn: 'የመገኘት ሰሌዳ ኦዲት አድርግ',
    auditColHeader: 'ኦዲት',
    attendanceRecordColHeader: 'የመገኘት መዝገብ',
    verdictColHeader: 'ውሳኔ',
    verifiedBadge: 'የተረጋገጠ',
    backToBoardBtn: 'ወደ ሰሌዳው ተመለስ',
    commitVerifiedRecordsBtn: 'የተረጋገጡ መዝገቦችን አስቀምጥ',
    institutionalPresenceAuditPdfTitle: 'ይፋዊ የተቋም የመገኘት ኦዲት',
    presenceRateMetric: 'የመገኘት መጠን',
    // Finance Page Translations
    financeManagement: 'የፋይናንስ አስተዳደር',
    financeSubtitle: 'የታካሚዎች ደረሰኝ፣ የስፔሻሊስት ሐኪሞች ክፍያ፣ የተርጓሚዎች ክፍያ እና አጠቃላይ ገቢ መከታተያ',
    addNewRecord: 'አዲስ የፋይናንስ መዝገብ አክል',
    tabOverview: 'አጠቃላይ እይታ',
    tabPaymentList: 'የክፍያ ዝርዝር',
    tabSearchPerson: 'በሰው ፈልግ',
    tabDownloadReports: 'ሪፖርቶችን አውርድ',
    tabFinishMonth: 'ወር ማጠቃለል',
    tabSettings: 'ቅንብሮች',
    moneyIn: 'የገባ ገንዘብ (ገቢ)',
    moneyOut: 'የወጣ ገንዘብ (ወጪ)',
    moneyRemaining: 'ቀሪ ገንዘብ (የተጣራ)',
    financialTrend: 'የፋይናንስ አዝማሚያ',
    incomeByCategory: 'ገቢ በዘርፍ',
    transactionRegistry: 'የፋይናንስ ልውውጥ መዝገብ',
    completeFinancialHistory: 'ሙሉ የፋይናንስ ታሪክ',
    searchTransactionsPlaceholder: 'ልውውጦችን ይፈልጉ...',
    filterAll: 'ሁሉም',
    filterIncome: 'ገቢ',
    filterExpense: 'ወጪ',
    filterPayroll: 'ደመወዝ',
    tableIdDate: 'መለያ / ቀን',
    tableClientType: 'ተገልጋይ / ዓይነት',
    tableDescription: 'መግለጫ',
    tableAmount: 'መጠን',
    tableAction: 'እርምጃ',
    noTransactionsFound: 'ምንም የፋይናንስ መዝገብ አልተገኘም',
    deleteTransactionConfirm: 'ይህንን የፋይናንስ መዝገብ መሰረዝ ይፈልጋሉ?',
    searchPersonPlaceholder: 'ተማሪ ወይም ሠራተኛ በስም፣ መለያ ወይም ኢሜይል ይፈልጉ...',
    noMatchingRecordsRegistry: 'በመዝገቡ ውስጥ ምንም ተዛማጅ አልተገኘም።',
    systemRegistryCount: 'የስርዓት መዝገብ፡ {n} መለያዎች',
    profileBadge: 'የ{type} መገለጫ',
    activeStatus: 'ንቁ ሁኔታ',
    printStatement: 'የሂሳብ መግለጫ አትም',
    newTransaction: 'አዲስ ልውውጥ',
    totalInvoiced: 'ጠቅላላ የተጠየቀ ሂሳብ',
    totalPaid: 'ጠቅላላ የተከፈለ',
    outstandingBalance: 'ያልተከፈለ ቀሪ ሂሳብ',
    financialLedger: 'የፋይናንስ ሌጀር',
    recordsCountBadge: '{n} መዝገቦች',
    tableDate: 'ቀን',
    tableCategory: 'ዘርፍ',
    noHistoryFound: 'ምንም የፋይናንስ ታሪክ አልተገኘም።',
    financialIntelligenceCenter: 'የፋይናንስ መረጃ ማዕከል',
    financialIntelligenceSubtitle: 'የተቋም የኦዲት ሪፖርቶች እና የአፈፃፀም ማጠቃለያዎችን ማመንጨት',
    exportBoardPdf: 'የቦርድ ሪፖርት PDF አውርድ',
    exportDataCsv: 'የውሂብ CSV አውርድ',
    reportScope: 'የሪፖርት ወሰን',
    dataSector: 'የውሂብ ዘርፍ',
    endDateLabel: 'የማብቂያ ቀን',
    executiveSummary: 'አስፈፃሚ ማጠቃለያ',
    totalRevenue: 'ጠቅላላ ገቢ',
    totalExpenditure: 'ጠቅላላ ወጪ',
    netPosition: 'የተጣራ የፋይናንስ አቋም',
    surplusRecommendation: 'የፋይናንስ አቅጣጫው ትርፍ ያሳያል። የተረፈውን ገንዘብ ለትምህርት ክፍሎች ማሻሻያ መመደብ ይመከራል።',
    deficitRecommendation: 'በዚህ ወቅት ጉድለት ታይቷል። አስፈላጊ ያልሆኑ ወጪዎችን ወዲያውኑ ይገምግሙ።',
    trendAnalysis: 'የአዝማሚያ ትንተና',
    dataPointsBadge: '{n} የውሂብ ነጥቦች',
    reportLedgerPreview: 'የሪፖርት ሌጀር ቅድመ እይታ',
    recordsFoundBadge: '{n} መዝገቦች ተገኝተዋል',
    tableEntityPayer: 'ተቋም / ከፋይ',
    noTransactionsPeriod: 'ለዚህ ወቅት ምንም ልውውጦች አልተገኙም።',
    periodClosureProtocol: 'የወቅቱ መዝጊያ ፕሮቶኮል',
    periodClosureSubtitle: 'የፋይናንስ ዑደቶችን መዝጋት እና ይፋዊ የኦዲት መዛግብትን ማመንጨት',
    systemCycleActive: 'የስርዓት ዑደት፡ ንቁ',
    closeAndArchivePeriod: 'ወቅቱን ዝጋ እና አከማች',
    periodDesignation: 'የወቅቱ ስያሜ',
    cycleStart: 'የዑደት መጀመሪያ',
    cycleEnd: 'የዑደት ማብቂያ',
    preliminaryAuditPreview: 'የመጀመሪያ ደረጃ የኦዲት ቅድመ እይታ',
    inflowMetric: 'ገቢ ፍሰት',
    outflowMetric: 'ወጪ ፍሰት',
    netMetric: 'የተጣራ',
    transactionsPendingArchive: '{n} ማከማቸት የሚጠብቁ ልውውጦች',
    sealAndArchivePeriod: 'ወቅቱን አትም እና አከማች',
    immutableSnapshotNote: 'ይህ እርምጃ የማይቀየር ታሪካዊ ቅጽበት ይፈጥራል።',
    archivalVault: 'የማህደር ማከማቻ',
    closedByLabel: 'የተዘጋው በ{name}',
    vaultEmpty: 'ማከማቻው ባዶ ነው',
    financeConfigurations: 'የፋይናንስ ቅንብሮች',
    financeConfigurationsSubtitle: 'የትምህርት ተቋሙን የፋይናንስ ደንቦች፣ ታክስ እና የደረሰኝ ቅርጸቶችን ማስተዳደር',
    globalBillingInfo: 'አጠቃላይ የክፍያ መረጃ',
    schoolBusinessName: 'የትምህርት ቤቱ / የንግዱ ስም',
    currencySymbolLabel: 'የገንዘብ ምልክት',
    currencyCodeLabel: 'የገንዘብ ኮድ',
    contactPhoneReceipts: 'የስልክ አድራሻ (ለደረሰኝ)',
    taxNameLabel: 'የታክስ ስም',
    taxRateLabel: 'የታክስ መጠን (%)',
    receiptFooterText: 'የደረሰኝ ግርጌ ጽሑፍ',
    discardChanges: 'ለውጦችን ሰርዝ',
    saveConfigurations: 'ቅንብሮችን አስቀምጥ',
    addNewFinancialRecord: 'አዲስ የፋይናንስ ልውውጥ መዝግብ',
    recordTransactionTitle: 'የፋይናንስ ልውውጥ መመዝገብ',
    transactionTypeLabel: 'የልውውጥ ዓይነት',
    clientOrEntityLabel: 'ተገልጋይ / ተያያዥ ሰው',
    selectStudentOrStaffPrompt: 'ተማሪ ወይም ሠራተኛ ይምረጡ...',
    externalEntityPlaceholder: 'የድርጅቱ ስም (ውጫዊ ከሆነ)',
    paymentMethodLabel: 'የክፍያ ዘዴ',
    methodCash: 'ጥሬ ገንዘብ',
    methodBankTransfer: 'የባንክ ዝውውር',
    methodMobileMoney: 'የሞባይል ክፍያ',
    methodCheque: 'ቼክ',
    totalBillAmountLabel: 'ጠቅላላ የክፍያ መጠን',
    amountPaidNowLabel: 'አሁን የተከፈለ መጠን',
    remainingBalanceLabel: 'ቀሪ ያልተከፈለ ሂሳብ',
    paymentReferenceLabel: 'ማጣቀሻ / የደረሰኝ ቁጥር',
    cancelBtn: 'ሰርዝ',
    recordAndGenerateReceiptBtn: 'መዝግብ እና ደረሰኝ አትም',
    recordTransactionBtn: 'ልውውጡን መዝግብ',
    confirmClosePeriodTitle: 'የወቅቱን መዝጋት ያረጋግጡ',
    confirmClosePeriodDesc: 'ይህን የፋይናንስ ወቅት መዝጋት እና ማከማቸት እንደሚፈልጉ እርግጠኛ ነዎት? ይህ እርምጃ ሊቀለበስ አይችልም።',
    confirmCloseBtn: 'አረጋግጥ እና ዝጋ',
    timeframeWeekly: 'በዚህ ሳምንት',
    timeframeMonthly: 'በዚህ ወር',
    timeframeQuarterly: 'ያለፉት 3 ወራት',
    timeframeAnnual: 'ሙሉ ዓመት',
    timeframeCustom: 'ብጁ ቀናት',
    sectorFull: 'ሙሉ ሌጀር (ሁሉም)',
    sectorIncome: 'ገቢ ብቻ',
    sectorExpense: 'ወጪ ብቻ',
    sectorPayroll: 'ደመወዝ ብቻ',
    // HR Page Translations
    hrManagement: 'የሰው ኃይል አስተዳደር',
    hrSubtitle: 'የሰራተኞችን፣ ቅጥርንና ደመወዝን ያስተዳድሩ',
    tabHRDashboard: 'ዳሽቦርድ',
    tabEmployees: 'ሰራተኞች',
    tabAttendance: 'የሰራተኞች መገኘት',
    tabLeaveManagement: 'የፈቃድ አስተዳደር',
    tabRecruitment: 'ቅጥር',
    tabPayroll: 'ደመወዝ',
    totalStaff: 'አጠቃላይ ሰራተኞች',
    onLeave: 'በፈቃድ ላይ',
    openPositions: 'ክፍት የሥራ ቦታዎች',
    staffByDepartment: 'ሰራተኞች በክፍል',
    leaveRequestsBreakdown: 'የፈቃድ ጥያቄዎች ዝርዝር',
    bulkImport: 'በጅምላ ማስመጣት',
    exportLabel: 'ላክ',
    exportCsv: 'ላክ CSV',
    exportPdf: 'ላክ PDF',
    selectEmployeePrompt: 'ሰራተኛ ይምረጡ...',
    allEmployeesCount: 'ሁሉም ({n} ሰራተኞች)',
    registeredEmployees: 'የተመዘገቡ ሰራተኞች',
    searchDropdownPlaceholder: 'ዝርዝሩን ፈልግ...',
    allEmployees: 'ሁሉም ሰራተኞች',
    showAllStaffRecords: 'ሁሉንም የሰራተኞች መዝገብ አሳይ',
    searchEmployeesPlaceholder: 'ሰራተኞችን ፈልግ...',
    filterBtn: 'አጣራ',
    addStaffBtn: 'ሰራተኛ ጨምር',
    filterOptions: 'የማጣሪያ አማራጮች',
    resetFilters: 'እንደገና ጀምር',
    departmentLabel: 'ክፍል / ፋኩልቲ',
    allDepartments: 'ሁሉም ክፍሎች',
    statusActive: 'ንቁ',
    statusOnLeave: 'በፈቃድ ላይ',
    statusTerminated: 'አገልግሎቱ ያበቃ',
    selectedEmployeeBadge: 'የተመረጠ ሰራተኛ',
    showAllBtn: 'ሁሉንም አሳይ',
    photoVerifiedBadge: 'ፎቶ ተረጋግጧል',
    joinedLabel: 'የተቀጠረበት',
    viewProfileBtn: 'መገለጫ አሳይ',
    editProfileAndPhotoTooltip: 'መገለጫ እና ፎቶ አርትዕ',
    leaveRequestsHeader: 'የፈቃድ ጥያቄዎች',
    newRequestBtn: 'አዲስ ጥያቄ',
    colEmployee: 'ሰራተኛ',
    colType: 'አይነት',
    colDuration: 'የቆይታ ጊዜ',
    colStatus: 'ሁኔታ',
    colActions: 'እርምጃዎች',
    appliedOnLabel: 'የቀረበበት: {date}',
    statusApproved: 'የፀደቀ',
    statusRejected: 'ውድቅ የተደረገ',
    statusPending: 'በመጠባበቅ ላይ',
    activeVacanciesHeader: 'ክፍት የስራ ቦታዎች',
    postVacancyBtn: 'ስራ ለጥፍ',
    statusOpen: 'ክፍት',
    statusClosed: 'የተዘጋ',
    statusDraft: 'ረቂቅ',
    applicantsCountLabel: 'አመልካቾች: {n}',
    payrollCenterHeader: 'የደመወዝ ማዕከል',
    payrollReadyNotice: 'ለ{n} ንቁ ሰራተኞች ደመወዝ ለመክፈል ዝግጁ።',
    totalPayout: 'አጠቃላይ ክፍያ',
    nextPayDate: 'ቀጣይ የክፍያ ቀን',
    initiatePayrollRun: 'የደመወዝ ክፍያ ጀምር',
    payrollHistoryHeader: 'የደመወዝ ታሪክ',
    colDate: 'ቀን',
    colBeneficiary: 'ተጠቃሚ',
    colDescription: 'መግለጫ',
    colAmount: 'መጠን',
    noPayrollRecordsFound: 'ምንም የደመወዝ መዝገብ አልተገኘም።',
    matrixProtocolHeader: 'የማትሪክስ ፕሮቶኮል',
    matrixProtocolDesc: 'የ CSV ውሂብ ለጥፍ ወይም ፋይል ስቀል።',
    dropRegistryPrompt: 'ፋይል እዚህ ጣል ወይም ፈልግ',
    selectFileBtn: 'ፋይል ይምረጡ',
    pasteCsvPlaceholder: 'የ CSV ውሂብ እዚህ ለጥፍ...',
    verifyDataBtn: 'ውሂብ አረጋግጥ',
    dataVerificationFeed: 'የውሂብ ማረጋገጫ',
    validatingRecordsCount: '{n} መዝገቦችን በማረጋገጥ ላይ',
    recordsVerifiedBadge: '{n} ተረጋግጧል',
    recordsBlockedBadge: '{n} ታግዷል',
    colRowDataPreview: 'የውሂብ ቅድመ እይታ',
    backToMatrixBtn: 'ወደ ማትሪክስ ተመለስ',
    commitVerifiedStaffBtn: 'የተረጋገጡ መዝገቦችን መዝግብ ({n})',
    updateEmployeeProfileTitle: 'የሰራተኛ መገለጫ አዘምን',
    registerNewStaffTitle: 'አዲስ ሰራተኛ መዝግብ',
    staffAvatarLabel: 'የሰራተኛ ፎቶ',
    staffAvatarDesc: 'ጥራት ያለው ፎቶ ስቀል።',
    choosePhotoBtn: 'ፎቶ ምረጥ',
    deletePhotoBtn: 'ፎቶ ሰርዝ',
    noPhotoBadge: 'ፎቶ የለም',
    firstNameLabel: 'ስም',
    lastNameLabel: 'የአባት ስም',
    institutionalEmailLabel: 'ኢሜይል',
    rolePositionLabel: 'የሥራ መደብ',
    monthlySalaryLabel: 'ወርሃዊ ደመወዝ ($)',
    contactPhoneLabel: 'ስልክ ቁጥር',
    employeeProfileDossierTitle: 'የሰራተኛ ዝርዝር መገለጫ',
    emailAddressLabel: 'ኢሜይል አድራሻ',
    phoneLabel: 'ስልክ',
    closeBtn: 'ዝጋ',
    editProfilePhotoBtn: 'መገለጫ እና ፎቶ አርትዕ',
    updateLeaveRequestTitle: 'የፈቃድ ጥያቄ አዘምን',
    newLeaveRequestTitle: 'አዲስ የፈቃድ ጥያቄ',
    leaveTypeLabel: 'የፈቃድ አይነት',
    reasonLabel: 'ምክንያት',
    submitRequestBtn: 'ጥያቄ አስገባ',
    jobPostingTitle: 'የሥራ ማስታወቂያ',
    jobTitleLabel: 'የሥራ ስም',
    employmentTypeLabel: 'የቅጥር አይነት',
    closingDateLabel: 'የማብቂያ ቀን',
    jobDescriptionLabel: 'መግለጫ',
    postVacancySubmitBtn: 'ስራ ለጥፍ',
    confirmPayrollRunTitle: 'ደመወዝ ክፍያን አረጋግጥ',
    confirmPayrollPrompt: 'የ{month} ደመወዝ ይከፈል?',
    confirmPayrollDesc: 'ይህ በጠቅላላው ${amount} የሆኑ {count} ግብይቶችን በፋይናንስ መዝገብ ውስጥ ይፈጥራል።',
    confirmAndPayBtn: 'አረጋግጥና ክፈል',
    accessControlCenter: 'የመዳረሻ ቁጥጥር ማዕከል',
    accessControlSubtitle: 'የተጠቃሚዎች አስተዳደር እና የደህንነት ኦዲት',
    defineRolePreset: 'ሚና እና ስልጣን ይግለጹ',
    registerPersonnel: 'አዲስ ሰራተኛ መዝግብ',
    systemUsersTab: 'የሲስተም ተጠቃሚዎች',
    powersRolesTab: 'ሚናዎች እና ስልጣኖች',
    historyActionsTab: 'የክንዋኔዎች ታሪክ',
    securityAuditTab: 'የደህንነት ኦዲት',
    searchUsersPlaceholder: 'በስም፣ መታወቂያ ወይም ኢሜይል ፈልግ...',
    registryCountBadge: 'የተመዘገቡ ብዛት: {n}',
    colIdentityRef: 'መታወቂያ እና ስም',
    colSystemId: 'የሲስተም መታወቂያ',
    colRolePreset: 'የተመደበ ሚና',
    colAccountStatus: 'የመለያ ሁኔታ',
    colAdministrative: 'አስተዳደራዊ',
    statusActiveBadge: 'ንቁ',
    statusLockedBadge: 'የተዘጋ',
    statusDisabledBadge: 'የተሰናበተ',
    viewProfileTooltip: 'መገለጫ አሳይ',
    unlockAccountTooltip: 'መለያ ክፈት',
    lockAccountTooltip: 'መለያ ዝጋ',
    editUserTooltip: 'ተጠቃሚ አርትዕ',
    deleteUserTooltip: 'ተጠቃሚ ሰርዝ',
    modulesCountBadge: '{n} ክፍሎች',
    actionsCountBadge: '{n} ተግባራት',
    configurePowersBtn: 'ስልጣኖችን አዋቅር',
    cloneRoleTooltip: 'ሚና ቅዳ',
    deleteRoleTooltip: 'ሚና ሰርዝ',
    searchLogsPlaceholder: 'መዝገቦችን በተጠቃሚ፣ እርምጃ ወይም ዝርዝር ፈልግ...',
    allActionsFilter: 'ሁሉም እርምጃዎች',
    createsFilter: 'ፈጠራዎች',
    updatesFilter: 'ዝመናዎች',
    deletesFilter: 'ስረዛዎች',
    loginsFilter: 'መግቢያዎች',
    colTimestamp: 'ጊዜ እና ቀን',
    colActor: 'ፈጻሚ',
    colActionType: 'የእርምጃ አይነት',
    colTargetNode: 'የታለመው አካል',
    colDetails: 'ዝርዝሮች',
    noLogsFoundMsg: 'ምንም መዝገብ አልተገኘም',
    systemRootNode: 'የሲስተም ስር',
    securityConsoleTitle: 'የደህንነት ኮንሶል',
    securityConsoleDesc: 'የቀጥታ ስጋት ክትትል እና የደህንነት መዝገቦች።',
    systemSecureBadge: 'ሲስተሙ ደህንነቱ የተጠበቀ ነው',
    monitoringActiveBadge: 'ክትትል ንቁ ነው',
    highPriorityEventsHeader: 'ከፍተኛ ቅድሚያ ክስተቶች',
    noCriticalEventsMsg: 'ምንም ወሳኝ የደህንነት ክስተቶች አልተመዘገቡም።',
    fullAccessLedgerHeader: 'ሙሉ የመዳረሻ መዝገብ',
    colTime: 'ጊዜ',
    colUserIdentity: 'የተጠቃሚ መታወቂያ',
    colEvent: 'ክስተት',
    colDeviceFingerprint: 'የመሳሪያ እና አውታረ መረብ አሻራ',
    searchAuditLogsPlaceholder: 'የኦዲት ምዝግብ ማስታወሻዎችን በተጠቃሚ፣ ድርጊት፣ አይፒ ወይም ዝርዝር ፈልግ...',
    auditStatusFilter: 'ሁኔታ',
    auditActionFilter: 'የድርጊት ምድብ',
    auditEntityFilter: 'ሞጁል/አካል',
    colUserAction: 'የተጠቃሚ ድርጊት እና ዝርዝር',
    colNode: 'ንዑስ ስርዓት / ኖድ',
    colIpDevice: 'አይፒ፣ MAC እና መሳሪያ',
    colMacAddress: 'የመሳሪያ MAC',
    deviceMacLabelText: 'የመሳሪያ MAC መለያ',
    statusSuccess: 'ተሳክቷል',
    statusWarning: 'ማስጠንቀቂያ',
    statusFailed: 'አልተሳካም',
    statusFlagged: 'ተለይቶ የተመዘገበ',
    allStatuses: 'ሁሉም ሁኔታዎች',
    allModules: 'ሁሉም ሞጁሎች',
    auditMetricsTotal: 'አጠቃላይ ምዝግቦች',
    auditMetricsSuccess: 'የተሳኩ ክንውኖች',
    auditMetricsWarnings: 'ማስጠንቀቂያዎች እና መቆለፊያዎች',
    auditMetricsFlagged: 'ወሳኝ የደህንነት ክስተቶች',
    exportAuditCsvBtn: 'CSV ላክ',
    clearAuditFilters: 'ማጣሪያዎችን ዳግም አስጀምር',
    auditShowingCount: '{shown} ከ {total} ምዝግቦች ማሳየት',
    auditLiveMonitoring: 'የስርዓት አቀፍ ኦዲት ምዝግብ ማስታወሻዎች',
    auditLiveMonitoringSubtitle: 'በሁሉም የስርዓት ክፍሎች ውስጥ የተጠቃሚ ድርጊቶች እና የውሂብ ለውጦች የቀጥታ መዝገብ።',
    modifyUserModalTitle: 'የተጠቃሚ መዝገብ አዘምን',
    registerUserModalTitle: 'አዲስ የተጠቃሚ ምዝገባ',
    fullNameInputLabel: 'ሙሉ ስም',
    fullNamePlaceholder: 'ለምሳሌ፡ ዮሐንስ አበበ',
    systemUsernameInputLabel: 'የሲስተም የተጠቃሚ ስም',
    systemUsernamePlaceholder: 'y.abebe',
    institutionalEmailInputLabel: 'የተቋም ኢሜይል',
    institutionalEmailPlaceholder: 'staff@university.edu',
    secretPassphraseInputLabel: 'የይለፍ ቃል',
    roleAssignmentInputLabel: 'የሚና ምደባ',
    assignedFacultyJurisdictionHeader: 'የተመደበው ፋኩልቲ',
    selectFacultyOptionPrompt: 'ፋኩልቲ ይምረጡ...',
    facultyRestrictionNotice: 'ይህ ተጠቃሚ የተመረጠውን ፋኩልቲ ብቻ ለማስተዳደር የተገደበ ይሆናል።',
    accountRegistryStatusInputLabel: 'የመለያ ምዝገባ ሁኔታ',
    statusActiveOperationalOption: 'ንቁ (ሙሉ የስራ ፈቃድ)',
    statusLockedSuspendedOption: 'የተዘጋ (ፈቃድ ታግዷል)',
    statusDisabledExpungedOption: 'የተሰናበተ (የተሰረዘ)',
    abortBtnLabel: 'ሰርዝ',
    commitRegistryBtnLabel: 'ምዝገባውን አረጋግጥ',
    userProfileDetailsModalTitle: 'የተጠቃሚ መገለጫ ዝርዝሮች',
    emailAddressLabelText: 'የኢሜይል አድራሻ',
    assignedRoleLabelText: 'የተመደበ ሚና',
    assignedFacultyLabelText: 'የተመደበ ፋኩልቲ',
    unknownFacultyText: 'ያልታወቀ ፋኩልቲ',
    recentActivityHeader: 'የቅርብ ጊዜ እንቅስቃሴ',
    noRecentActivityMsg: 'ለዚህ ተጠቃሚ ምንም የቅርብ ጊዜ እንቅስቃሴ አልተገኘም።',
    unlockAccountBtnLabel: 'መለያ ክፈት',
    lockAccountBtnLabel: 'መለያ ዝጋ',
    editUserBtnLabel: 'ተጠቃሚ አርትዕ',
    deepAuditLogModalTitle: 'ጥልቅ የኦዲት መዝገብ ምርመራ',
    targetEntityLabelText: 'የታለመው አካል',
    actorProfileLabelText: 'የፈጻሚው መገለጫ',
    deviceNetworkLabelText: 'መሳሪያ እና አውታረ መረብ',
    cryptographicEventDetailsHeader: 'የደህንነት ክስተት ዝርዝሮች',
    systemNodeLabelText: 'የሲስተም ኖድ: {node}',
    refIdLabelText: 'የማጣቀሻ መታወቂያ: {id}',
    closeInspectionBtnLabel: 'ምርመራውን ዝጋ',
    configureRoleModalTitle: 'የሚና ስልጣኖችን አዋቅር',
    defineNewRoleModalTitle: 'አዲስ ሚና ይግለጹ',
    roleDesignationInputLabel: 'የሚና ስም',
    roleDesignationPlaceholder: 'ለምሳሌ፡ ዋና ኦዲተር',
    systemCapabilitiesHeader: 'የሲስተም አቅሞች',
    grantAllBtnLabel: 'ሁሉንም ፍቀድ',
    revokeAllBtnLabel: 'ሁሉንም ሰርዝ',
    allBtnLabel: 'ሁሉም',
    noneBtnLabel: 'ምንም',
    saveConfigurationBtnLabel: 'ውቅረቱን አስቀምጥ',
    personalTab: 'የግል',
    institutionTab: 'ተቋም',
    appearanceTab: 'መልክ',
    systemTab: 'ሲስተም',
    identityManagementTitle: 'የማንነት አስተዳደር',
    identityManagementSubtitle: 'የተቋማዊ መገለጫዎን ያዋቅሩ',
    identityVerifiedBadge: 'ማንነት ተረጋግጧል',
    uploadPhotoLabel: 'ፎቶ ስቀል',
    savingPhotoLabel: 'በማስቀመጥ ላይ...',
    visualBrandingHeader: 'የመገለጫ ምስል',
    savingToDbMsg: 'በመረጃ ቋቱ ውስጥ በማስቀመጥ ላይ...',
    avatarUploadDesc: 'የመገለጫ ፎቶዎን ይስቀሉ ወይም ያዘምኑ። ፎቶው በቀጥታ በመረጃ ቋቱ ውስጥ ይቀመጣል።',
    changePhotoBtn: 'ፎቶ ቀይር',
    uploadPhotoBtn: 'ፎቶ ስቀል',
    removePhotoBtn: 'ፎቶ አስወግድ',
    changeBtn: 'ቀይር',
    removeBtn: 'አስወግድ',
    photoSavedSuccessMsg: 'የመገለጫ ፎቶ በተሳካ ሁኔታ በመረጃ ቋቱ ውስጥ ተቀምጧል!',
    photoRemovedSuccessMsg: 'የመገለጫ ፎቶ ከመረጃ ቋቱ ተወግዷል!',
    fullLegalNameLabel: 'ሙሉ ህጋዊ ስም',
    displayNamePlaceholder: 'የማሳያ ስም',
    institutionalRoleLabel: 'የተቋም ሚና',
    primaryEmailLabel: 'ዋና የኢሜይል አድራሻ',
    identityLockedNotice: 'የማንነት መረጃ ከሰው ኃይል መዝገብ ጋር የተመሳሰለ ነው። ኦፊሴላዊ ዝርዝሮችን ለማዘመን አይቲን ያነጋግሩ።',
    saveVisualChangesBtn: 'ለውጦችን አስቀምጥ',
    registrySynchronizedBtn: 'መዝገቡ ተመሳስሏል',
    systemAestheticsTitle: 'የሲስተም ውበት',
    themeModeLabel: 'የገጽታ ሁነታ',
    dayModeLabel: 'የቀን ሁነታ',
    midnightModeLabel: 'የሌሊት ሁነታ',
    systemModeLabel: 'የስርዓት ሁነታ (Auto)',
    accentCalibrationLabel: 'ዋና የቀለም ምርጫ',
    customColorTooltip: 'ብጁ ቀለም',
    activeAccentLabel: 'ንቁ ቀለም:',
    localizationSupportTitle: 'ቋንቋ እና ድጋፍ',
    systemLanguageLabel: 'የሲስተም ቋንቋ',
    helpResourcesLabel: 'የእርዳታ መርጃዎች',
    documentationCardTitle: 'ሰነዶች',
    documentationCardDesc: 'የሲስተም መመሪያዎች እና ኤፒአይ',
    liveSupportCardTitle: 'የቀጥታ ድጋፍ',
    liveSupportCardDesc: 'ከረዳት ጋር ይወያዩ',
    ticketCenterCardTitle: 'የትኬት ማዕከል',
    ticketCenterCardDesc: 'ችግሮችን ሪፖርት ያድርጉ',
    securityAuditCardTitle: 'የደህንነት ኦዲት',
    securityAuditCardDesc: 'የመግቢያ ምዝግብ ማስታወሻዎችን ይመልከቱ',
    systemPreferencesTitle: 'የሲስተም ምርጫዎች',
    systemPreferencesSubtitle: 'የላቁ የአሰራር ቅንብሮች',
    enableLandingPageLabel: 'የመነሻ ገጽን አንቃ',
    updatedToast: 'ተዘምኗል',
    landingPageToggleDesc: 'ሲሰናከል፣ ትራፊክ የመነሻ ገጽን በማለፍ በቀጥታ ወደ መግቢያ ገጽ ይሄዳል',
    continuousBackupsLabel: 'ቀጣይነት ያለው የመዝገብ ምትኬ',
    continuousBackupsDesc: 'በየሰዓቱ የተመሰጠረ ምትኬ',
    pushAlertsLabel: 'የማሳወቂያ ማንቂያዎች',
    pushAlertsDesc: 'የዴስክቶፕ እና የሞባይል ማንቂያዎች',
    institutionDetailsTitle: 'የህክምና ማዕከል ዝርዝሮች',
    institutionDetailsSubtitle: 'ለህክምና ሪፖርቶች እና የላብራቶሪ ውጤቶች ይፋዊ የሜዲ-ብሪጅ መረጃን ያዋቅሩ',
    updateLogoLabel: 'አርማ አዘምን',
    institutionLogoHeader: 'የህክምና ማዕከሉ አርማ',
    institutionLogoDesc: 'በህትመት የህክምና ሪፖርቶች፣ የመድኃኒት ማዘዣዎች እና የላብራቶሪ ውጤቶች ላይ የሚታይ ጥራት ያለው አርማ ይስቀሉ።',
    institutionNameLabel: 'የህክምና ማዕከሉ ስም',
    institutionNamePlaceholder: 'ለምሳሌ፡ ሜዲ-ብሪጅ የህክምና ማዕከል',
    contactEmailLabel: 'የህክምና ማዕከል ኢሜይል',
    phoneNumberLabel: 'የድንገተኛ ስልክ ቁጥር',
    websiteUrlLabel: 'ድር ጣቢያ',
    physicalAddressLabel: 'አድራሻ',
    physicalAddressPlaceholder: 'የህክምና መንገድ፣ ከተማ፣ ሀገር',
    docHeaderImageLabel: 'የህክምና ሰነድ ራስጌ ምስል',
    uploadHeaderPrompt: 'ራስጌ ስቀል',
    headerTextFallbackLabel: 'ወይም የራስጌ ጽሑፍ አማራጭ',
    headerTextFallbackPlaceholder: 'የህክምና አገልግሎት እና ዓለም አቀፍ ሪፈራል ዳይሬክቶሬት',
    docFooterImageLabel: 'የሰነድ ግርጌ ምስል',
    uploadFooterPrompt: 'ግርጌ ስቀል',
    footerTextFallbackLabel: 'ወይም የግርጌ ጽሑፍ አማራጭ',
    footerTextFallbackPlaceholder: 'ይህ የህክምና ሰነድ ሚስጥራዊ እና በሜዲ-ብሪጅ የህክምና ቦርድ የተረጋገጠ ነው።',
    saveDetailsBtn: 'ዝርዝሮችን አስቀምጥ',
    savedBtn: 'ተቀምጧል',
    notificationHubTitle: 'የማሳወቂያ ማዕከል',
    notificationHubSubtitle: 'የሲስተም ማንቂያዎች፣ ማሻሻያዎች እና ተቋማዊ ማሳወቂያዎች',
    deletionAuditTitle: 'የመሰረዝ ኦዲት ሲስተም',
    deletionAuditSubtitle: 'የመዝገብ መሰረዝ ማረጋገጫ እና የደህንነት ኦዲት ቁጥጥር',
    alertsTabLabel: 'ማንቂያዎች',
    auditTabLabel: 'የመሰረዝ ኦዲት',
    preferencesTabLabel: 'የማሳወቂያ ምርጫዎች',
    filterUnread: 'ያልተነበቡ',
    filterRead: 'የተነበቡ',
    searchAlertsPlaceholder: 'ማንቂያዎችን በቁልፍ ቃላት ይፈልጉ...',
    markAllReadBtn: 'ሁሉንም እንደተነበቡ ምልክት አድርግ',
    clearAllBtn: 'ሁሉንም አጽዳ',
    newBadge: 'አዲስ',
    dismissNotificationTooltip: 'ማንቂያውን አስወግድ',
    silentArchivesTitle: 'ጸጥ ያለ ማህደር',
    silentArchivesDesc: 'በአሁኑ ጊዜ ከማጣሪያዎችዎ ጋር የሚዛመዱ ማሳወቂያዎች የሉም።',
    resetViewBtn: 'እይታን ዳግም አስጀምር',
    authorizationProtocolTitle: 'የፍቃድ ፕሮቶኮል',
    authorizationProtocolDesc: 'የሚከተሉት መዝገቦች በሰራተኞች እንዲሰረዙ ተለይተዋል። እንደ ዋና አስተዳዳሪ ምክንያቱን መመርመር እና የመጨረሻውን ስረዛ ማጽደቅ አለብዎት።',
    awaitingSignatureLabel: 'ፊርማ በመጠባበቅ ላይ',
    auditRequestsCount: 'ጥያቄዎች',
    auditTag: 'ኦዲት',
    auditEntityTypeStudent: 'የተማሪ ኦዲት',
    auditEntityTypeInstructor: 'የአስተማሪ ኦዲት',
    auditEntityTypeFinance: 'የፋይናንስ ኦዲት',
    auditEntityTypeCourse: 'የኮርስ ኦዲት',
    auditEntityTypeOther: 'የሲስተም ኦዲት',
    requestedByLabel: 'ጠያቂ:',
    timestampLabel: 'ጊዜ እና ቀን:',
    recordIdLabel: 'የመዝገብ መታወቂያ:',
    authorizeDeletionBtn: 'ስረዛን ፍቀድ',
    blockDeletionBtn: 'ስረዛን ከልክል',
    vaultSecuredTitle: 'ካዝናው ደህንነቱ የተጠበቀ ነው',
    vaultSecuredDesc: 'የአስተዳዳሪ ትኩረት የሚሹ በመጠባበቅ ላይ ያሉ የስረዛ ጥያቄዎች የሉም።',
    accessRestrictedTitle: 'መዳረሻ ተከልክሏል',
    accessRestrictedDesc: 'የመሰረዝ ኦዲት ሲስተምን ለማግኘት የሚያስፈልገው የደህንነት ፍቃድ የለዎትም።',
    notificationPreferencesTitle: 'የማሳወቂያ ምርጫዎች',
    notificationPreferencesSubtitle: 'የማድረሻ መንገዶችን፣ ድግግሞሽን እና አፋጣኝ ማንቂያዎችን ያዋቅሩ',
    channelPreferencesHeader: 'የማድረሻ መንገዶች እና ቀስቅሴዎች',
    channelPreferencesDesc: 'የአሰራር ማንቂያዎችን እንዴት እና የት ማግኘት እንደሚፈልጉ ይምረጡ',
    eventTriggersHeader: 'የክስተት ምድቦች እና ምዝገባዎች',
    eventTriggersDesc: 'በተቋማት ክፍሎች ውስጥ አውቶማቲክ የክስተት ማስታወቂያዎችን ያብሩ ወይም ያጥፉ',
    recipientProfileHeader: 'የተቀባይ መገለጫ እና አቅጣጫዎች',
    recipientProfileDesc: 'ከሰራተኛ መገለጫዎ ጋር የተመሳሰሉ የማሳወቂያ መረጃዎችን ያረጋግጡ',
    scheduleRetentionHeader: 'የመርሐግብር እና የማቆያ ፖሊሲ',
    scheduleRetentionDesc: 'የማሳወቂያ አቅርቦት ክፍተቶችን እና የማህደር ቆይታን ይግለጹ',
    recipientNameLabel: 'የተቀባይ ሙሉ ስም',
    recipientEmailLabel: 'የማሳወቂያ መላኪያ ኢሜይል',
    recipientPhoneLabel: 'የአስቸኳይ የኤስኤምኤስ ስልክ',
    recipientRoleLabel: 'የተመደበው ሚና',
    profileSyncedNotice: 'የማሳወቂያ መረጃዎች ከተቋማዊ መለያዎ ጋር በይፋ የተገናኙ ናቸው።',
    toggleDesktopPushLabel: 'የዴስክቶፕ ፑሽ ማሳወቂያዎች',
    toggleDesktopPushDesc: 'ወሳኝ ክስተቶች ሲከሰቱ ፈጣን የማያ ገጽ ላይ ባነሮችን አሳይ',
    toggleEmailDigestLabel: 'የኢሜይል ማጠቃለያ ዳይጀስት',
    toggleEmailDigestDesc: 'ዕለታዊ የእንቅስቃሴ ሪፖርቶችን በቀጥታ ወደ ኢሜይልዎ ያግኙ',
    toggleSoundAlertsLabel: 'የድምጽ አደጋ ማንቂያዎች',
    toggleSoundAlertsDesc: 'ለደህንነት ወይም ለአስተዳደራዊ እርምጃዎች የድምጽ ማንቂያዎችን አጫውት',
    toggleAuditAlertsLabel: 'የስረዛ እና የኦዲት ማንቂያዎች',
    toggleAuditAlertsDesc: 'መዝገቦች ለስረዛ ሲቀርቡ የእውነተኛ ጊዜ ማስጠንቀቂያዎች',
    toggleAcademicAlertsLabel: 'የአካዳሚክ እና የፈተና ማሳወቂያዎች',
    toggleAcademicAlertsDesc: 'የተማሪዎች ምዝገባ፣ የፈተና መርሃ ግብር እና የውጤት ማጽደቆች ላይ ማንቂያዎች',
    toggleFinanceAlertsLabel: 'የፋይናንስ ግብይት ማንቂያዎች',
    toggleFinanceAlertsDesc: 'የክፍያ ክፍያዎች እና የደመወዝ ማጽደቆች ፈጣን ማስታወቂያዎች',
    deliveryFrequencyLabel: 'የማድረስ ድግግሞሽ',
    freqInstant: 'የእውነተኛ ጊዜ (ወዲያውኑ)',
    freqHourly: 'በየሰዓቱ',
    freqDaily: 'ዕለታዊ ማጠቃለያ',
    retentionPeriodLabel: 'የማህደር ማቆያ ጊዜ',
    retention7Days: '7 ቀናት (መደበኛ)',
    retention30Days: '30 ቀናት (የተራዘመ)',
    retention90Days: '90 ቀናት (ሙሉ ተቋማዊ ማህደር)',
    quietHoursLabel: 'ጸጥ ያሉ ሰዓታት / አትረብሹ',
    quietHoursDesc: 'በተወሰኑ ሰዓታት ውስጥ አስቸኳይ ያልሆኑ ማንቂያዎችን ድምጽ አልባ አድርግ',
    quietHoursEnabled: 'ነቅቷል',
    quietHoursDisabled: 'ተሰናክሏል',
    savePreferencesBtn: 'የማሳወቂያ ምርጫዎችን አስቀምጥ',
    preferencesSavedSuccess: 'ምርጫዎች በተሳካ ሁኔታ ተቀምጠዋል!',
    automatedMonitorTitle: 'አውቶማቲክ የሲስተም ክትትል',
    integrityEngineTitle: 'የመረጃ ትክክለኛነት ማረጋገጫ ሞተር',
    automatedMonitorDesc: 'EduBahsane በሁሉም የመዝገብ ዘርፎች ላይ የተመቻቹ የማረጋገጫ ፍተሻዎችን እያካሄደ ነው።',
    integrityEngineDesc: 'የላቀ የኦዲት ፍተሻ ተጠናቋል። ሁሉም የመዝገብ ማንነቶች የተመሳሰሉ እና ህጋዊ ናቸው።',
    statusNominalLabel: 'ሁኔታ፡ መደበኛ',
    allMarkedReadToast: 'ሁሉም ማሳወቂያዎች እንደተነበቡ ምልክት ተደርገዋል',
    allClearedToast: 'ሁሉም ማሳወቂያዎች ጸድተዋል',
    recipientNamePlaceholder: 'የተቀባዩን ሙሉ ስም ያስገቡ...',
    recipientEmailPlaceholder: 'የማስተላለፊያ ኢሜል ያስገቡ...',
    recipientPhonePlaceholder: 'የአስቸኳይ ስልክ ቁጥር ያስገቡ...',
    systemAdminRole: 'የሲስተም አስተዳዳሪ',
    verifiedClearanceBadge: 'የተረጋገጠ ፈቃድ',
    inspectNotificationTooltip: 'ማንቂያውን ይመርምሩ',
    viewAllAlertsLabel: 'ሁሉንም የተቋም ማንቂያዎች እና የደህንነት መላኪያዎችን በማሳየት ላይ'
  }
};

interface DataContextType {
  patients: Patient[];
  doctors: MedicalDoctor[];
  hospitals: Hospital[];
  translators: MedicalTranslator[];
  appointments: Appointment[];
  diagnosticReports: DiagnosticReport[];
  students: Student[];
  instructors: Instructor[];
  courses: Course[];
  exams: Exam[];
  examResults: ExamResult[];
  attendance: AttendanceRecord[];
  behaviorRecords: BehaviorRecord[];
  transactions: Transaction[];
  accountingPeriods: AccountingPeriod[];
  faculties: Faculty[];
  rooms: Room[];
  shifts: Shift[];
  classes: SchoolClass[];
  systemUsers: SystemUser[];
  roleDefinitions: RoleDefinition[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  deletionRequests: DeletionRequest[];
  leaveRequests: LeaveRequest[];
  jobVacancies: JobVacancy[];
  staffAttendance: StaffAttendanceRecord[];
  activeUserShift: StaffAttendanceRecord | null;
  certificates: Certificate[];
  certificateTemplates: CertificateTemplate[];
  notes: UserNote[];
  financeSettings: FinanceSettings;
  isLandingPageEnabled: boolean;
  setLandingPageEnabled: (enabled: boolean) => void;
  universityInfo: UniversityInfo;
  setUniversityInfo: (info: UniversityInfo) => void;
  theme: AppTheme;
  userProfile: UserProfile;
  currentUser: SystemUser | null;
  isAuthenticated: boolean;
  isDatabaseReady: boolean;
  dbSyncProgress: number;
  dbSyncStage: string;
  dbSlowConnection: boolean;
  
  // Actions
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  canAccessTab: (pageId: string, tabId: string) => boolean;
  canAccessPage: (pageId: string) => boolean;
  canPerformAction: (pageId: string, tabId: string, action: 'read' | 'write' | 'update' | 'import' | 'export') => boolean;
  getTabPermissions: (pageId: string, tabId: string) => {
    read: boolean;
    write: boolean;
    update: boolean;
    import: boolean;
    export: boolean;
  };
  hasPower: (power: string) => boolean;
  logAction: (action: AuditLog['action'], entity: string, details: string, affectedNode?: string) => void;
  t: (key: string, params?: Record<string, string | number>) => string; // Translation function
  
  // Medical Entities CRUD
  addPatient: (p: Patient) => void;
  updatePatient: (p: Patient) => void;
  deletePatient: (id: string) => void;

  addDoctor: (d: MedicalDoctor) => void;
  updateDoctor: (d: MedicalDoctor) => void;
  deleteDoctor: (id: string) => void;

  addHospital: (h: Hospital) => void;
  updateHospital: (h: Hospital) => void;
  deleteHospital: (id: string) => void;

  addTranslator: (tr: MedicalTranslator) => void;
  updateTranslator: (tr: MedicalTranslator) => void;
  deleteTranslator: (id: string) => void;

  addAppointment: (a: Appointment) => void;
  updateAppointment: (a: Appointment) => void;
  deleteAppointment: (id: string) => void;

  addDiagnosticReport: (r: DiagnosticReport) => void;
  updateDiagnosticReport: (r: DiagnosticReport) => void;
  deleteDiagnosticReport: (id: string) => void;

  addStudent: (s: Student) => void;
  updateStudent: (s: Student) => void;
  deleteStudent: (id: string) => void;
  calculateStudentLevel: (student: Student) => { year: number; semester: number; monthsRemaining: number; maxYears: number; sPerYear: number; isAtLimit: boolean };

  addInstructor: (i: Instructor) => void;
  updateInstructor: (i: Instructor) => void;
  deleteInstructor: (id: string) => void;

  addCourse: (c: Course) => void;
  updateCourse: (c: Course) => void;
  deleteCourse: (id: string) => void;

  addExam: (e: Exam) => void;
  updateExam: (e: Exam) => void;
  deleteExam: (id: string) => void;

  addExamResult: (r: ExamResult) => void;
  updateExamResult: (r: ExamResult) => void;
  deleteExamResult: (id: string) => void;

  addAttendance: (a: AttendanceRecord) => void;
  updateAttendance: (a: AttendanceRecord) => void;
  deleteAttendance: (id: string) => void;

  addBehaviorRecord: (b: BehaviorRecord) => void;
  deleteBehaviorRecord: (id: string) => void;

  addTransaction: (t: Transaction) => void;
  deleteTransaction: (id: string) => void;
  closeAccountingPeriod: (params: { name: string, startDate: string, endDate: string, archive: boolean, link: boolean }) => void;
  updateFinanceSettings: (settings: FinanceSettings) => void;

  addFaculty: (f: Faculty) => void;
  updateFaculty: (f: Faculty) => void;
  deleteFaculty: (id: string) => void;

  addRoom: (r: Room) => void;
  updateRoom: (r: Room) => void;
  deleteRoom: (id: string) => void;

  addShift: (s: Shift) => void;
  updateShift: (s: Shift) => void;
  deleteShift: (id: string) => void;

  addClass: (c: SchoolClass) => void;
  updateClass: (c: SchoolClass) => void;
  deleteClass: (id: string) => void;
  calculateClassLevel: (cls: SchoolClass) => { year: number; semester: number; monthsRemaining: number; maxYears: number; sPerYear: number; isAtLimit: boolean };

  addSystemUser: (u: SystemUser) => void;
  updateSystemUser: (u: SystemUser) => void;
  deleteSystemUser: (id: string) => void;

  addRoleDefinition: (r: RoleDefinition) => void;
  updateRoleDefinition: (r: RoleDefinition) => void;
  deleteRoleDefinition: (id: string) => void;
  cloneRoleDefinition: (id: string) => void;

  addNotification: (n: Omit<Notification, 'id' | 'timestamp' | 'isRead'>) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;

  requestDeletion: (req: Omit<DeletionRequest, 'id' | 'timestamp' | 'status' | 'requestedBy'>) => void;
  approveDeletionRequest: (id: string) => void;
  rejectDeletionRequest: (id: string) => void;

  // HR Actions
  addLeaveRequest: (lr: LeaveRequest) => void;
  updateLeaveRequest: (lr: LeaveRequest) => void;
  deleteLeaveRequest: (id: string) => void;
  addJobVacancy: (jv: JobVacancy) => void;
  updateJobVacancy: (jv: JobVacancy) => void;
  deleteJobVacancy: (id: string) => void;
  addStaffAttendance: (sa: StaffAttendanceRecord) => void;
  updateStaffAttendance: (sa: StaffAttendanceRecord) => void;
  deleteStaffAttendance: (id: string) => void;
  startUserShift: (shiftName?: string, notes?: string) => StaffAttendanceRecord | null;
  endUserShift: (notes?: string) => StaffAttendanceRecord | null;

  // Credentials & Certificates Actions
  addCertificate: (cert: Certificate) => void;
  updateCertificate: (cert: Certificate) => void;
  deleteCertificate: (id: string) => void;
  revokeCertificate: (id: string, reason: string) => void;

  // Certificate Templates Actions
  addCertificateTemplate: (template: CertificateTemplate) => void;
  updateCertificateTemplate: (template: CertificateTemplate) => void;
  deleteCertificateTemplate: (id: string) => void;

  // User Notes & Reminders Actions
  addNote: (note: UserNote) => void;
  updateNote: (note: UserNote) => void;
  deleteNote: (id: string) => void;

  setThemeMode: (mode: 'light' | 'dark' | 'system') => void;
  setPrimaryColor: (color: string) => void;
  setSystemLanguage: (lang: AppTheme['language']) => void;
  updateUserProfile: (profile: UserProfile) => void;
}

// Helper to get or generate persistent Device Hardware MAC Identifier
export const getDeviceMacAddress = (seed?: string): string => {
  if (seed && seed.trim()) {
    let h = 0x811c9dc5;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    const b0 = 'F4';
    const b1 = Math.abs((h >> 24) & 0xff).toString(16).padStart(2, '0').toUpperCase();
    const b2 = Math.abs((h >> 16) & 0xff).toString(16).padStart(2, '0').toUpperCase();
    const b3 = Math.abs((h >> 8) & 0xff).toString(16).padStart(2, '0').toUpperCase();
    const b4 = Math.abs((h) & 0xff).toString(16).padStart(2, '0').toUpperCase();
    const b5 = Math.abs((h ^ 0x5a) & 0xff).toString(16).padStart(2, '0').toUpperCase();
    return `${b0}:${b1}:${b2}:${b3}:${b4}:${b5}`;
  }

  if (typeof window === 'undefined') return 'F4:D4:88:5A:19:2C';
  const cached = safeStorageGet('system_device_mac_address');
  if (cached && /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/.test(cached)) {
    return cached.toUpperCase();
  }

  // Generate hardware-fingerprinted realistic MAC address (6 octets)
  const bytes = new Uint8Array(6);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
    bytes[0] = (bytes[0] | 0x02) & 0xfe; // unicast & locally administered
  } else {
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const mac = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0').toUpperCase())
    .join(':');
  
  safeStorageSet('system_device_mac_address', mac);
  return mac;
};

// Deterministic Hardware MAC Address Resolver
// CRITICAL: A MAC address is tied to the physical device hardware (user workstation / phone),
// NEVER to individual transaction IDs, actions, or timestamps.
// This ensures that when a user uses their device, all their operations retain the exact same MAC!
export const resolveDeviceMacForLog = (
  log?: Partial<AuditLog> | null,
  currentClientMac?: string,
  currentUserId?: string,
  currentUsername?: string
): string => {
  if (!log) return getDeviceMacAddress();

  // If the log already has a valid MAC that isn't N/A, preserve it
  if (log.macAddress && log.macAddress !== 'N/A' && /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/.test(log.macAddress)) {
    return log.macAddress.toUpperCase();
  }

  const clientMac = currentClientMac || (typeof window !== 'undefined' ? (safeStorageGet('system_device_mac_address') || getDeviceMacAddress()) : 'F4:D4:88:5A:19:2C');

  // If this log belongs to the user currently operating this client device,
  // it is their device MAC!
  if (clientMac) {
    const isCurrentUser = 
      (currentUserId && log.userId && log.userId === currentUserId) ||
      (currentUsername && log.username && log.username === currentUsername);
    if (isCurrentUser) {
      return clientMac;
    }
  }

  // Stable seed strictly based on USER / ACTOR + DEVICE HARDWARE CATEGORY
  // Notice: Absolutely NO log.id, NO timestamp, NO action in seed!
  const actor = (log.userId || log.username || 'user').trim().toLowerCase();
  const deviceType = (log.device || 'desktop').toLowerCase().includes('mobile') ? 'mobile' : 'desktop';
  const seed = `${actor}:${deviceType}`;

  return getDeviceMacAddress(seed);
};

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { data: patients, add: addpatientsDb, update: updatepatientsDb, remove: removepatientsDb, isLoaded: patientsLoaded } = useFirestoreSync<Patient>('patients', INITIAL_PATIENTS, true);
  const { data: rawDoctors, add: adddoctorsDb, update: updatedoctorsDb, remove: removedoctorsDb, isLoaded: doctorsLoaded } = useFirestoreSync<MedicalDoctor>('doctors', INITIAL_DOCTORS, true);
  const purgedLegacyDoctorsRef = useRef<Set<string>>(new Set());
  const doctors = useMemo(
    () => rawDoctors.filter(d => d.id !== 'doc-1' && d.id !== 'doc-2' && d.id !== 'doc-3' && d.id !== 'doc-4'),
    [rawDoctors]
  );
  useEffect(() => {
    const legacyIds = new Set(['doc-1', 'doc-2', 'doc-3', 'doc-4']);
    const cached = readExistingLocalCacheArray<MedicalDoctor>('doctors');
    if (cached && cached.some(d => legacyIds.has(d.id))) {
      setCachedData('doctors', cached.filter(d => !legacyIds.has(d.id)));
    }
    if (!doctorsLoaded) return;
    rawDoctors.forEach(d => {
      if (legacyIds.has(d.id) && !purgedLegacyDoctorsRef.current.has(d.id)) {
        purgedLegacyDoctorsRef.current.add(d.id);
        removedoctorsDb(d.id);
      }
    });
  }, [doctorsLoaded, rawDoctors]);
  const { data: hospitals, add: addhospitalsDb, update: updatehospitalsDb, remove: removehospitalsDb, isLoaded: hospitalsLoaded } = useFirestoreSync<Hospital>('hospitals', INITIAL_HOSPITALS, true);
  const { data: translators, add: addtranslatorsDb, update: updatetranslatorsDb, remove: removetranslatorsDb, isLoaded: translatorsLoaded } = useFirestoreSync<MedicalTranslator>('translators', INITIAL_TRANSLATORS, true);
  const { data: rawAppointments, add: addappointmentsDb, update: updateappointmentsDb, remove: removeappointmentsDb, isLoaded: appointmentsLoaded } = useFirestoreSync<Appointment>('appointments', INITIAL_APPOINTMENTS, true);
  const purgedLegacyAppointmentsRef = useRef<Set<string>>(new Set());
  const appointments = useMemo(
    () => rawAppointments.filter(a => a.id !== 'apt-1' && a.id !== 'apt-2' && a.id !== 'apt-3'),
    [rawAppointments]
  );
  useEffect(() => {
    const legacyIds = new Set(['apt-1', 'apt-2', 'apt-3']);
    const cached = readExistingLocalCacheArray<Appointment>('appointments');
    if (cached && cached.some(a => legacyIds.has(a.id))) {
      setCachedData('appointments', cached.filter(a => !legacyIds.has(a.id)));
    }
    if (!appointmentsLoaded) return;
    rawAppointments.forEach(a => {
      if (legacyIds.has(a.id) && !purgedLegacyAppointmentsRef.current.has(a.id)) {
        purgedLegacyAppointmentsRef.current.add(a.id);
        removeappointmentsDb(a.id);
      }
    });
  }, [appointmentsLoaded, rawAppointments]);
  const { data: diagnosticReports, add: adddiagnosticReportsDb, update: updatediagnosticReportsDb, remove: removediagnosticReportsDb, isLoaded: diagnosticsLoaded } = useFirestoreSync<DiagnosticReport>('diagnosticReports', INITIAL_DIAGNOSTIC_REPORTS, true);

  const { data: students, add: addstudentsDb, update: updatestudentsDb, remove: removestudentsDb, setData: setStudents, isLoaded: studentsLoaded } = useFirestoreSync<Student>('students', INITIAL_STUDENTS, false, true);
  const { data: instructors, add: addinstructorsDb, update: updateinstructorsDb, remove: removeinstructorsDb, setData: setInstructors, isLoaded: instructorsLoaded } = useFirestoreSync<Instructor>('employees', INITIAL_INSTRUCTORS, true, false, 'instructors');
  const { data: courses, add: addcoursesDb, update: updatecoursesDb, remove: removecoursesDb, setData: setCourses, isLoaded: coursesLoaded } = useFirestoreSync<Course>('courses', INITIAL_COURSES, false, true);
  const { data: exams, add: addexamsDb, update: updateexamsDb, remove: removeexamsDb, setData: setExams } = useFirestoreSync<Exam>('exams', INITIAL_EXAMS, false, true);
  const { data: examResults, add: addexamResultsDb, update: updateexamResultsDb, remove: removeexamResultsDb, setData: setExamResults } = useFirestoreSync<ExamResult>('examResults', INITIAL_EXAM_RESULTS, false, true);
  const { data: attendance, add: addattendanceDb, update: updateattendanceDb, remove: removeattendanceDb, setData: setAttendance } = useFirestoreSync<AttendanceRecord>('attendance', INITIAL_ATTENDANCE, false, true);
  const { data: behaviorRecords, add: addbehaviorRecordsDb, update: updatebehaviorRecordsDb, remove: removebehaviorRecordsDb, setData: setBehaviorRecords } = useFirestoreSync<BehaviorRecord>('behaviorRecords', INITIAL_BEHAVIOR_RECORDS);
  
  const { data: transactions, add: addtransactionsDb, update: updatetransactionsDb, remove: removetransactionsDb, setData: setTransactions } = useFirestoreSync<any>('transactions', INITIAL_TRANSACTIONS);

  const { data: accountingPeriods, add: addaccountingPeriodsDb, update: updateaccountingPeriodsDb, remove: removeaccountingPeriodsDb, setData: setAccountingPeriods } = useFirestoreSync<any>('accountingPeriods', []);

  const { data: systemPrefs, update: setSystemPrefs, isLoaded: systemPrefsLoaded } = useFirestoreSingleton<{isLandingPageEnabled: boolean}>('settings/system', { isLandingPageEnabled: true });
  const isLandingPageEnabled = systemPrefs?.isLandingPageEnabled ?? true;
  const setIsLandingPageEnabled = (enabled: boolean) => setSystemPrefs({ isLandingPageEnabled: enabled });

  const { data: rawUniversityInfo, update: setUniversityInfo, isLoaded: universityLoaded } = useFirestoreSingleton<UniversityInfo>('settings/university', {
    name: 'Medi-Bridge Enterprise',
    nameEn: 'Medi-Bridge Enterprise Hospital & Facilitation',
    nameSo: 'Xarunta Caafimaadka & Adeegga Bukaanka Medi-Bridge',
    nameAr: 'مركز ميدي-بريدج للرعاية الطبية والتنسيق العلاجي',
    email: 'clinical@medibridge.health',
    phone: '+252 61 500 8899',
    address: 'Km4 Medical District, Hodan, Mogadishu',
    website: 'www.medibridge.health',
    logoUrl: '',
    headerText: 'Official Clinical & Diagnostic Dossier',
    footerText: 'This medical record is confidential PHI and verified by the Medi-Bridge Medical Board.'
  });

  // Automatically sanitize any stale legacy university/school fields in universityInfo
  const universityInfo = useMemo<UniversityInfo>(() => {
    const isStale = (val?: string) => !val || val.toLowerCase().includes('edubahsan') || val.toLowerCase().includes('university');
    return {
      ...rawUniversityInfo,
      name: isStale(rawUniversityInfo?.name) ? 'Medi-Bridge Enterprise' : rawUniversityInfo.name,
      nameEn: isStale(rawUniversityInfo?.nameEn) ? 'Medi-Bridge Enterprise Hospital' : rawUniversityInfo.nameEn,
      nameSo: isStale(rawUniversityInfo?.nameSo) ? 'Xarunta Caafimaadka Medi-Bridge' : rawUniversityInfo.nameSo,
      nameAr: (!rawUniversityInfo?.nameAr || rawUniversityInfo.nameAr.includes('إيدوباحساني') || rawUniversityInfo.nameAr.includes('جامعة')) ? 'مركز ميدي-بريدج للرعاية الطبية' : rawUniversityInfo.nameAr,
      email: isStale(rawUniversityInfo?.email) ? 'clinical@medibridge.health' : rawUniversityInfo.email,
      website: isStale(rawUniversityInfo?.website) ? 'www.medibridge.health' : rawUniversityInfo.website,
      address: isStale(rawUniversityInfo?.address) ? 'Km4 Medical District, Hodan, Mogadishu' : rawUniversityInfo.address,
      headerText: (!rawUniversityInfo?.headerText || rawUniversityInfo.headerText.toLowerCase().includes('registrar')) ? 'Directorate of Clinical Services & International Referrals' : rawUniversityInfo.headerText,
      footerText: (!rawUniversityInfo?.footerText || rawUniversityInfo.footerText.toLowerCase().includes('university')) ? 'This medical record is confidential PHI and verified by the Medi-Bridge Medical Board.' : rawUniversityInfo.footerText,
    };
  }, [rawUniversityInfo]);

  const DEFAULT_INCOME_CATEGORIES: IncomeCategoryConfig[] = [
    { id: 'inc-cat-consultation', name: 'Consultation & Referral', defaultAmount: 150, isActive: true },
    { id: 'inc-cat-diagnostic', name: 'Diagnostic & Lab', defaultAmount: 120, isActive: true },
    { id: 'inc-cat-intl', name: 'International Referral', defaultAmount: 450, isActive: true },
    { id: 'inc-cat-translation', name: 'Medical Translation', defaultAmount: 80, isActive: true },
    { id: 'inc-cat-carepkg', name: 'Patient Care Package', defaultAmount: 300, isActive: true },
    { id: 'inc-cat-services', name: 'Services', defaultAmount: 100, isActive: true },
    { id: 'inc-cat-other', name: 'Other', defaultAmount: 0, isActive: true },
  ];

  const { data: rawFinanceSettings, update: setFinanceSettings } = useFirestoreSingleton<FinanceSettings>('settings/finance', {
    currencySymbol: '$',
    currencyCode: 'USD',
    schoolName: 'Medi-Bridge Medical Facilitation & Hospital',
    taxName: 'VAT',
    taxRate: 0,
    receiptFooter: 'Thank you for choosing Medi-Bridge Enterprise. Keep this clinical invoice for insurance or referral records.',
    contactPhone: '+252 61 500 8899',
    contactEmail: 'billing@medibridge.health',
    paymentIntegrations: [],
    incomeCategories: DEFAULT_INCOME_CATEGORIES,
    incomeCategoriesConfigured: false
  });

  const financeSettings = useMemo<FinanceSettings>(() => {
    const isStaleSchool = !rawFinanceSettings?.schoolName || rawFinanceSettings.schoolName.toLowerCase().includes('edubahsan') || rawFinanceSettings.schoolName.toLowerCase().includes('university');
    const defaultIntegrations = [
      { id: 'gw-cash', providerName: 'Cash', type: 'Other' as const, accountName: 'Main Clinical Cash Desk', accountNumber: 'DESK-01', status: 'Active' as const },
      { id: 'gw-zaad', providerName: 'Zaad', type: 'Mobile Money' as const, accountName: 'Medi-Bridge Zaad Merchant', accountNumber: '440219', status: 'Active' as const },
      { id: 'gw-edahab', providerName: 'e-Dahab', type: 'Mobile Money' as const, accountName: 'Medi-Bridge e-Dahab Pay', accountNumber: '620815', status: 'Active' as const },
      { id: 'gw-mpesa', providerName: 'M-Pesa', type: 'Mobile Money' as const, accountName: 'Medi-Bridge M-Pesa Till', accountNumber: '529104', status: 'Active' as const },
      { id: 'gw-bank', providerName: 'Bank Transfer', type: 'Bank' as const, accountName: 'Medi-Bridge Clinical Clearing', accountNumber: 'IBAN-MB-994021', status: 'Active' as const },
      { id: 'gw-card', providerName: 'Credit Card', type: 'Card' as const, accountName: 'Visa / MasterCard POS', accountNumber: 'MERCH-MB-01', status: 'Active' as const },
      { id: 'gw-cheque', providerName: 'Cheque', type: 'Bank' as const, accountName: 'Corporate Clearing Cheque', accountNumber: 'CHQ-01', status: 'Active' as const }
    ];
    const hasIntegrations = Array.isArray(rawFinanceSettings?.paymentIntegrations) && rawFinanceSettings.paymentIntegrations.length > 0;
    const hasConfiguredIncomeCategories =
      Boolean(rawFinanceSettings?.incomeCategoriesConfigured) ||
      (Array.isArray(rawFinanceSettings?.incomeCategories) && rawFinanceSettings.incomeCategories.length > 0);
    return {
      ...rawFinanceSettings,
      currencySymbol: rawFinanceSettings?.currencySymbol || '$',
      currencyCode: rawFinanceSettings?.currencyCode || 'USD',
      taxName: rawFinanceSettings?.taxName || 'VAT',
      taxRate: Number(rawFinanceSettings?.taxRate) || 0,
      schoolName: isStaleSchool ? 'Medi-Bridge Medical Facilitation & Hospital' : rawFinanceSettings.schoolName,
      contactEmail: (!rawFinanceSettings?.contactEmail || rawFinanceSettings.contactEmail.toLowerCase().includes('university')) ? 'billing@medibridge.health' : rawFinanceSettings.contactEmail,
      paymentIntegrations: hasIntegrations ? rawFinanceSettings.paymentIntegrations : defaultIntegrations,
      incomeCategories: hasConfiguredIncomeCategories
        ? (rawFinanceSettings?.incomeCategories || [])
        : DEFAULT_INCOME_CATEGORIES,
    };
  }, [rawFinanceSettings]);

  const { data: faculties, add: addfacultiesDb, update: updatefacultiesDb, remove: removefacultiesDb, setData: setFaculties, isLoaded: facultiesLoaded } = useFirestoreSync<Faculty>('faculties', INITIAL_FACULTIES, false, true);
  const { data: rooms, add: addroomsDb, update: updateroomsDb, remove: removeroomsDb, setData: setRooms } = useFirestoreSync<Room>('rooms', INITIAL_ROOMS, false, true);
  const { data: shifts, add: addshiftsDb, update: updateshiftsDb, remove: removeshiftsDb, setData: setShifts } = useFirestoreSync<Shift>('shifts', INITIAL_SHIFTS, false, true);
  const { data: classes, add: addclassesDb, update: updateclassesDb, remove: removeclassesDb, setData: setClasses } = useFirestoreSync<SchoolClass>('classes', INITIAL_CLASSES, false, true);
  const { data: systemUsers, add: addsystemUsersDb, update: updatesystemUsersDb, remove: removesystemUsersDb, setData: setSystemUsers, isLoaded: systemUsersLoaded } = useFirestoreSync<any>('systemUsers', INITIAL_SYSTEM_USERS, true);
  
  const [isDatabaseReady, setIsDatabaseReady] = useState(false);
  const [dbSyncProgress, setDbSyncProgress] = useState(15);
  const [dbSyncStage, setDbSyncStage] = useState('Xiriirinta database-ka caafimaadka Medi-Bridge...');
  const [dbSlowConnection, setDbSlowConnection] = useState(false);

  // Monitor real Firestore collections completion
  useEffect(() => {
    const tracked = [
      { name: 'Bukaannada', loaded: patientsLoaded },
      { name: 'Dhakhaatiirta', loaded: doctorsLoaded },
      { name: 'Cisbitaallada', loaded: hospitalsLoaded },
      { name: 'Turjubaannada', loaded: translatorsLoaded },
      { name: 'Ballamaha', loaded: appointmentsLoaded },
      { name: 'Baadhitaanada', loaded: diagnosticsLoaded },
      { name: 'Shaqaalaha HR', loaded: instructorsLoaded },
      { name: 'Isticmaaleyaasha', loaded: systemUsersLoaded },
      { name: 'Habeynta Xarunta', loaded: universityLoaded },
      { name: 'Habeynta Nidaamka', loaded: systemPrefsLoaded },
    ];

    const completed = tracked.filter(t => t.loaded).length;
    const total = tracked.length;

    // Progress moves dynamically as Firestore collections finish over the network (strictly monotonic)
    const calculated = Math.min(100, Math.round(15 + (completed / total) * 85));
    setDbSyncProgress(prev => Math.max(prev, calculated));

    if (completed === 0) {
      setDbSyncStage('Isku-xirka Cloud Database-ka Caafimaadka & Furayaasha Amniga PHI...');
    } else if (completed < 4) {
      setDbSyncStage('Midaynta Diiwaannada Bukaannada, Dhakhaatiirta & Jawaabaha Shaybaarka...');
    } else if (completed < total) {
      setDbSyncStage('Xaqiijinta Borotokooyinka Amniga & Xuquuqaha Caafimaadka (RBAC)...');
    } else {
      setDbSyncStage('Dhammaan Nidaamyada Caafimaadka Waa Diyaar · Medi-Bridge Active');
      setIsDatabaseReady(true);
    }
  }, [patientsLoaded, doctorsLoaded, hospitalsLoaded, translatorsLoaded, appointmentsLoaded, diagnosticsLoaded, instructorsLoaded, systemUsersLoaded, universityLoaded, systemPrefsLoaded]);

  // If slow internet detected, update status, and guarantee fallback if offline
  useEffect(() => {
    const slowTimer = setTimeout(() => {
      if (!isDatabaseReady) {
        setDbSlowConnection(true);
        setDbSyncStage('Xidhiidhka shabakadda ayaa culus, nidaamku wuxuu si toos ah u xaqiijinayaa xogta...');
      }
    }, 3500);

    // Fail-safe ceiling (12 seconds) so user isn't stuck forever if totally offline
    const failSafeTimer = setTimeout(() => {
      setIsDatabaseReady(true);
      setDbSyncProgress(100);
      setDbSyncStage('Dhammaan Nidaamyada Waa Diyaar (Resilient Offline Mode)...');
    }, 12000);

    return () => {
      clearTimeout(slowTimer);
      clearTimeout(failSafeTimer);
    };
  }, [isDatabaseReady]);
  const { data: roleDefinitions, add: addroleDefinitionsDb, update: updateroleDefinitionsDb, remove: removeroleDefinitionsDb, setData: setRoleDefinitions } = useFirestoreSync<any>('roleDefinitions', INITIAL_ROLE_DEFINITIONS);
  const { data: auditLogs, add: addauditLogsDb, update: updateauditLogsDb, remove: removeauditLogsDb, setData: setAuditLogs } = useFirestoreSync<any>('auditLogs', INITIAL_AUDIT_LOGS);
  
  const { data: notifications, add: addnotificationsDb, update: updatenotificationsDb, remove: removenotificationsDb, setData: setNotifications } = useFirestoreSync<any>('notifications', [
      { id: '1', title: 'Medi-Bridge Clinical Gateway Active', message: 'Welcome to Medi-Bridge Enterprise Medical Facilitation & Hospital Management System.', type: 'info', timestamp: new Date().toLocaleString(), createdAt: Date.now(), isRead: false },
    ], true);

  // HR State
  const { data: leaveRequests, add: addleaveRequestsDb, update: updateleaveRequestsDb, remove: removeleaveRequestsDb, setData: setLeaveRequests } = useFirestoreSync<any>('leaveRequests', INITIAL_LEAVE_REQUESTS);

  const { data: jobVacancies, add: addjobVacanciesDb, update: updatejobVacanciesDb, remove: removejobVacanciesDb, setData: setJobVacancies } = useFirestoreSync<any>('jobVacancies', INITIAL_JOB_VACANCIES);
  const { data: rawStaffAttendance, add: addstaffAttendanceDb, update: updatestaffAttendanceDb, remove: removestaffAttendanceDb, isLoaded: staffAttendanceLoaded } = useFirestoreSync<StaffAttendanceRecord>('staffAttendance', INITIAL_STAFF_ATTENDANCE, true);
  const purgedLegacyAttendanceRef = useRef<Set<string>>(new Set());

  const registeredStaffKeys = useMemo(() => {
    const idSet = new Set<string>();
    const nameSet = new Set<string>();

    (instructors || []).forEach(emp => {
      if (emp.id) idSet.add(emp.id);
      const full = `${emp.firstName || ''} ${emp.lastName || ''}`.trim().toLowerCase();
      const disp = [emp.title, emp.firstName, emp.middleName, emp.lastName].filter(Boolean).join(' ').trim().toLowerCase();
      if (full) nameSet.add(full);
      if (disp) nameSet.add(disp);
    });
    (systemUsers || []).forEach((u: any) => {
      if (u.id) idSet.add(u.id);
      const full = (u.fullName || '').trim().toLowerCase();
      if (full) nameSet.add(full);
    });
    (doctors || []).forEach(d => {
      if (d.id) idSet.add(d.id);
      const full = `${d.firstName || ''} ${d.lastName || ''}`.trim().toLowerCase();
      const disp = [d.title, d.firstName, d.lastName].filter(Boolean).join(' ').trim().toLowerCase();
      if (full) nameSet.add(full);
      if (disp) nameSet.add(disp);
    });
    (translators || []).forEach(trItem => {
      if (trItem.id) idSet.add(trItem.id);
      const full = `${trItem.firstName || ''} ${trItem.lastName || ''}`.trim().toLowerCase();
      const disp = [trItem.title, trItem.firstName, trItem.lastName].filter(Boolean).join(' ').trim().toLowerCase();
      if (full) nameSet.add(full);
      if (disp) nameSet.add(disp);
    });

    return { idSet, nameSet };
  }, [instructors, systemUsers, doctors, translators]);

  const isRecordInRegistry = useCallback((r: StaffAttendanceRecord): boolean => {
    if (r.staffId && registeredStaffKeys.idSet.has(r.staffId)) return true;
    if (r.userId && registeredStaffKeys.idSet.has(r.userId)) return true;
    const rName = (r.staffName || '').trim().toLowerCase();
    return Boolean(rName && registeredStaffKeys.nameSet.has(rName));
  }, [registeredStaffKeys]);

  const allStaffRegistriesLoaded = Boolean(
    instructorsLoaded &&
    systemUsersLoaded &&
    doctorsLoaded &&
    translatorsLoaded &&
    (instructors.length > 0 || systemUsers.length > 0 || doctors.length > 0 || translators.length > 0)
  );

  const staffAttendance = useMemo(() => {
    const legacyIds = new Set(['att-staff-1', 'att-staff-2', 'att-staff-3', 'att-staff-4']);
    return rawStaffAttendance.filter(r => {
      if (legacyIds.has(r.id)) return false;
      if (registeredStaffKeys.idSet.size > 0 || registeredStaffKeys.nameSet.size > 0) {
        return isRecordInRegistry(r);
      }
      return false;
    });
  }, [rawStaffAttendance, registeredStaffKeys, isRecordInRegistry]);

  useEffect(() => {
    const legacyIds = new Set(['att-staff-1', 'att-staff-2', 'att-staff-3', 'att-staff-4']);
    const cached = readExistingLocalCacheArray<StaffAttendanceRecord>('staffAttendance');
    if (cached && cached.some(r => legacyIds.has(r.id) || (allStaffRegistriesLoaded && !isRecordInRegistry(r)))) {
      setCachedData(
        'staffAttendance',
        cached.filter(r => !legacyIds.has(r.id) && (!allStaffRegistriesLoaded || isRecordInRegistry(r)))
      );
    }
    if (!staffAttendanceLoaded) return;
    rawStaffAttendance.forEach(r => {
      const isOrphan = allStaffRegistriesLoaded && !isRecordInRegistry(r);
      if ((legacyIds.has(r.id) || isOrphan) && !purgedLegacyAttendanceRef.current.has(r.id)) {
        purgedLegacyAttendanceRef.current.add(r.id);
        removestaffAttendanceDb(r.id);
      }
    });
  }, [staffAttendanceLoaded, rawStaffAttendance, allStaffRegistriesLoaded, isRecordInRegistry]);
  const { data: deletionRequests, add: adddeletionRequestsDb, update: updatedeletionRequestsDb, remove: removedeletionRequestsDb, setData: setDeletionRequests } = useFirestoreSync<any>('deletionRequests', [], true);
  const { data: certificates, add: addCertificateDb, update: updateCertificateDb, remove: removeCertificateDb, setData: setCertificates } = useFirestoreSync<Certificate>('certificates', INITIAL_CERTIFICATES, false, true);
  const { data: certificateTemplates, add: addCertificateTemplateDb, update: updateCertificateTemplateDb, remove: removeCertificateTemplateDb, setData: setCertificateTemplates } = useFirestoreSync<CertificateTemplate>('certificateTemplates', INITIAL_CERTIFICATE_TEMPLATES, false, true);
  const { data: notes, add: addnotesDb, update: updatenotesDb, remove: removenotesDb } = useFirestoreSync<UserNote>('notes', [], true);

  // User Profile is strictly scoped to the active session user (currentUser),
  // NEVER shared globally across different users via Firestore singleton!
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(() => {
    const saved = safeStorageGet('current_user');
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      if (parsed?.avatarUrl && parsed.avatarUrl.includes('picsum.photos')) {
        parsed.avatarUrl = '';
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return safeStorageGet('auth_session') === 'true';
  });

  // User-scoped Theme & Preferences helper (Individual user preferences, NOT global singleton)
  const getUserThemePreferences = useCallback((user: SystemUser | null): AppTheme => {
    const userId = user?.id || user?.username;
    if (userId) {
      const userPref = user?.preferences;
      let localUserPref: Partial<AppTheme> = {};
      try {
        const raw = safeStorageGet(`user_pref_${userId}`);
        if (raw) localUserPref = JSON.parse(raw);
      } catch {}

      return {
        mode: userPref?.mode || localUserPref.mode || (safeStorageGet(`theme_mode_${userId}`) as any) || 'system',
        primaryColor: userPref?.primaryColor || localUserPref.primaryColor || safeStorageGet(`theme_color_${userId}`) || COLOR_PRESETS[0].color,
        language: userPref?.language || localUserPref.language || (safeStorageGet(`theme_lang_${userId}`) as any) || 'en',
      };
    }

    // Guest / Pre-login / Device fallback
    const guestMode = (safeStorageGet('guest_theme_mode') || safeStorageGet('theme_mode')) as any;
    const guestColor = safeStorageGet('guest_theme_primary_color') || safeStorageGet('theme_primary_color');
    const guestLang = (safeStorageGet('guest_app_language') || safeStorageGet('app_language')) as any;

    return {
      mode: guestMode || 'system',
      primaryColor: guestColor || COLOR_PRESETS[0].color,
      language: guestLang || 'en',
    };
  }, []);

  // Theme state is strictly personal to the active user (or local guest device)
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const savedUserRaw = safeStorageGet('current_user');
      const initialUser = savedUserRaw ? JSON.parse(savedUserRaw) : null;
      return getUserThemePreferences(initialUser);
    } catch {
      return { mode: 'system', primaryColor: COLOR_PRESETS[0].color, language: 'en' };
    }
  });

  // Synchronize theme when currentUser changes or logs in/out
  useEffect(() => {
    const freshPrefs = getUserThemePreferences(currentUser);
    setTheme(freshPrefs);
  }, [currentUser?.id, currentUser?.preferences?.mode, currentUser?.preferences?.primaryColor, currentUser?.preferences?.language, getUserThemePreferences]);

  const userProfile = useMemo<UserProfile>(() => {
    if (!currentUser) {
      return {
        name: 'Dr. Liban Farah',
        role: 'Admin',
        email: 'admin@medibridge.health',
        avatarUrl: ''
      };
    }
    const cleanEmail = (!currentUser.email || currentUser.email.toLowerCase().includes('university')) ? 'admin@medibridge.health' : currentUser.email;
    const cleanName = (!currentUser.fullName || currentUser.fullName.toLowerCase().includes('university')) 
      ? 'Dr. Liban Farah' 
      : currentUser.fullName.replace(/\s*\([^)]*\)\s*$/, '');
    return {
      name: cleanName || currentUser.username,
      role: currentUser.role || 'Admin',
      email: cleanEmail,
      avatarUrl: (currentUser.avatarUrl && !currentUser.avatarUrl.includes('picsum.photos')) ? currentUser.avatarUrl : ''
    };
  }, [currentUser]);

  // Keep active session user in sync with updates to their personal record in Firestore systemUsers
  useEffect(() => {
    if (currentUser?.id && systemUsers.length > 0) {
      const freshUser = systemUsers.find(u => u.id === currentUser.id);
      if (freshUser) {
        if (
          freshUser.fullName !== currentUser.fullName ||
          freshUser.email !== currentUser.email ||
          freshUser.role !== currentUser.role ||
          freshUser.avatarUrl !== currentUser.avatarUrl ||
          freshUser.status !== currentUser.status ||
          freshUser.assignedFacultyId !== currentUser.assignedFacultyId ||
          freshUser.assignedTranslatorId !== currentUser.assignedTranslatorId ||
          JSON.stringify(freshUser.preferences) !== JSON.stringify(currentUser.preferences)
        ) {
          setCurrentUser(freshUser);
          safeStorageSet('current_user', JSON.stringify(freshUser));
        }
      }
    }
  }, [systemUsers, currentUser?.id]);

  // Stable Device MAC and Client IP Address
  const deviceMac = useRef<string>(getDeviceMacAddress());
  const sessionIp = useRef<string>(safeStorageGet('system_cached_ip') || ('192.168.1.' + Math.floor(Math.random() * 253 + 2)));

  // Asynchronously resolve external public client IP
  useEffect(() => {
    let active = true;
    fetch('https://api.ipify.org?format=json')
      .then(res => res.json())
      .then(data => {
        if (active && data?.ip) {
          sessionIp.current = data.ip;
          safeStorageSet('system_cached_ip', data.ip);
        }
      })
      .catch(() => {
        // Keep fallback IP if offline or blocked
      });
    return () => { active = false; };
  }, []);

  // Normalize audit logs so that every single record has a stable, fixed MAC Address per device station
  const normalizedAuditLogs = useMemo<AuditLog[]>(() => {
    return auditLogs.map(log => ({
      ...log,
      macAddress: resolveDeviceMacForLog(log, deviceMac.current, currentUser?.id, currentUser?.username)
    }));
  }, [auditLogs, currentUser]);

  // Track failed login attempts in memory
  const failedLoginAttempts = useRef<Record<string, number>>({});

  // Purge unused legacy duplicate localStorage mirrors once on mount to keep mobile Safari/PWA well under its 5MB quota
  useEffect(() => {
    LEGACY_DUPLICATE_STORAGE_KEYS.forEach(safeStorageRemove);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    
    const applyTheme = () => {
      const mode = theme.mode || 'system';
      const isSystemDark = !!mediaQuery?.matches;
      
      if (mode === 'dark') {
        root.classList.add('dark');
      } else if (mode === 'light') {
        root.classList.remove('dark');
      } else {
        // 'system' mode: strictly matches system appearance
        if (isSystemDark) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
      }
    };
    
    applyTheme();
    
    // Add real-time listener for system theme changes
    const handleChange = () => { 
      const mode = theme.mode || 'system';
      if (mode === 'system') {
        applyTheme(); 
      }
    };

    if (mediaQuery) {
      try {
        mediaQuery.addEventListener('change', handleChange);
      } catch {
        try {
          mediaQuery.addListener(handleChange);
        } catch {}
      }
    }

    const primary = theme.primaryColor || '#1e40af';
    try {
      localStorage.setItem('theme_primary_color', primary);
    } catch {}

    // Calculate variations for dynamic styling
    const cleanHex = primary.replace('#', '');
    let r = 30, g = 64, b = 175;
    if (cleanHex.length === 6) {
      r = parseInt(cleanHex.substring(0, 2), 16);
      g = parseInt(cleanHex.substring(2, 4), 16);
      b = parseInt(cleanHex.substring(4, 6), 16);
    } else if (cleanHex.length === 3) {
      r = parseInt(cleanHex[0] + cleanHex[0], 16);
      g = parseInt(cleanHex[1] + cleanHex[1], 16);
      b = parseInt(cleanHex[2] + cleanHex[2], 16);
    }
    const darkR = Math.max(0, Math.floor(r * 0.8));
    const darkG = Math.max(0, Math.floor(g * 0.8));
    const darkB = Math.max(0, Math.floor(b * 0.8));
    const darkHex = `#${darkR.toString(16).padStart(2, '0')}${darkG.toString(16).padStart(2, '0')}${darkB.toString(16).padStart(2, '0')}`;

    root.style.setProperty('--color-primary', primary);
    root.style.setProperty('--color-primary-rgb', `${r}, ${g}, ${b}`);
    root.style.setProperty('--color-primary-hover', darkHex);
    root.style.setProperty('--color-primary-dark', darkHex);
    root.style.setProperty('--color-primary-glow', `rgba(${r}, ${g}, ${b}, 0.35)`);
    root.style.setProperty('--color-primary-50', `rgba(${r}, ${g}, ${b}, 0.08)`);
    root.style.setProperty('--color-primary-100', `rgba(${r}, ${g}, ${b}, 0.16)`);
    
    // Handle RTL for Arabic
    if (theme.language === 'ar') {
      root.setAttribute('dir', 'rtl');
      root.classList.add('font-arabic'); 
    } else {
      root.setAttribute('dir', 'ltr');
      root.classList.remove('font-arabic');
    }

    return () => {
      if (mediaQuery) {
        try {
          mediaQuery.removeEventListener('change', handleChange);
        } catch {
          try {
            mediaQuery.removeListener(handleChange);
          } catch {}
        }
      }
    };
  }, [theme]);

  // --- LOGGING MIDDLEWARE FUNCTION ---
  const logAction = useCallback((action: AuditLog['action'], entity: string, details: string, affectedNode?: string, status?: 'Success' | 'Failed' | 'Warning' | 'Flagged') => {
    if (!currentUser && action !== 'SECURITY_EVENT' && action !== 'ACCOUNT_LOCK') return;

    const resolvedStatus: 'Success' | 'Failed' | 'Warning' | 'Flagged' = status || (
      action === 'SECURITY_EVENT' ? 'Failed' :
      action === 'ACCOUNT_LOCK' ? 'Warning' :
      action === 'DELETE' ? 'Flagged' :
      action === 'PERMISSION_CHANGE' ? 'Warning' :
      'Success'
    );

    const newLog: AuditLog = {
      id: safeRandomUUID(),
      userId: currentUser?.id || 'SYSTEM_GUEST',
      username: currentUser?.username || 'ANONYMOUS',
      action,
      entity,
      details,
      affectedNode: affectedNode || 'System Core',
      timestamp: new Date().toLocaleString(),
      ipAddress: sessionIp.current,
      macAddress: deviceMac.current,
      device: navigator.userAgent.indexOf('Mobile') > -1 ? 'Mobile Interface' : 'Desktop Console',
      status: resolvedStatus
    };
    addauditLogsDb(newLog); 
  }, [currentUser]);

  // Translation Function
  const t = useCallback((key: string, params?: Record<string, string | number>): string => {
    const lang = theme.language || 'en';
    const dict = ((TRANSLATIONS as Record<string, Record<string, string>>)[lang] || TRANSLATIONS['en']) as Record<string, string>;
    let str = dict[key] || TRANSLATIONS['en'][key as keyof typeof TRANSLATIONS['en']] || key;
    if (params) {
      Object.entries(params).forEach(([paramKey, paramVal]) => {
        str = str.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramVal));
      });
    }
    return str;
  }, [theme.language]);

  const login = async (username: string, password: string) => {
    await new Promise(r => setTimeout(r, 100));
    const targetUser = systemUsers.find(u => u.username === username);

    if (targetUser) {
      if (targetUser.status === 'Locked') {
        const lockedLog: AuditLog = {
          id: safeRandomUUID(),
          userId: targetUser.id,
          username: targetUser.username,
          action: 'SECURITY_EVENT',
          entity: 'Authentication',
          details: `Login blocked: Account ${username} is locked.`,
          timestamp: new Date().toLocaleString(),
          ipAddress: sessionIp.current,
          macAddress: deviceMac.current,
          device: 'Browser',
          status: 'Failed'
        };
        addauditLogsDb(lockedLog);
        return false;
      }

      if (targetUser.password === password) {
        // Success: Reset failures
        failedLoginAttempts.current[username] = 0;

        if (targetUser.status === 'Disabled') {
           logAction('SECURITY_EVENT', 'Authentication', `Login blocked: Account ${username} is disabled.`, 'System -> Security', 'Failed');
           return false;
        }

        setIsAuthenticated(true);
        setCurrentUser(targetUser);
        safeStorageSet('auth_session', 'true');
        safeStorageSet('current_user', JSON.stringify(targetUser));
        
        // Immediately load and apply this user's personal theme preferences
        const userPrefs = getUserThemePreferences(targetUser);
        setTheme(userPrefs);
        
        // Use timeout to ensure logAction sees updated state or pass params directly
        // We will call logAction explicitly here without relying on currentUser state being updated immediately in closure
        const successLog: AuditLog = {
            id: safeRandomUUID(),
            userId: targetUser.id,
            username: targetUser.username,
            action: 'LOGIN',
            entity: 'System',
            details: `${targetUser.fullName} authenticated successfully.`,
            timestamp: new Date().toLocaleString(),
            ipAddress: sessionIp.current,
            macAddress: deviceMac.current,
            device: 'Browser',
            affectedNode: 'Auth Gateway',
            status: 'Success'
        };
        addauditLogsDb(successLog);
        
        return true;
      } else {
        // Wrong Password
        const currentFails = (failedLoginAttempts.current[username] || 0) + 1;
        failedLoginAttempts.current[username] = currentFails;

        if (currentFails >= 5) {
           // Lock Account
           const updatedUser = { ...targetUser, status: 'Locked' as const };
           setSystemUsers(prev => prev.map(u => u.id === targetUser.id ? updatedUser : u));
           
           const lockLog: AuditLog = {
              id: safeRandomUUID(),
              userId: targetUser.id,
              username: targetUser.username,
              action: 'ACCOUNT_LOCK',
              entity: 'Security Bot',
              details: `Account locked after 5 failed attempts: ${username}`,
              timestamp: new Date().toLocaleString(),
              ipAddress: sessionIp.current,
              macAddress: deviceMac.current,
              device: 'Browser',
              status: 'Warning'
           };
           addauditLogsDb(lockLog);
        } else {
           // Log Failure
           const failLog: AuditLog = {
              id: safeRandomUUID(),
              userId: targetUser.id,
              username: targetUser.username,
              action: 'SECURITY_EVENT',
              entity: 'Authentication',
              details: `Failed login attempt ${currentFails}/5 for user: ${username}`,
              timestamp: new Date().toLocaleString(),
              ipAddress: sessionIp.current,
              macAddress: deviceMac.current,
              device: 'Browser',
              status: 'Failed'
           };
           addauditLogsDb(failLog);
        }
        return false;
      }
    } else {
        const anonLog: AuditLog = {
            id: safeRandomUUID(),
            userId: 'ANONYMOUS',
            username: username,
            action: 'SECURITY_EVENT',
            entity: 'Authentication',
            details: `Failed login attempt for unknown user: ${username}`,
            timestamp: new Date().toLocaleString(),
            ipAddress: sessionIp.current,
            macAddress: deviceMac.current,
            device: 'Browser',
            status: 'Failed'
        };
        addauditLogsDb(anonLog);
    }
    return false;
  };

  const logout = () => {
    // Middleware Call for Logout
    if (currentUser) logAction('LOGOUT', 'System', `${currentUser.fullName} disconnected.`);
    setIsAuthenticated(false);
    setCurrentUser(null);
    safeStorageRemove('auth_session');
    safeStorageRemove('current_user');

    // Immediately restore guest / device theme preferences
    const guestPrefs = getUserThemePreferences(null);
    setTheme(guestPrefs);
  };

  const canAccessTab = useCallback((pageId: string, tabId: string): boolean => {
    if (!currentUser) return false;
    const role = roleDefinitions.find(r => r.name === currentUser.role) || INITIAL_ROLE_DEFINITIONS.find(r => r.name === currentUser.role);
    if (!role) return false;

    const cleanPage = (pageId || '').toLowerCase().trim();
    const cleanTab = (tabId || '').toLowerCase().trim();

    // Critical system safeguard: System Administrators and Chief Medical Officers always have full access to all tabs
    if (role.name === 'Admin' || role.name === 'System Administrator' || role.name === 'Chief Medical Officer') {
      return true;
    }

    const fallbackRole = INITIAL_ROLE_DEFINITIONS.find(r => r.name === role.name);
    const mergedCapabilities = { ...(fallbackRole?.capabilities || {}), ...(role.capabilities || {}) };

    const matchingPageKey = Object.keys(mergedCapabilities).find(k => k.toLowerCase().trim() === cleanPage);
    if (!matchingPageKey) {
      return false;
    }

    const pageTabs = mergedCapabilities[matchingPageKey] || [];
    const matchingTab = pageTabs.find((t: string) => t.toLowerCase().trim() === cleanTab);
    if (!matchingTab) return false;

    // Check if granular read permission is explicitly set to false
    const permKey1 = `${matchingPageKey}:${matchingTab}`;
    const permKey2 = `${cleanPage}:${cleanTab}`;
    const permKey3 = `${matchingPageKey}:${tabId}`;
    const permKey4 = `${cleanPage}:${tabId}`;
    const permObj = role.permissions?.[permKey1] || role.permissions?.[permKey2] || role.permissions?.[permKey3] || role.permissions?.[permKey4];

    if (permObj && permObj.read === false) {
      return false;
    }

    return true;
  }, [currentUser, roleDefinitions]);

  const canPerformAction = useCallback((
    pageId: string, 
    tabId: string, 
    action: 'read' | 'write' | 'update' | 'import' | 'export'
  ): boolean => {
    if (!currentUser) return false;
    const role = roleDefinitions.find(r => r.name === currentUser.role) || INITIAL_ROLE_DEFINITIONS.find(r => r.name === currentUser.role);
    if (!role) return false;

    const cleanPage = (pageId || '').toLowerCase().trim();
    const cleanTab = (tabId || '').toLowerCase().trim();

    // If tab cannot even be read/accessed, no actions are permitted
    if (!canAccessTab(pageId, tabId)) return false;

    // Safeguard for Admin managing roles & users in management
    if ((role.name === 'Admin' || role.name === 'System Administrator' || role.name === 'Chief Medical Officer') && cleanPage === 'management' && (cleanTab === 'roles & powers' || cleanTab === 'roles' || cleanTab === 'system users' || cleanTab === 'users')) {
      return true;
    }

    const fallbackRole = INITIAL_ROLE_DEFINITIONS.find(r => r.name === role.name);
    const mergedCapabilities = { ...(fallbackRole?.capabilities || {}), ...(role.capabilities || {}) };

    const matchingPageKey = Object.keys(mergedCapabilities).find(k => k.toLowerCase().trim() === cleanPage);
    if (!matchingPageKey) {
      if (role.name === 'Admin' || role.name === 'System Administrator' || role.name === 'Chief Medical Officer') {
        return true;
      }
      return false;
    }

    const pageTabs = mergedCapabilities[matchingPageKey] || [];
    const matchingTab = pageTabs.find((t: string) => t.toLowerCase().trim() === cleanTab);
    if (!matchingTab) return false;

    const permKey1 = `${matchingPageKey}:${matchingTab}`;
    const permKey2 = `${cleanPage}:${cleanTab}`;
    const permKey3 = `${matchingPageKey}:${tabId}`;
    const permKey4 = `${cleanPage}:${tabId}`;
    const permObj = role.permissions?.[permKey1] || role.permissions?.[permKey2] || role.permissions?.[permKey3] || role.permissions?.[permKey4];

    // Default to true if no explicit action restriction is specified
    if (!permObj) return true;

    // If read is disabled, no other action can be performed
    if (action !== 'read' && permObj.read === false) return false;

    if (action in permObj && permObj[action] !== undefined) {
      return Boolean(permObj[action]);
    }

    return true;
  }, [currentUser, roleDefinitions, canAccessTab]);

  const getTabPermissions = useCallback((pageId: string, tabId: string) => {
    return {
      read: canPerformAction(pageId, tabId, 'read'),
      write: canPerformAction(pageId, tabId, 'write'),
      update: canPerformAction(pageId, tabId, 'update'),
      import: canPerformAction(pageId, tabId, 'import'),
      export: canPerformAction(pageId, tabId, 'export'),
    };
  }, [canPerformAction]);

  const canAccessPage = useCallback((pageId: string): boolean => {
    if (!currentUser) return false;
    const role = roleDefinitions.find(r => r.name === currentUser.role) || INITIAL_ROLE_DEFINITIONS.find(r => r.name === currentUser.role);
    if (!role) return false;

    const cleanPage = (pageId || '').toLowerCase().trim();

    // Critical system safeguard: Admin and Chief Medical Officer have full access to all system modules
    if (role.name === 'Admin' || role.name === 'System Administrator' || role.name === 'Chief Medical Officer') {
      return true;
    }

    const fallbackRole = INITIAL_ROLE_DEFINITIONS.find(r => r.name === role.name);
    const mergedCapabilities = { ...(fallbackRole?.capabilities || {}), ...(role.capabilities || {}) };

    const matchingPageKey = Object.keys(mergedCapabilities).find(k => k.toLowerCase().trim() === cleanPage);
    if (!matchingPageKey) {
      return false;
    }

    const pageTabs = mergedCapabilities[matchingPageKey] || [];
    if (pageTabs.length === 0) return false;

    return pageTabs.some((tab: string) => canAccessTab(matchingPageKey, tab));
  }, [currentUser, roleDefinitions, canAccessTab]);

  const hasPower = useCallback((power: string) => {
    return canAccessPage(power.toLowerCase());
  }, [canAccessPage]);

  // Student Level Calculation Logic (Kept same)
  const calculateStudentLevel = useCallback((student: Student) => {
    if (['Suspended', 'Dismissed', 'On Academic Leave', 'Graduated', 'Completed'].includes(student.status)) {
      const faculty = faculties.find(f => f.name === student.faculty);
      const progDef = faculty?.programs.find(p => p.name === student.program);
      const maxYears = progDef?.durationYears || 4;
      return { year: student.year, semester: student.semester, monthsRemaining: 0, maxYears, sPerYear: 3, isAtLimit: ['Graduated', 'Completed'].includes(student.status) };
    }
    const faculty = faculties.find(f => f.name === student.faculty);
    const progDef = faculty?.programs.find(p => p.name === student.program);
    const sPerYear = 3; 
    const monthsPerSemester = 3.5;
    const maxYears = progDef?.durationYears || 4;
    const maxTotalSemesters = maxYears * sPerYear;
    const start = new Date(student.enrollmentDate);
    const now = new Date();
    let monthsElapsed = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) monthsElapsed--;
    monthsElapsed = Math.max(0, monthsElapsed);
    const semestersElapsed = Math.floor(monthsElapsed / monthsPerSemester);
    let currentTotalSemester = semestersElapsed + 1;
    let isAtLimit = false;
    if (semestersElapsed >= maxTotalSemesters) { currentTotalSemester = maxTotalSemesters; isAtLimit = true; }
    const currentYear = Math.ceil(currentTotalSemester / sPerYear);
    const currentSemester = ((currentTotalSemester - 1) % sPerYear) + 1;
    return { year: currentYear, semester: currentSemester, monthsRemaining: 0, maxYears, sPerYear, isAtLimit };
  }, [faculties]);

  // Class Level Calculation Logic (Kept same)
  const calculateClassLevel = useCallback((cls: SchoolClass) => {
    if (['Completed', 'Graduated'].includes(cls.status || 'Active')) {
        const faculty = faculties.find(f => f.name === cls.faculty);
        const progDef = faculty?.programs.find(p => p.name === cls.program);
        const maxYears = progDef?.durationYears || 4;
        return { year: cls.year, semester: cls.semester, monthsRemaining: 0, maxYears, sPerYear: 3, isAtLimit: true };
    }
    const faculty = faculties.find(f => f.name === cls.faculty);
    const progDef = faculty?.programs.find(p => p.name === cls.program);
    const sPerYear = 3;
    const monthsPerSemester = 3.5;
    const maxYears = progDef?.durationYears || 4;
    const maxTotalSemesters = maxYears * sPerYear;
    const start = new Date(cls.startDate);
    const now = new Date();
    let monthsElapsed = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) monthsElapsed--;
    monthsElapsed = Math.max(0, monthsElapsed);
    const semestersElapsed = Math.floor(monthsElapsed / monthsPerSemester);
    let currentTotalSemester = semestersElapsed + 1;
    let isAtLimit = false;
    if (semestersElapsed >= maxTotalSemesters) { currentTotalSemester = maxTotalSemesters; isAtLimit = true; }
    const currentYear = Math.ceil(currentTotalSemester / sPerYear);
    const currentSemester = ((currentTotalSemester - 1) % sPerYear) + 1;
    return { year: currentYear, semester: currentSemester, monthsRemaining: 0, maxYears, sPerYear, isAtLimit };
  }, [faculties]);

  // Auto-graduate logic effects (Kept same)...
  useEffect(() => {
    const studentsToUpdate = students.filter(s => {
        if (s.status !== 'Active') return false; 
        const level = calculateStudentLevel(s);
        return level.isAtLimit || (level.year !== s.year || level.semester !== s.semester);
    });
    if (studentsToUpdate.length > 0) {
      setStudents(prev => prev.map(s => {
        const match = studentsToUpdate.find(u => u.id === s.id);
        if (!match) return s;
        const level = calculateStudentLevel(s);
        return { ...s, year: level.year, semester: level.semester, status: level.isAtLimit ? 'Graduated' : s.status };
      }));
    }
  }, [students, calculateStudentLevel]);

  useEffect(() => {
    const classesToUpdate = classes.filter(c => {
        const currentStatus = c.status || 'Active';
        if (currentStatus !== 'Active') return false; 
        const level = calculateClassLevel(c);
        return level.isAtLimit || (level.year !== c.year || level.semester !== c.semester);
    });
    if (classesToUpdate.length > 0) {
      setClasses(prev => prev.map(c => {
        const match = classesToUpdate.find(u => u.id === c.id);
        if (!match) return c;
        const level = calculateClassLevel(c);
        return { ...c, year: level.year, semester: level.semester, status: level.isAtLimit ? 'Graduated' : (c.status || 'Active') };
      }));
    }
  }, [classes, calculateClassLevel]);

  // --- Medical CRUD Actions (Offline-Aware with Service Worker Background Sync) ---
  const addPatient = (p: Patient) => {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const pRecord: Patient = {
      ...p,
      isOfflineDraft: isOffline,
    };
    addpatientsDb(pRecord);
    logAction('CREATE', 'Patient', `Registered patient ${p.fullName} (${p.patientCode})${isOffline ? ' [OFFLINE QUEUED]' : ''}`, 'Patients -> Registry');
    if (isOffline) {
      enqueuePatientAction('CREATE_PATIENT', pRecord, {
        id: currentUser?.id,
        name: currentUser?.name,
        role: currentUser?.role
      }).catch(console.warn);
    }
  };

  const updatePatient = (p: Patient) => {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const pRecord: Patient = {
      ...p,
      ...(isOffline ? { isOfflineDraft: true } : {}),
    };
    updatepatientsDb(pRecord);
    logAction('UPDATE', 'Patient', `Updated clinical file for ${p.fullName} [${p.caseStatus}]${isOffline ? ' [OFFLINE QUEUED]' : ''}`, 'Patients -> Triage');
    if (isOffline) {
      enqueuePatientAction('UPDATE_PATIENT', pRecord, {
        id: currentUser?.id,
        name: currentUser?.name,
        role: currentUser?.role
      }).catch(console.warn);
    }
  };

  const deletePatient = (id: string) => {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const targetPatient = patients.find(p => p.id === id);
    removepatientsDb(id);
    logAction('DELETE', 'Patient', `Removed patient record ID: ${id}${isOffline ? ' [OFFLINE QUEUED]' : ''}`, 'Patients -> Registry');
    if (isOffline && targetPatient) {
      enqueuePatientAction('DELETE_PATIENT', targetPatient, {
        id: currentUser?.id,
        name: currentUser?.name,
        role: currentUser?.role
      }).catch(console.warn);
    }
  };

  const addDoctor = (d: MedicalDoctor) => { adddoctorsDb(d); logAction('CREATE', 'Doctor', `Added specialist ${d.fullName || `${d.firstName || ''} ${d.lastName || ''}`.trim()} (${d.specialty})`, 'Doctors & Translators -> Specialists'); };
  const updateDoctor = (d: MedicalDoctor) => { updatedoctorsDb(d); logAction('UPDATE', 'Doctor', `Updated specialist ${d.fullName || `${d.firstName || ''} ${d.lastName || ''}`.trim()}`, 'Doctors & Translators -> Specialists'); };
  const deleteDoctor = (id: string) => { removedoctorsDb(id); logAction('DELETE', 'Doctor', `Removed specialist ID: ${id}`, 'Doctors & Translators -> Specialists'); };

  const addHospital = (h: Hospital) => { addhospitalsDb(h); logAction('CREATE', 'Hospital', `Registered hospital ${h.name} (${h.city}, ${h.country})`, 'Hospitals -> Network'); };
  const updateHospital = (h: Hospital) => { updatehospitalsDb(h); logAction('UPDATE', 'Hospital', `Updated hospital profile ${h.name}`, 'Hospitals -> Network'); };
  const deleteHospital = (id: string) => { removehospitalsDb(id); logAction('DELETE', 'Hospital', `Removed hospital ID: ${id}`, 'Hospitals -> Network'); };

  const addTranslator = (tr: MedicalTranslator) => { addtranslatorsDb(tr); logAction('CREATE', 'Translator', `Added medical interpreter ${tr.fullName}`, 'Doctors & Translators -> Interpreters'); };
  const updateTranslator = (tr: MedicalTranslator) => { updatetranslatorsDb(tr); logAction('UPDATE', 'Translator', `Updated interpreter ${tr.fullName}`, 'Doctors & Translators -> Interpreters'); };
  const deleteTranslator = (id: string) => { removetranslatorsDb(id); logAction('DELETE', 'Translator', `Removed interpreter ID: ${id}`, 'Doctors & Translators -> Interpreters'); };

  const addAppointment = (a: Appointment) => { addappointmentsDb(a); logAction('CREATE', 'Appointment', `Scheduled consult ${a.appointmentCode} for ${a.patientName}`, 'Appointments -> Schedule'); };
  const updateAppointment = (a: Appointment) => { updateappointmentsDb(a); logAction('UPDATE', 'Appointment', `Updated SOAP/consult ${a.appointmentCode} [${a.status}]`, 'Appointments -> Clinical SOAP'); };
  const deleteAppointment = (id: string) => { removeappointmentsDb(id); logAction('DELETE', 'Appointment', `Cancelled/Removed appointment ID: ${id}`, 'Appointments -> Schedule'); };

  const addDiagnosticReport = (r: DiagnosticReport) => { adddiagnosticReportsDb(r); logAction('CREATE', 'DiagnosticReport', `Published lab/imaging report ${r.reportCode} (${r.testTitle}) for ${r.patientName}`, 'Diagnostics -> Results'); };
  const updateDiagnosticReport = (r: DiagnosticReport) => { updatediagnosticReportsDb(r); logAction('UPDATE', 'DiagnosticReport', `Updated diagnostic report ${r.reportCode} [${r.status}]`, 'Diagnostics -> Results'); };
  const deleteDiagnosticReport = (id: string) => { removediagnosticReportsDb(id); logAction('DELETE', 'DiagnosticReport', `Removed diagnostic report ID: ${id}`, 'Diagnostics -> Results'); };

  const normalizeNotePayload = (n: UserNote): UserNote => {
    const cleanItems = Array.isArray(n.checklistItems)
      ? n.checklistItems.slice(0, 50).map(item => ({
          id: String(item.id || `chk-${Date.now()}`).slice(0, 64),
          text: String(item.text || '').trim().slice(0, 300),
          done: Boolean(item.done)
        })).filter(item => item.text.length > 0)
      : [];

    const normalized: UserNote = {
      id: String(n.id).slice(0, 128),
      userId: String(n.userId || currentUser?.id || 'system').slice(0, 100),
      authorName: String(n.authorName || currentUser?.fullName || 'Staff User').slice(0, 150),
      authorRole: String(n.authorRole || currentUser?.role || '').slice(0, 100),
      title: String(n.title || 'Untitled Note').trim().slice(0, 200),
      content: String(n.content || '').slice(0, 8000),
      type: n.type || 'Note',
      priority: n.priority || 'Normal',
      visibility: n.visibility || 'Private',
      reminderDate: String(n.reminderDate || '').slice(0, 30),
      reminderTime: String(n.reminderTime || '').slice(0, 20),
      checklistItems: cleanItems,
      isPinned: Boolean(n.isPinned),
      isCompleted: Boolean(n.isCompleted),
      completedAt: String(n.completedAt || '').slice(0, 50),
      createdAt: String(n.createdAt || new Date().toISOString()).slice(0, 50),
      updatedAt: String(n.updatedAt || new Date().toISOString()).slice(0, 50),
    };
    return normalized;
  };

  const addNote = (note: UserNote) => {
    const clean = normalizeNotePayload(note);
    addnotesDb(clean);
    logAction('CREATE', 'UserNote', `Created ${clean.type.toLowerCase()} "${clean.title}" (${clean.visibility})`, 'Notes & Reminders');
  };

  const updateNote = (note: UserNote) => {
    const clean = normalizeNotePayload(note);
    updatenotesDb(clean);
    logAction('UPDATE', 'UserNote', `Updated ${clean.type.toLowerCase()} "${clean.title}"`, 'Notes & Reminders');
  };

  const deleteNote = (id: string) => {
    const target = notes.find(n => n.id === id);
    removenotesDb(id);
    logAction('DELETE', 'UserNote', `Deleted note "${target?.title || id}"`, 'Notes & Reminders');
  };

  // --- Legacy CRUD Actions ---
  const addStudent = (s: Student) => { addstudentsDb(s); logAction('CREATE', 'Student', `Added ${s.firstName}`, 'Students -> Registry'); };
  const updateStudent = (s: Student) => { updatestudentsDb(s); logAction('UPDATE', 'Student', `Updated ${s.firstName}`, 'Students -> Registry'); };
  const deleteStudent = (id: string) => { removestudentsDb(id); logAction('DELETE', 'Student', `Removed ID: ${id}`, 'Students -> Registry'); };
  
  const addInstructor = (i: Instructor) => { addinstructorsDb(i); logAction('CREATE', 'Employee', `Added ${i.firstName} ${i.lastName}`, 'HR -> Employees'); };
  const updateInstructor = (i: Instructor) => { updateinstructorsDb(i); logAction('UPDATE', 'Employee', `Updated ${i.firstName} ${i.lastName}`, 'HR -> Employees'); };
  const deleteInstructor = (id: string) => { removeinstructorsDb(id); logAction('DELETE', 'Employee', `Removed ID: ${id}`, 'HR -> Employees'); };
  
  const addCourse = (c: Course) => { addcoursesDb(c); logAction('CREATE', 'Course', `Added ${c.code}`, 'Courses -> Catalog'); };
  const updateCourse = (c: Course) => { updatecoursesDb(c); logAction('UPDATE', 'Course', `Updated ${c.code}`, 'Courses -> Catalog'); };
  const deleteCourse = (id: string) => { removecoursesDb(id); logAction('DELETE', 'Course', `Removed ID: ${id}`, 'Courses -> Catalog'); };
  
  const addExam = (e: Exam) => { addexamsDb(e); logAction('CREATE', 'Exam', `Added ${e.subject}`, 'Exams -> Schedule'); };
  const updateExam = (e: Exam) => { updateexamsDb(e); logAction('UPDATE', 'Exam', `Updated ${e.subject}`, 'Exams -> Schedule'); };
  const deleteExam = (id: string) => { removeexamsDb(id); logAction('DELETE', 'Exam', `Removed ID: ${id}`, 'Exams -> Schedule'); };
  
  const addExamResult = (r: ExamResult) => { addexamResultsDb(r); logAction('CREATE', 'Result', 'Recorded score', 'Exams -> Registry'); };
  const updateExamResult = (r: ExamResult) => { updateexamResultsDb(r); logAction('UPDATE', 'Result', 'Modified score', 'Exams -> Registry'); };
  const deleteExamResult = (id: string) => { removeexamResultsDb(id); logAction('DELETE', 'Result', 'Removed record', 'Exams -> Registry'); };
  
  const addAttendance = (a: AttendanceRecord) => { addattendanceDb(a); logAction('CREATE', 'Attendance', 'Logged presence', 'Attendance -> Daily'); };
  const updateAttendance = (a: AttendanceRecord) => { updateattendanceDb(a); logAction('UPDATE', 'Attendance', 'Changed status', 'Attendance -> Daily'); };
  const deleteAttendance = (id: string) => { removeattendanceDb(id); logAction('DELETE', 'Attendance', 'Removed log', 'Attendance -> Daily'); };
  
  const addBehaviorRecord = (b: BehaviorRecord) => { addbehaviorRecordsDb(b); logAction('CREATE', 'Conduct', 'Logged incident', 'Students -> Dossier'); };
  const deleteBehaviorRecord = (id: string) => { removebehaviorRecordsDb(id); logAction('DELETE', 'Conduct', 'Removed entry', 'Students -> Dossier'); };
  
  // Middleware Trigger for Sensitive Action: Adding Payment
  const addTransaction = (t: Transaction) => { addtransactionsDb(t); logAction('CREATE', 'Finance', `Logged $${t.amount}`, 'Finance -> Ledger'); };
  const deleteTransaction = (id: string) => { removetransactionsDb(id); logAction('DELETE', 'Finance', 'Wiped voucher', 'Finance -> Ledger'); };

  const closeAccountingPeriod = (params: any) => {
    const start = new Date(params.startDate);
    const end = new Date(params.endDate);
    const periodId = crypto.randomUUID();
    const rangeItems = transactions.filter(t => !t.isArchived && new Date(t.date) >= start && new Date(t.date) <= end);
    const income = rangeItems.filter(t => t.type === 'Income').reduce((s, t) => s + t.amount, 0);
    const expense = rangeItems.filter(t => t.type !== 'Income').reduce((s, t) => s + t.amount, 0);
    const newPeriod: AccountingPeriod = { id: periodId, name: params.name, startDate: params.startDate, endDate: params.endDate, totalIncome: income, totalExpense: expense, netBalance: income - expense, closedAt: new Date().toLocaleString(), closedBy: currentUser?.fullName || 'System', status: 'Closed' };
    addaccountingPeriodsDb(newPeriod);
    setTransactions(prev => prev.map(t => {
      const tDate = new Date(t.date);
      if (!t.isArchived && tDate >= start && tDate <= end) return { ...t, isArchived: params.archive, periodId: params.link ? periodId : t.periodId };
      return t;
    }));
    logAction('UPDATE', 'Finance', `CLOSED CYCLE: ${params.name}`, 'Finance -> Archive');
  };

  const updateFinanceSettings = (settings: FinanceSettings) => {
    setFinanceSettings(settings);
    logAction('UPDATE', 'Finance', 'Updated System Configuration', 'Finance -> Settings');
  };

  const addFaculty = (f: Faculty) => { addfacultiesDb(f); logAction('CREATE', 'Faculty', `Added ${f.name}`, 'Academics -> Faculties'); };
  const updateFaculty = (f: Faculty) => { updatefacultiesDb(f); logAction('UPDATE', 'Faculty', `Updated ${f.name}`, 'Academics -> Faculties'); };
  const deleteFaculty = (id: string) => { removefacultiesDb(id); logAction('DELETE', 'Faculty', `Removed ID: ${id}`, 'Academics -> Faculties'); };
  
  const addRoom = (r: Room) => { addroomsDb(r); logAction('CREATE', 'Room', `Added ${r.name}`, 'Academics -> Facilities'); };
  const updateRoom = (r: Room) => { updateroomsDb(r); logAction('UPDATE', 'Room', `Updated ${r.name}`, 'Academics -> Facilities'); };
  const deleteRoom = (id: string) => { removeroomsDb(id); logAction('DELETE', 'Room', `Removed ID: ${id}`, 'Academics -> Facilities'); };
  
  const addShift = (s: Shift) => { addshiftsDb(s); logAction('CREATE', 'Shift', `Added ${s.name}`, 'Academics -> Shifts'); };
  const updateShift = (s: Shift) => { updateshiftsDb(s); logAction('UPDATE', 'Shift', `Updated ${s.name}`, 'Academics -> Shifts'); };
  const deleteShift = (id: string) => { removeshiftsDb(id); logAction('DELETE', 'Shift', `Removed ID: ${id}`, 'Academics -> Shifts'); };
  
  const addClass = (c: SchoolClass) => { addclassesDb(c); logAction('CREATE', 'Class', `Added ${c.name}`, 'Academics -> Classes'); };
  const updateClass = (c: SchoolClass) => { updateclassesDb(c); logAction('UPDATE', 'Class', `Updated ${c.name}`, 'Academics -> Classes'); };
  const deleteClass = (id: string) => { removeclassesDb(id); logAction('DELETE', 'Class', `Removed ID: ${id}`, 'Academics -> Classes'); };
  
  const addSystemUser = (u: SystemUser) => { addsystemUsersDb(u); logAction('CREATE', 'System User', `Added user: ${u.username}`, 'Management -> Users'); };
  const updateSystemUser = (u: SystemUser) => { updatesystemUsersDb(u); logAction('UPDATE', 'System User', `Modified user: ${u.username}`, 'Management -> Users'); };
  const deleteSystemUser = (id: string) => { removesystemUsersDb(id); logAction('DELETE', 'System User', `Removed user ID: ${id}`, 'Management -> Users'); };
  const deleteAuditLog = (id: string) => { removeauditLogsDb(id); };

  const addRoleDefinition = (r: RoleDefinition) => { addroleDefinitionsDb(r); logAction('CREATE', 'Role', `Created role: ${r.name}`, 'Management -> Roles'); };
  const updateRoleDefinition = (r: RoleDefinition) => { updateroleDefinitionsDb(r); logAction('PERMISSION_CHANGE', 'Role', `Modified capabilities for: ${r.name}`, 'Management -> Roles'); };
  const deleteRoleDefinition = (id: string) => { const role = roleDefinitions.find(r => r.id === id); if (!role?.isLocked) { removeroleDefinitionsDb(id); logAction('DELETE', 'Role', `Deleted role preset: ${role?.name}`, 'Management -> Roles'); } };
  const cloneRoleDefinition = (id: string) => {
    const source = roleDefinitions.find(r => r.id === id);
    if (source) addRoleDefinition({ ...source, id: crypto.randomUUID(), name: `${source.name} (Copy)`, isLocked: false });
  };

  const addNotification = (n: any) => { addnotificationsDb({ ...n, id: crypto.randomUUID(), timestamp: new Date().toLocaleString(), createdAt: Date.now(), isRead: false }); };
  const markNotificationAsRead = (id: string) => { const notif = notifications.find(n => n.id === id); if (notif) updatenotificationsDb({ ...notif, isRead: true });; };
  const markAllNotificationsAsRead = () => { notifications.forEach(n => updatenotificationsDb({ ...n, isRead: true })); };
  const deleteNotification = (id: string) => { removenotificationsDb(id); };
  const clearAllNotifications = () => { notifications.forEach(n => removenotificationsDb(n.id)); };

  const isAdminDeletionApprover = useCallback((): boolean => {
    if (!currentUser) return false;
    if (['Admin', 'System Administrator', 'Super Admin'].includes(currentUser.role)) return true;
    const roleDef = roleDefinitions.find(r => r.name === currentUser.role);
    return Array.isArray(roleDef?.capabilities?.management) && roleDef.capabilities.management.length > 0;
  }, [currentUser, roleDefinitions]);

  const requestDeletion = (req: Omit<DeletionRequest, 'id' | 'timestamp' | 'status' | 'requestedBy'>) => {
    const requesterLabel = currentUser?.fullName
      ? `${currentUser.fullName}${currentUser.username ? ` (@${currentUser.username})` : ''}`
      : (currentUser?.username || 'System User');
    const cleanReq = sanitizeForFirestore({
      ...req,
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleString(),
      createdAt: Date.now(),
      status: 'Pending',
      requestedBy: requesterLabel
    });
    adddeletionRequestsDb(cleanReq);
    logAction('UPDATE', req.entityType, `DELETION AUDIT REQUEST: ${req.entityName} | Reason: ${req.reason}`, 'Audit -> Deletion Request');
    addnotificationsDb({
      id: crypto.randomUUID(),
      title: `Deletion Approval Requested: ${req.entityName}`,
      message: `${requesterLabel} requested to delete ${req.entityName}. Reason: "${req.reason}" — Waiting for Admin approval in Deletion Audit.`,
      type: 'warning',
      timestamp: new Date().toLocaleString(),
      createdAt: Date.now(),
      isRead: false
    });
  };

  const approveDeletionRequest = (id: string) => {
    if (!isAdminDeletionApprover()) return;
    const req = deletionRequests.find(r => r.id === id);
    if (!req || req.status !== 'Pending') return;

    const reviewerLabel = currentUser?.fullName
      ? `${currentUser.fullName}${currentUser.username ? ` (@${currentUser.username})` : ''}`
      : (currentUser?.username || 'Admin');

    updatedeletionRequestsDb(sanitizeForFirestore({
      ...req,
      status: 'Approved',
      reviewedBy: reviewerLabel,
      reviewedAt: new Date().toLocaleString()
    }));

    if (req.entityType === 'Patient') deletePatient(req.entityId);
    if (req.entityType === 'PatientCaseGroup' || req.entityType === 'PatientAttachment') {
      const targetPatient = patients.find(p => p.id === req.parentEntityId);
      if (targetPatient) {
        const idsToRemove = new Set(
          Array.isArray(req.attachmentIds) && req.attachmentIds.length > 0
            ? req.attachmentIds
            : [req.entityId]
        );
        const toDelete = (targetPatient.medicalAttachments || []).filter(att => idsToRemove.has(att.id));
        toDelete.forEach(att => {
          if (att.localBlobKey) {
            deleteLocalAttachmentBlob(att.localBlobKey).catch(console.warn);
          }
        });
        const remaining = (targetPatient.medicalAttachments || []).filter(att => !idsToRemove.has(att.id));
        updatepatientsDb({ ...targetPatient, medicalAttachments: remaining });
      }
      logAction('DELETE', req.entityType, `APPROVED: ${req.entityName}`, 'Audit -> Approvals');
    }
    if (req.entityType === 'Doctor') deleteDoctor(req.entityId);
    if (req.entityType === 'Translator') deleteTranslator(req.entityId);
    if (req.entityType === 'Hospital') deleteHospital(req.entityId);
    if (req.entityType === 'Appointment') deleteAppointment(req.entityId);
    if (req.entityType === 'DiagnosticReport') deleteDiagnosticReport(req.entityId);
    if (req.entityType === 'Student') deleteStudent(req.entityId);
    if (req.entityType === 'Instructor' || req.entityType === 'Employee') deleteInstructor(req.entityId);
    if (req.entityType === 'Finance') deleteTransaction(req.entityId);
    if (req.entityType === 'LeaveRequest') deleteLeaveRequest(req.entityId);
    if (req.entityType === 'JobVacancy') deleteJobVacancy(req.entityId);
    if (req.entityType === 'StaffAttendance') deleteStaffAttendance(req.entityId);
    if (req.entityType === 'Course') deleteCourse(req.entityId);
    if (req.entityType === 'Exam') deleteExam(req.entityId);
    if (req.entityType === 'ExamResult') deleteExamResult(req.entityId);
    if (req.entityType === 'Attendance') deleteAttendance(req.entityId);
    if (req.entityType === 'BehaviorRecord') deleteBehaviorRecord(req.entityId);
    if (req.entityType === 'Faculty') deleteFaculty(req.entityId);
    if (req.entityType === 'Room') deleteRoom(req.entityId);
    if (req.entityType === 'Shift') deleteShift(req.entityId);
    if (req.entityType === 'Class') deleteClass(req.entityId);
    if (req.entityType === 'SystemUser') deleteSystemUser(req.entityId);
    if (req.entityType === 'RoleDefinition') deleteRoleDefinition(req.entityId);
    if (req.entityType === 'Certificate') deleteCertificate(req.entityId);

    if (req.entityType !== 'PatientCaseGroup' && req.entityType !== 'PatientAttachment') {
      logAction('DELETE', req.entityType, `APPROVED: ${req.entityName}`, 'Audit -> Approvals');
    }

    addnotificationsDb({
      id: crypto.randomUUID(),
      title: `Deletion Approved: ${req.entityName}`,
      message: `${reviewerLabel} approved deletion of ${req.entityName}. Record permanently removed from system.`,
      type: 'info',
      timestamp: new Date().toLocaleString(),
      createdAt: Date.now(),
      isRead: false
    });
  };

  const rejectDeletionRequest = (id: string) => {
    if (!isAdminDeletionApprover()) return;
    const req = deletionRequests.find(r => r.id === id);
    if (!req || req.status !== 'Pending') return;

    const reviewerLabel = currentUser?.fullName
      ? `${currentUser.fullName}${currentUser.username ? ` (@${currentUser.username})` : ''}`
      : (currentUser?.username || 'Admin');

    updatedeletionRequestsDb(sanitizeForFirestore({
      ...req,
      status: 'Rejected',
      reviewedBy: reviewerLabel,
      reviewedAt: new Date().toLocaleString()
    }));

    logAction('UPDATE', req.entityType, `REJECTED DELETION: ${req.entityName} (Record Preserved)`, 'Audit -> Approvals');
    addnotificationsDb({
      id: crypto.randomUUID(),
      title: `Deletion Rejected: ${req.entityName}`,
      message: `${reviewerLabel} rejected the deletion request for ${req.entityName}. Record remains preserved.`,
      type: 'info',
      timestamp: new Date().toLocaleString(),
      createdAt: Date.now(),
      isRead: false
    });
  };

  // HR Module Actions
  const addLeaveRequest = (lr: LeaveRequest) => { addleaveRequestsDb(lr); logAction('CREATE', 'LeaveRequest', `Added leave for Emp ID: ${lr.employeeId}`, 'HR -> Leave'); };
  const updateLeaveRequest = (lr: LeaveRequest) => { updateleaveRequestsDb(lr); logAction('UPDATE', 'LeaveRequest', `Updated request ${lr.id}`, 'HR -> Leave'); };
  const deleteLeaveRequest = (id: string) => { removeleaveRequestsDb(id); logAction('DELETE', 'LeaveRequest', `Removed request ${id}`, 'HR -> Leave'); };

  const addJobVacancy = (jv: JobVacancy) => { addjobVacanciesDb(jv); logAction('CREATE', 'JobVacancy', `Posted: ${jv.title}`, 'HR -> Recruitment'); };
  const updateJobVacancy = (jv: JobVacancy) => { updatejobVacanciesDb(jv); logAction('UPDATE', 'JobVacancy', `Updated: ${jv.title}`, 'HR -> Recruitment'); };
  const deleteJobVacancy = (id: string) => { removejobVacanciesDb(id); logAction('DELETE', 'JobVacancy', `Removed vacancy ${id}`, 'HR -> Recruitment'); };

  const addStaffAttendance = (sa: StaffAttendanceRecord) => {
    addstaffAttendanceDb(sa);
    logAction('CREATE', 'StaffAttendance', `Logged attendance for ${sa.staffName} (${sa.status})`, 'HR -> Attendance');
  };

  const updateStaffAttendance = (sa: StaffAttendanceRecord) => {
    updatestaffAttendanceDb(sa);
    logAction('UPDATE', 'StaffAttendance', `Updated attendance for ${sa.staffName} (${sa.status})`, 'HR -> Attendance');
  };

  const deleteStaffAttendance = (id: string) => {
    const rec = staffAttendance.find(r => r.id === id);
    removestaffAttendanceDb(id);
    logAction('DELETE', 'StaffAttendance', `Removed attendance log for ${rec?.staffName || id}`, 'HR -> Attendance');
  };

  const activeUserShift = useMemo<StaffAttendanceRecord | null>(() => {
    if (!currentUser && !userProfile?.name) return null;
    const normalizedProfileName = (userProfile?.name || '').trim().toLowerCase();
    const normalizedUserFullName = (currentUser?.fullName || '').trim().toLowerCase();
    return (
      staffAttendance.find(r => {
        if (r.status !== 'On Shift' || r.checkOutTime) return false;
        if (currentUser?.id && r.userId && r.userId === currentUser.id) return true;
        const rName = (r.staffName || '').trim().toLowerCase();
        return Boolean(rName && (rName === normalizedProfileName || (normalizedUserFullName && rName === normalizedUserFullName)));
      }) || null
    );
  }, [staffAttendance, currentUser, userProfile.name]);

  const startUserShift = (shiftName?: string, notes?: string): StaffAttendanceRecord | null => {
    if (activeUserShift) return activeUserShift;
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const hour = now.getHours();
    const inferredShift =
      shiftName ||
      (hour < 13 ? 'Morning Clinical Shift' : hour < 20 ? 'Afternoon Shift' : 'Night On-Call Shift');

    const normalizedEmail = (userProfile?.email || currentUser?.email || '').trim().toLowerCase();
    const normalizedName = (userProfile?.name || currentUser?.fullName || '').trim().toLowerCase();
    const matchedStaff = instructors.find(
      inst => {
        const instFull = `${inst.firstName || ''} ${inst.lastName || ''}`.trim().toLowerCase();
        return (
          (normalizedEmail && (inst.email || '').trim().toLowerCase() === normalizedEmail) ||
          (instFull.length > 0 && normalizedName.includes(instFull))
        );
      }
    );

    const newShift: StaffAttendanceRecord = {
      id: `shift-${Date.now()}`,
      staffId: matchedStaff?.id || currentUser?.id || 'staff-session',
      userId: currentUser?.id,
      staffName: userProfile.name || currentUser?.fullName || 'Staff Member',
      staffRole: currentUser?.role || userProfile.role || 'Staff',
      department: matchedStaff?.faculty || 'Agency Operations',
      date: dateStr,
      shiftName: inferredShift,
      checkInTime: now.toISOString(),
      status: 'On Shift',
      notes: notes || 'Started shift from header profile menu',
      source: 'Profile Shift Control'
    };

    addstaffAttendanceDb(newShift);
    logAction('CREATE', 'StaffAttendance', `${newShift.staffName} started ${inferredShift}`, 'Profile -> Shift Control');
    return newShift;
  };

  const endUserShift = (notes?: string): StaffAttendanceRecord | null => {
    if (!activeUserShift) return null;
    const now = new Date();
    const startMs = new Date(activeUserShift.checkInTime).getTime();
    const elapsedMinutes = Number.isFinite(startMs)
      ? Math.max(1, Math.round((now.getTime() - startMs) / 60000))
      : undefined;

    const updatedShift: StaffAttendanceRecord = {
      ...activeUserShift,
      checkOutTime: now.toISOString(),
      totalMinutes: elapsedMinutes,
      status: 'Completed',
      notes: notes || activeUserShift.notes || 'Shift ended via header profile menu'
    };

    updatestaffAttendanceDb(updatedShift);
    logAction(
      'UPDATE',
      'StaffAttendance',
      `${updatedShift.staffName} ended shift (${elapsedMinutes ?? 0} mins logged)`,
      'Profile -> Shift Control'
    );
    return updatedShift;
  };

  // Credentials & Certificates Actions
  const addCertificate = (cert: Certificate) => {
    addCertificateDb(cert);
    logAction('CREATE', 'Certificate', `Issued official certificate ${cert.serialNumber} for ${cert.recipientName} (${cert.titleOrDegree})`, 'Credentials -> Registry');
  };

  const updateCertificate = (cert: Certificate) => {
    updateCertificateDb(cert);
    logAction('UPDATE', 'Certificate', `Modified certificate credential ${cert.serialNumber} for ${cert.recipientName}`, 'Credentials -> Registry');
  };

  const deleteCertificate = (id: string) => {
    const cert = certificates.find(c => c.id === id);
    removeCertificateDb(id);
    logAction('DELETE', 'Certificate', `Purged certificate record ${cert?.serialNumber || id}`, 'Credentials -> Registry');
  };

  const revokeCertificate = (id: string, reason: string) => {
    const cert = certificates.find(c => c.id === id);
    if (cert) {
      const updated: Certificate = {
        ...cert,
        status: 'Revoked',
        revocationReason: reason,
        revokedAt: new Date().toISOString().split('T')[0]
      };
      updateCertificateDb(updated);
      logAction('SECURITY_EVENT', 'Certificate', `REVOKED credential ${cert.serialNumber} (${cert.recipientName}). Reason: ${reason}`, 'Credentials -> Registry');
    }
  };

  // Certificate Templates Actions
  const addCertificateTemplate = (template: CertificateTemplate) => {
    addCertificateTemplateDb(template);
    logAction('CREATE', 'CertificateTemplate', `Created custom certificate layout template "${template.name}" (${template.category})`, 'Credentials -> Templates');
  };

  const updateCertificateTemplate = (template: CertificateTemplate) => {
    updateCertificateTemplateDb(template);
    logAction('UPDATE', 'CertificateTemplate', `Updated certificate layout template "${template.name}"`, 'Credentials -> Templates');
  };

  const deleteCertificateTemplate = (id: string) => {
    const tpl = certificateTemplates.find(t => t.id === id);
    removeCertificateTemplateDb(id);
    logAction('DELETE', 'CertificateTemplate', `Deleted certificate template "${tpl?.name || id}"`, 'Credentials -> Templates');
  };

  const setThemeMode = (mode: 'light' | 'dark' | 'system') => {
    const userId = currentUser?.id || currentUser?.username;
    try {
      if (userId) {
        localStorage.setItem(`theme_mode_${userId}`, mode);
        const cur = JSON.parse(localStorage.getItem(`user_pref_${userId}`) || '{}');
        localStorage.setItem(`user_pref_${userId}`, JSON.stringify({ ...cur, mode }));
      } else {
        localStorage.setItem('guest_theme_mode', mode);
        localStorage.setItem('theme_mode', mode);
      }
    } catch {}

    setTheme(prev => ({ ...prev, mode }));

    if (currentUser) {
      const updatedUser: SystemUser = {
        ...currentUser,
        preferences: {
          ...(currentUser.preferences || {}),
          mode,
        }
      };
      setCurrentUser(updatedUser);
      try {
        localStorage.setItem('current_user', JSON.stringify(updatedUser));
      } catch {}
      updatesystemUsersDb(updatedUser);
    }
  };

  const setPrimaryColor = (color: string) => {
    const userId = currentUser?.id || currentUser?.username;
    try {
      if (userId) {
        localStorage.setItem(`theme_color_${userId}`, color);
        const cur = JSON.parse(localStorage.getItem(`user_pref_${userId}`) || '{}');
        localStorage.setItem(`user_pref_${userId}`, JSON.stringify({ ...cur, primaryColor: color }));
      } else {
        localStorage.setItem('guest_theme_primary_color', color);
        localStorage.setItem('theme_primary_color', color);
      }
      const root = document.documentElement;
      root.style.setProperty('--color-primary', color);
      const cleanHex = color.replace('#', '');
      let r = 30, g = 64, b = 175;
      if (cleanHex.length === 6) {
        r = parseInt(cleanHex.substring(0, 2), 16);
        g = parseInt(cleanHex.substring(2, 4), 16);
        b = parseInt(cleanHex.substring(4, 6), 16);
      }
      const darkR = Math.max(0, Math.floor(r * 0.8));
      const darkG = Math.max(0, Math.floor(g * 0.8));
      const darkB = Math.max(0, Math.floor(b * 0.8));
      const darkHex = `#${darkR.toString(16).padStart(2, '0')}${darkG.toString(16).padStart(2, '0')}${darkB.toString(16).padStart(2, '0')}`;
      root.style.setProperty('--color-primary-rgb', `${r}, ${g}, ${b}`);
      root.style.setProperty('--color-primary-hover', darkHex);
      root.style.setProperty('--color-primary-dark', darkHex);
      root.style.setProperty('--color-primary-glow', `rgba(${r}, ${g}, ${b}, 0.35)`);
      root.style.setProperty('--color-primary-50', `rgba(${r}, ${g}, ${b}, 0.08)`);
      root.style.setProperty('--color-primary-100', `rgba(${r}, ${g}, ${b}, 0.16)`);
    } catch {}

    setTheme(prev => ({ ...prev, primaryColor: color }));

    if (currentUser) {
      const updatedUser: SystemUser = {
        ...currentUser,
        preferences: {
          ...(currentUser.preferences || {}),
          primaryColor: color,
        }
      };
      setCurrentUser(updatedUser);
      try {
        localStorage.setItem('current_user', JSON.stringify(updatedUser));
      } catch {}
      updatesystemUsersDb(updatedUser);
    }
  };

  const setSystemLanguage = (lang: AppTheme['language']) => {
    const userId = currentUser?.id || currentUser?.username;
    try {
      if (userId) {
        localStorage.setItem(`theme_lang_${userId}`, lang);
        const cur = JSON.parse(localStorage.getItem(`user_pref_${userId}`) || '{}');
        localStorage.setItem(`user_pref_${userId}`, JSON.stringify({ ...cur, language: lang }));
      } else {
        localStorage.setItem('guest_app_language', lang);
        localStorage.setItem('app_language', lang);
      }
    } catch {}

    setTheme(prev => ({ ...prev, language: lang }));

    if (currentUser) {
      const updatedUser: SystemUser = {
        ...currentUser,
        preferences: {
          ...(currentUser.preferences || {}),
          language: lang,
        }
      };
      setCurrentUser(updatedUser);
      try {
        localStorage.setItem('current_user', JSON.stringify(updatedUser));
      } catch {}
      updatesystemUsersDb(updatedUser);
    }
  };
  const updateUserProfile = (profile: UserProfile) => {
    const sanitizedProfile = {
      ...profile,
      avatarUrl: (profile.avatarUrl && !profile.avatarUrl.includes('picsum.photos')) ? profile.avatarUrl : ''
    };
    if (currentUser) {
      const updatedUser: SystemUser = {
        ...currentUser,
        fullName: sanitizedProfile.name,
        email: sanitizedProfile.email,
        avatarUrl: sanitizedProfile.avatarUrl
      };
      setCurrentUser(updatedUser);
      safeStorageSet('current_user', JSON.stringify(updatedUser));
      updatesystemUsersDb(updatedUser);
      logAction('UPDATE', 'User Profile', `Updated profile avatar and information for ${profile.name}`);
    }
  };

  const sortedNotifications = useMemo(() => {
    const getMs = (item: any, idx: number) => {
      if (typeof item?.createdAt === 'number' && Number.isFinite(item.createdAt)) return item.createdAt;
      const parsed = Date.parse(item?.timestamp || '');
      return Number.isFinite(parsed) ? parsed : idx;
    };
    return [...notifications]
      .map((item, idx) => ({ item, sortKey: getMs(item, idx), idx }))
      .sort((a, b) => (b.sortKey !== a.sortKey ? b.sortKey - a.sortKey : b.idx - a.idx))
      .map(entry => entry.item);
  }, [notifications]);

  const sortedDeletionRequests = useMemo(() => {
    const getMs = (item: any, idx: number) => {
      if (typeof item?.createdAt === 'number' && Number.isFinite(item.createdAt)) return item.createdAt;
      const parsed = Date.parse(item?.timestamp || '');
      return Number.isFinite(parsed) ? parsed : idx;
    };
    return [...deletionRequests]
      .map((item, idx) => ({ item, sortKey: getMs(item, idx), idx }))
      .sort((a, b) => (b.sortKey !== a.sortKey ? b.sortKey - a.sortKey : b.idx - a.idx))
      .map(entry => entry.item);
  }, [deletionRequests]);

  return (
    <DataContext.Provider value={{
      patients, doctors, hospitals, translators, appointments, diagnosticReports,
      students, instructors, courses, exams, examResults, attendance, behaviorRecords, transactions, accountingPeriods, faculties, rooms, shifts, classes, systemUsers, roleDefinitions, auditLogs: normalizedAuditLogs, notifications: sortedNotifications, deletionRequests: sortedDeletionRequests, 
      leaveRequests, jobVacancies, staffAttendance, activeUserShift, certificates, financeSettings, isLandingPageEnabled, setLandingPageEnabled: setIsLandingPageEnabled,
      universityInfo, setUniversityInfo,
      theme, userProfile, currentUser, isAuthenticated, isDatabaseReady, dbSyncProgress, dbSyncStage, dbSlowConnection,
      login, logout, canAccessTab, canAccessPage, canPerformAction, getTabPermissions, hasPower, logAction, t,
      addPatient, updatePatient, deletePatient,
      addDoctor, updateDoctor, deleteDoctor,
      addHospital, updateHospital, deleteHospital,
      addTranslator, updateTranslator, deleteTranslator,
      addAppointment, updateAppointment, deleteAppointment,
      addDiagnosticReport, updateDiagnosticReport, deleteDiagnosticReport,
      addStudent, updateStudent, deleteStudent, calculateStudentLevel,
      addInstructor, updateInstructor, deleteInstructor,
      addCourse, updateCourse, deleteCourse,
      addExam, updateExam, deleteExam,
      addExamResult, updateExamResult, deleteExamResult,
      addAttendance, updateAttendance, deleteAttendance,
      addBehaviorRecord, deleteBehaviorRecord,
      addTransaction, deleteTransaction, closeAccountingPeriod, updateFinanceSettings,
      addFaculty, updateFaculty, deleteFaculty,
      addRoom, updateRoom, deleteRoom,
      addShift, updateShift, deleteShift,
      addClass, updateClass, deleteClass, calculateClassLevel,
      addSystemUser, updateSystemUser, deleteSystemUser,
      addRoleDefinition, updateRoleDefinition, deleteRoleDefinition, cloneRoleDefinition,
      addNotification, markNotificationAsRead, markAllNotificationsAsRead, deleteNotification, clearAllNotifications,
      requestDeletion, approveDeletionRequest, rejectDeletionRequest,
      addLeaveRequest, updateLeaveRequest, deleteLeaveRequest,
      addJobVacancy, updateJobVacancy, deleteJobVacancy,
      addStaffAttendance, updateStaffAttendance, deleteStaffAttendance, startUserShift, endUserShift,
      addCertificate, updateCertificate, deleteCertificate, revokeCertificate,
      certificateTemplates, addCertificateTemplate, updateCertificateTemplate, deleteCertificateTemplate,
      notes, addNote, updateNote, deleteNote,
      setThemeMode, setPrimaryColor, setSystemLanguage, updateUserProfile
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used within a DataProvider");
  return context;
};
