import { 
  Patient, MedicalDoctor, MedicalTranslator, Appointment, DiagnosticReport, SpecialistPayout,
  Student, Instructor, Exam, AttendanceRecord, Transaction, Course, ExamResult, BehaviorRecord, 
  Faculty, Room, Shift, SchoolClass, SystemUser, RoleDefinition, LeaveRequest, JobVacancy, AuditLog, 
  Certificate, CertificateTemplate 
} from './types';

export const getInitialsAvatar = (name?: string) => {
  const cleanName = (name || '').trim();
  const initials = cleanName
    ? cleanName.split(/\s+/).map(n => n[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
    : 'M';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <defs>
      <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0284c7" />
        <stop offset="100%" stop-color="#1e40af" />
      </linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#avatarGrad)" />
    <text x="50%" y="54%" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="44" font-weight="900" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const SYSTEM_PAGES = [
  { id: 'dashboard', label: 'Dashboard', tabs: ['Summary'] },
  { id: 'patients', label: 'Patients (Bukaanka)', tabs: ['Patient Registry', 'Case Triage & Assignment', 'New Patient Intake'] },
  { id: 'appointments', label: 'Appointments (Ballamaha)', tabs: ['Schedule & Queue', 'Clinical SOAP Consult', 'E-Prescriptions'] },
  { id: 'doctors-translators', label: 'Doctors & Translators', tabs: ['Specialist Doctors', 'Medical Translators', 'Translation Workspace'] },
  { id: 'diagnostics', label: 'Diagnostic Results (Jawaabaha Baadhitaanada)', tabs: ['Lab & Radiology Results', 'Order New Test', 'Translated Reports'] },
  { id: 'hr', label: 'Human Resources (Shaqaalaha)', tabs: ['Dashboard', 'Employees', 'Leave Management', 'Recruitment', 'Payroll'] },
  { id: 'finance', label: 'Finance (Maaliyadda)', tabs: ['Money Summary', 'Current Payments', 'Closing the Month', 'Find Trans History', 'Settings'] },
  { id: 'management', label: 'System Management', tabs: ['System Users', 'Roles & Powers', 'History Actions', 'Security Audit'] },
];

export const INITIAL_ROLE_DEFINITIONS: RoleDefinition[] = [
  { 
    id: 'role-admin', 
    name: 'Admin', 
    isLocked: true,
    capabilities: SYSTEM_PAGES.reduce((acc, page) => ({ ...acc, [page.id]: [...page.tabs] }), {})
  },
  { 
    id: 'role-cmo', 
    name: 'Chief Medical Officer', 
    isLocked: true,
    capabilities: {
      'dashboard': ['Summary'],
      'patients': ['Patient Registry', 'Case Triage & Assignment', 'New Patient Intake'],
      'appointments': ['Schedule & Queue', 'Clinical SOAP Consult', 'E-Prescriptions'],
      'doctors-translators': ['Specialist Doctors', 'Medical Translators', 'Translation Workspace'],
      'diagnostics': ['Lab & Radiology Results', 'Order New Test', 'Translated Reports'],
      'hr': ['Dashboard', 'Employees']
    }
  },
  { 
    id: 'role-triage', 
    name: 'Triage Officer', 
    capabilities: {
      'dashboard': ['Summary'],
      'patients': ['Patient Registry', 'Case Triage & Assignment', 'New Patient Intake'],
      'appointments': ['Schedule & Queue'],
      'doctors-translators': ['Specialist Doctors', 'Medical Translators'],
      'diagnostics': ['Lab & Radiology Results', 'Translated Reports']
    }
  },
  { 
    id: 'role-doctor', 
    name: 'Specialist Doctor', 
    capabilities: {
      'dashboard': ['Summary'],
      'patients': ['Patient Registry'],
      'appointments': ['Schedule & Queue', 'Clinical SOAP Consult', 'E-Prescriptions'],
      'diagnostics': ['Lab & Radiology Results', 'Order New Test', 'Translated Reports']
    }
  },
  { 
    id: 'role-interpreter', 
    name: 'Medical Interpreter', 
    capabilities: {
      'dashboard': ['Summary'],
      'patients': ['Patient Registry'],
      'appointments': ['Schedule & Queue'],
      'doctors-translators': ['Medical Translators', 'Translation Workspace'],
      'diagnostics': ['Lab & Radiology Results', 'Translated Reports']
    }
  },
  { 
    id: 'role-bursar', 
    name: 'Finance Officer', 
    capabilities: {
      'dashboard': ['Summary'],
      'finance': ['Money Summary', 'Current Payments', 'Closing the Month', 'Find Trans History', 'Settings'],
      'patients': ['Patient Registry']
    }
  },
  {
    id: 'role-hr-manager', 
    name: 'HR Manager', 
    capabilities: {
      'dashboard': ['Summary'],
      'hr': ['Dashboard', 'Employees', 'Leave Management', 'Recruitment', 'Payroll'],
      'doctors-translators': ['Specialist Doctors', 'Medical Translators']
    }
  }
];

export const INITIAL_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'admin-1',
    username: 'admin',
    fullName: 'Dr. Liban Farah (Super Admin)',
    email: 'admin@medibridge.health',
    password: 'admin',
    role: 'Admin',
    status: 'Active',
    avatarUrl: ''
  },
  {
    id: 'cmo-1',
    username: 'doctor',
    fullName: 'Prof. Dr.Hodan Duale (CMO)',
    email: 'cmo@medibridge.health',
    password: 'password',
    role: 'Chief Medical Officer',
    status: 'Active',
    avatarUrl: ''
  },
  {
    id: 'triage-1',
    username: 'triage',
    fullName: 'Amina Warsame (Triage Lead)',
    email: 'triage@medibridge.health',
    password: 'password',
    role: 'Triage Officer',
    status: 'Active',
    avatarUrl: ''
  }
];

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: 'pat-1',
    patientCode: 'MB-PAT-2026-001',
    firstName: 'Cabdiraxmaan',
    lastName: 'Maxamed Cali',
    age: 58,
    gender: 'Male',
    bloodGroup: 'O+',
    phone: '+252 63 4412890',
    email: 'cabdiraxmaan.cali@gmail.com',
    emergencyContactName: 'Filsan Maxamed (Daughter)',
    emergencyContactPhone: '+252 63 4490112',
    countryCity: 'Hargeisa, Somaliland',
    destinationCountry: 'Turkey (Istanbul - Acibadem)',
    primaryCondition: 'Severe Three-Vessel Coronary Artery Disease (CAD)',
    specialtyRequired: 'Cardiology & Cardiac Surgery',
    languagePairRequired: 'Somali <-> Turkish',
    assignedDoctorId: 'doc-1',
    assignedTranslatorId: 'trn-1',
    caseStatus: 'Consultation Scheduled',
    triagePriority: 'Urgent',
    registrationDate: '2026-10-18',
    medicalHistoryNotes: 'History of Type 2 Diabetes Mellitus (12 years) and hypertension. Presenting with exertional angina and dyspnea.',
    allergies: 'Penicillin, Sulfonamides',
    consultationFee: 180,
    translationFee: 75,
    agencyFee: 150
  },
  {
    id: 'pat-2',
    patientCode: 'MB-PAT-2026-002',
    firstName: 'Xaawo',
    lastName: 'Xasan Nuur',
    age: 42,
    gender: 'Female',
    bloodGroup: 'A+',
    phone: '+252 61 5582310',
    email: 'xaawo.nuur@gmail.com',
    emergencyContactName: 'Maxamuud Cabdi (Spouse)',
    emergencyContactPhone: '+252 61 5511009',
    countryCity: 'Mogadishu, Somalia',
    destinationCountry: 'India (New Delhi - Apollo)',
    primaryCondition: 'L4-L5 Intervertebral Disc Herniation with Radiculopathy',
    specialtyRequired: 'Neurology & Spine Surgery',
    languagePairRequired: 'Somali <-> English',
    assignedDoctorId: 'doc-2',
    assignedTranslatorId: 'trn-2',
    caseStatus: 'Under Medical Review',
    triagePriority: 'Priority',
    registrationDate: '2026-10-22',
    medicalHistoryNotes: 'Chronic lower back pain radiating to left lower extremity for 8 months. MRI lumbar spine uploaded for neurosurgical evaluation.',
    allergies: 'None known (NKDA)',
    consultationFee: 150,
    translationFee: 60,
    agencyFee: 120
  },
  {
    id: 'pat-3',
    patientCode: 'MB-PAT-2026-003',
    firstName: 'Mustafe',
    lastName: 'Ismaaciil Jaamac',
    age: 34,
    gender: 'Male',
    bloodGroup: 'B+',
    phone: '+252 63 4109823',
    email: 'mustafe.jama@outlook.com',
    emergencyContactName: 'Khadra Ismaaciil',
    emergencyContactPhone: '+252 63 4882100',
    countryCity: 'Borama, Somaliland',
    destinationCountry: 'Kenya (Nairobi - Aga Khan)',
    primaryCondition: 'Bilateral Staghorn Renal Calculi & Hydronephrosis',
    specialtyRequired: 'Nephrology & Urology',
    languagePairRequired: 'Somali <-> English',
    assignedDoctorId: 'doc-4',
    assignedTranslatorId: 'trn-2',
    caseStatus: 'In Translation',
    triagePriority: 'Urgent',
    registrationDate: '2026-10-28',
    medicalHistoryNotes: 'Recurrent flank pain and hematuria. CT KUB demonstrates bilateral renal stones requiring PCNL intervention.',
    allergies: 'Contrast Dye (Mild)',
    consultationFee: 140,
    translationFee: 50,
    agencyFee: 100
  },
  {
    id: 'pat-4',
    patientCode: 'MB-PAT-2026-004',
    firstName: 'Sahra',
    lastName: 'Cabdillaahi Warsame',
    age: 63,
    gender: 'Female',
    bloodGroup: 'AB+',
    phone: '+253 77 821904',
    email: 'sahra.warsame@yahoo.com',
    emergencyContactName: 'Yusuf Warsame (Son)',
    emergencyContactPhone: '+253 77 610293',
    countryCity: 'Djibouti City, Djibouti',
    destinationCountry: 'Turkey (Ankara - Memorial)',
    primaryCondition: 'Stage IIB Invasive Ductal Breast Carcinoma',
    specialtyRequired: 'Oncology & Surgical Oncology',
    languagePairRequired: 'Arabic <-> English',
    assignedDoctorId: 'doc-3',
    assignedTranslatorId: 'trn-3',
    caseStatus: 'Completed',
    triagePriority: 'Critical / Emergency',
    registrationDate: '2026-10-05',
    medicalHistoryNotes: 'Histopathology and immunohistochemistry (ER+/PR+/HER2-) confirmed. Multidisciplinary tumor board plan finalized.',
    allergies: 'Latex',
    consultationFee: 220,
    translationFee: 90,
    agencyFee: 180
  },
  {
    id: 'pat-5',
    patientCode: 'MB-PAT-2026-005',
    firstName: 'khalid',
    lastName: 'Sheekh Cumar',
    age: 29,
    gender: 'Male',
    bloodGroup: 'O-',
    phone: '+252 63 4771234',
    email: 'khalid.omar@gmail.com',
    emergencyContactName: 'Cumar Sheekh',
    emergencyContactPhone: '+252 63 4779988',
    countryCity: 'Burao, Somaliland',
    destinationCountry: 'Local Specialist Clinic',
    primaryCondition: 'Anterior Cruciate Ligament (ACL) Complete Tear',
    specialtyRequired: 'Orthopedics & Sports Medicine',
    languagePairRequired: 'Somali <-> English',
    caseStatus: 'Pending Triage',
    triagePriority: 'Routine',
    registrationDate: '2026-11-04',
    medicalHistoryNotes: 'Sports injury to right knee 3 weeks ago. Positive Lachman test, awaiting orthopedic arthroscopy triage.',
    allergies: 'None',
    consultationFee: 100,
    translationFee: 40,
    agencyFee: 80
  }
];

export const INITIAL_DOCTORS: MedicalDoctor[] = [
  {
    id: 'doc-1',
    doctorCode: 'MB-DOC-101',
    firstName: 'Emre',
    lastName: 'Yilmaz',
    title: 'Prof. Dr.',
    specialty: 'Cardiology & Cardiac Surgery',
    department: 'Cardiovascular Medicine',
    hospitalAffiliation: 'Acibadem Maslak Hospital, Istanbul',
    country: 'Turkey',
    email: 'emre.yilmaz@acibadem.medibridge.org',
    phone: '+90 212 304 4400',
    licenseNumber: 'TR-MED-88412',
    consultationFee: 180,
    experienceYears: 22,
    languages: ['Turkish', 'English'],
    availability: 'Mon, Wed, Fri • 09:00 - 16:00',
    status: 'Active',
    digitalStampCode: 'STAMP-CARD-TR-88412'
  },
  {
    id: 'doc-2',
    doctorCode: 'MB-DOC-102',
    firstName: 'Hodan',
    lastName: 'Duale',
    title: 'Prof. Dr.',
    specialty: 'Neurology & Spine Surgery',
    department: 'Neurosciences',
    hospitalAffiliation: 'Medi-Bridge Specialist Center & Apollo Partner',
    country: 'Somaliland / India',
    email: 'hodan.duale@medibridge.health',
    phone: '+252 63 4001122',
    licenseNumber: 'SL-MED-10944',
    consultationFee: 150,
    experienceYears: 16,
    languages: ['Somali', 'English', 'Arabic'],
    availability: 'Sun - Thu • 08:30 - 17:00',
    status: 'Active',
    digitalStampCode: 'STAMP-NEURO-SL-10944'
  },
  {
    id: 'doc-3',
    doctorCode: 'MB-DOC-103',
    firstName: 'Rajesh',
    lastName: 'Sharma',
    title: 'Dr.',
    specialty: 'Oncology & Surgical Oncology',
    department: 'Comprehensive Cancer Care',
    hospitalAffiliation: 'Apollo Indraprastha Hospital, New Delhi',
    country: 'India',
    email: 'r.sharma@apollohospitals.medibridge.org',
    phone: '+91 11 2692 5858',
    licenseNumber: 'IN-MCI-55291',
    consultationFee: 220,
    experienceYears: 19,
    languages: ['English', 'Hindi'],
    availability: 'Tue, Thu, Sat • 10:00 - 18:00',
    status: 'Active',
    digitalStampCode: 'STAMP-ONCO-IN-55291'
  },
  {
    id: 'doc-4',
    doctorCode: 'MB-DOC-104',
    firstName: 'tariq',
    lastName: 'Al-Mansoor',
    title: 'Dr.',
    specialty: 'Nephrology & Urology',
    department: 'Renal Sciences & Transplant',
    hospitalAffiliation: 'Aga Khan University Hospital, Nairobi',
    country: 'Kenya',
    email: 'tariq.mansoor@aku.medibridge.org',
    phone: '+254 20 366 2000',
    licenseNumber: 'KE-KMPDC-33109',
    consultationFee: 140,
    experienceYears: 14,
    languages: ['Arabic', 'English', 'Swahili'],
    availability: 'Mon - Fri • 09:00 - 17:00',
    status: 'Active',
    digitalStampCode: 'STAMP-RENAL-KE-33109'
  }
];

export const INITIAL_TRANSLATORS: MedicalTranslator[] = [
  {
    id: 'trn-1',
    translatorCode: 'MB-TRN-201',
    firstName: 'Hamse',
    lastName: 'CabdiQaadir',
    email: 'hamse.trn@medibridge.health',
    phone: '+90 534 891 2210',
    languagePairs: ['Somali <-> Turkish', 'Somali <-> English'],
    certificationLevel: 'Certified Medical Interpreter (CMI)',
    ratePerWord: 0.08,
    ratePerConsult: 45,
    completedCases: 148,
    status: 'Available'
  },
  {
    id: 'trn-2',
    translatorCode: 'MB-TRN-202',
    firstName: 'Nasteexo',
    lastName: 'Maxamuud Cilmi',
    email: 'nasteexo.trn@medibridge.health',
    phone: '+252 63 4229811',
    languagePairs: ['Somali <-> English', 'Arabic <-> Somali'],
    certificationLevel: 'Senior Clinical Translator',
    ratePerWord: 0.07,
    ratePerConsult: 40,
    completedCases: 215,
    status: 'In Live Consult'
  },
  {
    id: 'trn-3',
    translatorCode: 'MB-TRN-203',
    firstName: 'Yاسين (Yasin)',
    lastName: 'Al-Harbi',
    email: 'yasin.trn@medibridge.health',
    phone: '+253 77 119022',
    languagePairs: ['Arabic <-> English', 'Arabic <-> Turkish'],
    certificationLevel: 'Sworn Medical Translator',
    ratePerWord: 0.09,
    ratePerConsult: 50,
    completedCases: 94,
    status: 'Translating Dossier'
  }
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    appointmentCode: 'APT-2026-881',
    patientId: 'pat-1',
    patientName: 'Cabdiraxmaan Maxamed Cali',
    doctorId: 'doc-1',
    doctorName: 'Prof. Dr. Emre Yilmaz',
    specialty: 'Cardiology & Cardiac Surgery',
    translatorId: 'trn-1',
    translatorName: 'Hamse CabdiQaadir',
    languagePair: 'Somali <-> Turkish',
    date: '2026-11-08',
    time: '11:00 AM',
    durationMinutes: 45,
    type: 'Telemedicine Video Consult',
    status: 'Scheduled',
    roomOrLink: 'Tele-Bridge Room #01 (Encrypted HD)',
    soapSubjective: '58yo male complains of retrosternal chest tightness on walking 100 meters, relieved by rest. History of DM2 and HTN.',
    soapObjective: 'BP: 148/92 mmHg, HR: 84 bpm. ECG shows ST-segment depression in leads V4-V6. Echo LVEF 48%. Coronary Angiogram shows 85% LAD stenosis, 80% LCx, 90% RCA.',
    soapAssessment: 'Severe Triple-Vessel Coronary Artery Disease (CAD) with stable angina pectoris.',
    soapPlan: 'Recommend Coronary Artery Bypass Grafting (CABG x3) in Istanbul. Continue dual antiplatelet therapy until surgical admission protocol.',
    icd10Code: 'I25.10 - Atherosclerotic heart disease of native coronary artery',
    doctorStampVerified: true,
    prescriptions: [
      {
        id: 'rx-1',
        medicationName: 'Aspirin (Acetylsalicylic Acid)',
        dosage: '81 mg',
        route: 'Oral (PO)',
        frequency: 'Once daily (OD) after lunch',
        duration: '30 Days',
        instructions: 'Stop 5 days prior to scheduled CABG surgery as advised.'
      },
      {
        id: 'rx-2',
        medicationName: 'Atorvastatin Calcium',
        dosage: '40 mg',
        route: 'Oral (PO)',
        frequency: 'Once daily at bedtime (HS)',
        duration: '90 Days',
        instructions: 'Monitor liver enzymes and lipid profile.'
      },
      {
        id: 'rx-3',
        medicationName: 'Bisoprolol Fumarate',
        dosage: '5 mg',
        route: 'Oral (PO)',
        frequency: 'Once daily in the morning',
        duration: '30 Days',
        instructions: 'Hold if heart rate < 55 bpm or systolic BP < 100 mmHg.'
      }
    ]
  },
  {
    id: 'apt-2',
    appointmentCode: 'APT-2026-882',
    patientId: 'pat-2',
    patientName: 'Xaawo Xasan Nuur',
    doctorId: 'doc-2',
    doctorName: 'Prof. Dr. Hodan Duale',
    specialty: 'Neurology & Spine Surgery',
    translatorId: 'trn-2',
    translatorName: 'Nasteexo Maxamuud Cilmi',
    languagePair: 'Somali <-> English',
    date: '2026-11-09',
    time: '02:30 PM',
    durationMinutes: 30,
    type: 'In-Person Clinic',
    status: 'Checked-In',
    roomOrLink: 'Neuro-Spine Suite B2, Hargeisa',
    soapSubjective: 'Patient reports shooting pain down the left leg (sciatica) and numbness in the L5 dermatome.',
    soapObjective: 'Positive Straight Leg Raise (SLR) at 35 degrees on left. Mild weakness in left great toe dorsiflexion (4/5). Lumbar MRI shows paracentral L4-L5 disc extrusion.',
    soapAssessment: 'Lumbar intervertebral disc disorder with radiculopathy.',
    soapPlan: 'Trial of targeted epidural steroid injection vs minimally invasive microdiscectomy.',
    icd10Code: 'M51.16 - Intervertebral disc disorders with radiculopathy, lumbar region',
    doctorStampVerified: true,
    prescriptions: [
      {
        id: 'rx-4',
        medicationName: 'Pregabalin (Lyrica)',
        dosage: '75 mg',
        route: 'Oral (PO)',
        frequency: 'Twice daily (BID)',
        duration: '21 Days',
        instructions: 'May cause mild drowsiness; take with water.'
      },
      {
        id: 'rx-5',
        medicationName: 'Celecoxib',
        dosage: '200 mg',
        route: 'Oral (PO)',
        frequency: 'Once daily after food',
        duration: '10 Days',
        instructions: 'Take with meals to protect gastric mucosa.'
      }
    ]
  },
  {
    id: 'apt-3',
    appointmentCode: 'APT-2026-883',
    patientId: 'pat-4',
    patientName: 'Sahra Cabdillaahi Warsame',
    doctorId: 'doc-3',
    doctorName: 'Dr. Rajesh Sharma',
    specialty: 'Oncology & Surgical Oncology',
    translatorId: 'trn-3',
    translatorName: 'Yasin Al-Harbi',
    languagePair: 'Arabic <-> English',
    date: '2026-11-05',
    time: '04:00 PM',
    durationMinutes: 60,
    type: 'International Referral Review',
    status: 'Completed',
    roomOrLink: 'Tumor Board Tele-Room #04',
    soapSubjective: '63yo female referred for post-biopsy staging and surgical oncology roadmap.',
    soapObjective: 'PET-CT shows hypermetabolic 2.8cm lesion in right upper outer quadrant with 1 ipsilateral axillary node. No distant metastasis.',
    soapAssessment: 'Stage IIB (T2N1M0) ER+/PR+ Invasive Ductal Carcinoma of Right Breast.',
    soapPlan: '4 cycles of neoadjuvant chemotherapy followed by breast-conserving surgery and endocrine therapy.',
    icd10Code: 'C50.411 - Malignant neoplasm of upper-outer quadrant of right female breast',
    doctorStampVerified: true,
    prescriptions: [
      {
        id: 'rx-6',
        medicationName: 'Letrozole',
        dosage: '2.5 mg',
        route: 'Oral (PO)',
        frequency: 'Once daily',
        duration: '90 Days',
        instructions: 'Adjuvant endocrine protocol.'
      }
    ]
  }
];

export const INITIAL_DIAGNOSTIC_REPORTS: DiagnosticReport[] = [
  {
    id: 'diag-1',
    reportCode: 'LAB-2026-409',
    patientId: 'pat-1',
    patientName: 'Cabdiraxmaan Maxamed Cali',
    patientCode: 'MB-PAT-2026-001',
    orderingDoctorId: 'doc-1',
    orderingDoctorName: 'Prof. Dr. Emre Yilmaz',
    category: 'Cardiology (ECG / Echo)',
    testTitle: 'Comprehensive Cardiac Biomarkers, Lipid Panel & HbA1c',
    sampleOrExamDate: '2026-11-06',
    resultDate: '2026-11-07',
    status: 'Translated & Verified',
    clinicalSummary: 'Elevated LDL cholesterol and suboptimal glycemic control (HbA1c 8.1%) in a patient with triple-vessel coronary artery disease. High-sensitivity Troponin I is mildly elevated but stable.',
    radiologyFindings: 'Transthoracic Echocardiogram (TTE): Mild left ventricular hypertrophy, regional wall motion abnormality in anterior wall, LVEF estimated at 48%. Mild mitral regurgitation.',
    conclusionDiagnosis: 'Dyslipidemia & Uncontrolled Type 2 Diabetes with Ischemic Cardiomyopathy (LVEF 48%).',
    originalLanguage: 'Turkish',
    translatedLanguage: 'Somali',
    translatedSummary: 'WARBIXINTA BAADHITAANKA WADNAHA & DHIIGGA:\n1. Heerka Sonkorta Dhiigga ee saddexdii bilood (HbA1c) waa 8.1%, taasoo muujinaysa in sonkortu u baahan tahay xakameyn adag ka hor qalliinka.\n2. Subagga dhiigga ee xun (LDL Cholesterol) waa 164 mg/dL (Wuu sareeyaa).\n3. Echo-ga Wadnaha: Awoodda tuurista dhiigga ee wadnaha (LVEF) waa 48%. Waxaa lagu taliyay qalliinka xididdada wadnaha (CABG) iyo daawaynta subagga dhiigga.',
    translatorId: 'trn-1',
    translatorName: 'Hamse CabdiQaadir',
    verifiedByDoctor: true,
    doctorDigitalSignature: 'SIGNED-PROFDREMREYILMAZ-88412',
    parameters: [
      { parameter: 'HbA1c (Glycated Hemoglobin)', resultValue: '8.1', unit: '%', referenceRange: '4.0 - 5.6', flag: 'High' },
      { parameter: 'Fasting Blood Glucose', resultValue: '168', unit: 'mg/dL', referenceRange: '70 - 99', flag: 'High' },
      { parameter: 'LDL Cholesterol', resultValue: '164', unit: 'mg/dL', referenceRange: '< 100', flag: 'High' },
      { parameter: 'HDL Cholesterol', resultValue: '36', unit: 'mg/dL', referenceRange: '> 40', flag: 'Low' },
      { parameter: 'Total Triglycerides', resultValue: '215', unit: 'mg/dL', referenceRange: '< 150', flag: 'High' },
      { parameter: 'hs-Troponin I', resultValue: '0.06', unit: 'ng/mL', referenceRange: '< 0.04', flag: 'High' },
      { parameter: 'Hemoglobin (Hb)', resultValue: '14.1', unit: 'g/dL', referenceRange: '13.5 - 17.5', flag: 'Normal' },
      { parameter: 'Serum Creatinine', resultValue: '1.1', unit: 'mg/dL', referenceRange: '0.7 - 1.3', flag: 'Normal' }
    ]
  },
  {
    id: 'diag-2',
    reportCode: 'RAD-2026-512',
    patientId: 'pat-2',
    patientName: 'Xaawo Xasan Nuur',
    patientCode: 'MB-PAT-2026-002',
    orderingDoctorId: 'doc-2',
    orderingDoctorName: 'Prof. Dr. Hodan Duale',
    category: 'Radiology (MRI / CT / X-Ray)',
    testTitle: 'MRI Lumbosacral Spine (T1/T2 Sagittal & Axial Sequences)',
    sampleOrExamDate: '2026-11-04',
    resultDate: '2026-11-05',
    status: 'Translated & Verified',
    clinicalSummary: 'Loss of normal lumbar lordosis due to paraspinal muscle spasm. Desiccation of L4-L5 and L5-S1 intervertebral discs.',
    radiologyFindings: 'At L4-L5 level: Left paracentral disc extrusion measuring 7.5 x 9.0 mm causing severe compression of the traversing left L5 nerve root and moderate central canal stenosis. Conus medullaris terminates normally at L1.',
    conclusionDiagnosis: 'L4-L5 Left Paracentral Disc Extrusion with Severe Left L5 Nerve Root Compression.',
    originalLanguage: 'English',
    translatedLanguage: 'Somali',
    translatedSummary: 'NATIIJADA BAADHITAANKA MRI-GA DHABARKA (LUMBOSACRAL MRI):\n• Lafaha dhabarka ee L4-L5: Waxaa jira carjawda u dhaxaysa lafaha oo soo baxday (Disc Herniation - 7.5x9mm) taasoo cadaadis xooggan ku haysa neerfaha lugta bidix (Left L5 nerve root).\n• Qaybta sare ee xangullada (Conus Medullaris) waa caadi.\n• Talo Caafimaad: Bukaanku wuxuu u baahan yahay qiimayn dhakhtarka neerfaha iyo lafaha dhabarka si looga qaado cadaadiska neerfaha.',
    translatorId: 'trn-2',
    translatorName: 'Nasteexo Maxamuud Cilmi',
    verifiedByDoctor: true,
    doctorDigitalSignature: 'SIGNED-PROFDRHODANDUALE-10944',
    parameters: [
      { parameter: 'L4-L5 Canal Diameter', resultValue: '7.2', unit: 'mm', referenceRange: '> 12.0', flag: 'Critical' },
      { parameter: 'Disc Extrusion Size', resultValue: '9.0', unit: 'mm', referenceRange: '0.0', flag: 'High' },
      { parameter: 'Serum Calcium', resultValue: '9.4', unit: 'mg/dL', referenceRange: '8.5 - 10.2', flag: 'Normal' },
      { parameter: 'Vitamin D (25-OH)', resultValue: '18.5', unit: 'ng/mL', referenceRange: '30.0 - 100.0', flag: 'Low' }
    ]
  },
  {
    id: 'diag-3',
    reportCode: 'LAB-2026-618',
    patientId: 'pat-3',
    patientName: 'Mustafe Ismaaciil Jaamac',
    patientCode: 'MB-PAT-2026-003',
    orderingDoctorId: 'doc-4',
    orderingDoctorName: 'Dr. Tariq Al-Mansoor',
    category: 'Biochemistry & Renal Panel',
    testTitle: 'Renal Function Panel (RFT), Electrolytes & Non-Contrast CT KUB',
    sampleOrExamDate: '2026-11-07',
    resultDate: '2026-11-08',
    status: 'Critical Alert',
    clinicalSummary: 'Elevated serum creatinine (2.4 mg/dL) and blood urea nitrogen indicating obstructive nephropathy secondary to bilateral renal calculi.',
    radiologyFindings: 'CT KUB: Right renal pelvis staghorn calculus measuring 24mm with grade II hydronephrosis. Left lower pole calculus measuring 11mm.',
    conclusionDiagnosis: 'Obstructive Uropathy & Acute-on-Chronic Kidney Injury secondary to Staghorn Calculus.',
    originalLanguage: 'English',
    translatedLanguage: 'Somali',
    translatedSummary: 'WARBIXINTA SHAQADA KELYAHA & CT-SCAN:\n• Heerka Creatinine-ka dhiigga ayaa kacsan (2.4 mg/dL), taasoo muujinaysa in dhagaxaanta kelyuhu ay caqabad ku yihiin shaqada sifaynta kelyaha.\n• Kelyaha Midig: Dhagax weyn (24mm) oo sababay barar biyood (Grade II Hydronephrosis).\n• Talo Degdeg ah: Waa in si degdeg ah loo sameeyo qalliinka lagu burburinayo dhagaxa (PCNL) si loo badbaadiyo shaqada kelyaha.',
    translatorId: 'trn-2',
    translatorName: 'Nasteexo Maxamuud Cilmi',
    verifiedByDoctor: true,
    doctorDigitalSignature: 'SIGNED-DRTARIQALMANSOOR-33109',
    parameters: [
      { parameter: 'Serum Creatinine', resultValue: '2.4', unit: 'mg/dL', referenceRange: '0.7 - 1.3', flag: 'Critical' },
      { parameter: 'Blood Urea Nitrogen (BUN)', resultValue: '48', unit: 'mg/dL', referenceRange: '7 - 20', flag: 'High' },
      { parameter: 'eGFR (Filtration Rate)', resultValue: '34', unit: 'mL/min', referenceRange: '> 90', flag: 'Low' },
      { parameter: 'Serum Uric Acid', resultValue: '8.6', unit: 'mg/dL', referenceRange: '3.5 - 7.2', flag: 'High' },
      { parameter: 'Serum Potassium (K+)', resultValue: '5.3', unit: 'mmol/L', referenceRange: '3.5 - 5.1', flag: 'High' },
      { parameter: 'White Blood Cells (WBC)', resultValue: '11.8', unit: 'x10^3/uL', referenceRange: '4.5 - 11.0', flag: 'High' }
    ]
  }
];

export const INITIAL_STUDENTS: Student[] = [
  { id: 'pat-1', studentId: 'MB-PAT-2026-001', firstName: 'Cabdiraxmaan', lastName: 'Maxamed Cali', email: 'cabdiraxmaan.cali@gmail.com', grade: 'In-Patient Referral', faculty: 'Cardiology', program: 'Cardiac Surgery', year: 1, semester: 1, enrollmentYear: '2026', enrollmentDate: '2026-10-18', status: 'Active', tuitionFee: 405 },
  { id: 'pat-2', studentId: 'MB-PAT-2026-002', firstName: 'Xaawo', lastName: 'Xasan Nuur', email: 'xaawo.nuur@gmail.com', grade: 'Out-Patient', faculty: 'Neurology', program: 'Spine Care', year: 1, semester: 1, enrollmentYear: '2026', enrollmentDate: '2026-10-22', status: 'Active', tuitionFee: 330 },
  { id: 'pat-3', studentId: 'MB-PAT-2026-003', firstName: 'Mustafe', lastName: 'Ismaaciil Jaamac', email: 'mustafe.jama@outlook.com', grade: 'Urgent Referral', faculty: 'Nephrology', program: 'Urology', year: 1, semester: 1, enrollmentYear: '2026', enrollmentDate: '2026-10-28', status: 'Active', tuitionFee: 290 },
];

export const INITIAL_INSTRUCTORS: Instructor[] = [
  { id: 'doc-1', firstName: 'Emre', lastName: 'Yilmaz', email: 'emre.yilmaz@medibridge.health', subject: 'Cardiology & Cardiac Surgery', faculty: 'Cardiology', program: 'Cardiovascular Medicine', phone: '+90 212 304 4400', status: 'Active', salary: 6500, joinDate: '2021-01-15', avatarUrl: '' },
  { id: 'doc-2', firstName: 'Hodan', lastName: 'Duale', email: 'hodan.duale@medibridge.health', subject: 'Neurology & Spine Surgery', faculty: 'Neurology', program: 'Neurosciences', phone: '+252 63 4001122', status: 'Active', salary: 5800, joinDate: '2022-03-10', avatarUrl: '' },
  { id: 'trn-1', firstName: 'Hamse', lastName: 'CabdiQaadir', email: 'hamse.trn@medibridge.health', subject: 'Medical Interpreter (Somali/Turkish)', faculty: 'Medical Translation', program: 'Language Services', phone: '+90 534 891 2210', status: 'Active', salary: 2200, joinDate: '2023-05-01', avatarUrl: '' },
  { id: 'trn-2', firstName: 'Nasteexo', lastName: 'Maxamuud', email: 'nasteexo.trn@medibridge.health', subject: 'Senior Clinical Translator (Somali/English)', faculty: 'Medical Translation', program: 'Language Services', phone: '+252 63 4229811', status: 'Active', salary: 2100, joinDate: '2023-07-12', avatarUrl: '' },
];

export const INITIAL_COURSES: Course[] = [
  { id: '1', name: 'Comprehensive Cardiac Evaluation', code: 'CARD-101', faculty: 'Cardiology', program: 'Cardiac Care', credits: 4, description: 'Full diagnostic workup and surgical consultation.', year: 1, semester: 1, instructorIds: ['doc-1'], roomIds: ['1'] },
  { id: '2', name: 'Neurosurgical Spine Protocol', code: 'NEUR-202', faculty: 'Neurology', program: 'Spine Care', credits: 3, description: 'MRI evaluation and radiculopathy management.', year: 1, semester: 1, instructorIds: ['doc-2'], roomIds: ['2'] },
];

export const INITIAL_EXAMS: Exam[] = [
  { id: '1', courseId: '1', subject: 'Cardiac Diagnostic Panel', date: '2026-11-06', durationMinutes: 60, totalMarks: 100, instructorId: 'doc-1', faculty: 'Cardiology', program: 'Cardiac Care', year: 1, semester: 1 },
];

export const INITIAL_EXAM_RESULTS: ExamResult[] = [
  { id: '1', examId: '1', studentId: 'pat-1', score: 92, date: '2026-11-07' },
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  { id: '1', date: '2026-11-08', studentId: 'pat-1', status: 'Present' },
];

export const INITIAL_BEHAVIOR_RECORDS: BehaviorRecord[] = [
  { id: '1', studentId: 'pat-1', date: '2026-11-06', type: 'Positive', description: 'Patient completed pre-consultation cardiac biomarkers and ECG screening.', reporter: 'Prof. Dr. Emre Yilmaz' },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  { 
    id: 'tx-101', 
    date: '2026-11-01', 
    description: 'Patient Intake, Specialist Cardiology Review & Somali-Turkish Dossier Translation', 
    amount: 405, 
    totalAmount: 405, 
    balance: 0, 
    type: 'Income', 
    category: 'Consultation & Referral', 
    relatedName: 'Cabdiraxmaan Maxamed Cali', 
    personId: 'pat-1', 
    accountingClassification: 'Accounts Receivable', 
    period: 'Nov 2026',
    paymentMethod: 'Zaad',
    reference: 'ZAAD-8829104',
    status: 'Settled',
    agencyIntakeFee: 150,
    doctorReviewFee: 180,
    translationFee: 75,
    adminOverheadFee: 0
  },
  { 
    id: 'tx-102', 
    date: '2026-11-03', 
    description: 'Neurology Spine Consultation, MRI Review & Clinical Translation', 
    amount: 330, 
    totalAmount: 330, 
    balance: 0, 
    type: 'Income', 
    category: 'Diagnostic & Lab', 
    relatedName: 'Xaawo Xasan Nuur', 
    personId: 'pat-2', 
    accountingClassification: 'Accounts Receivable', 
    period: 'Nov 2026',
    paymentMethod: 'e-Dahab',
    reference: 'EDB-4491820',
    status: 'Settled',
    agencyIntakeFee: 120,
    doctorReviewFee: 150,
    translationFee: 60,
    adminOverheadFee: 0
  },
  { 
    id: 'tx-103', 
    date: '2026-11-05', 
    description: 'Oncology Tumor Board Referral & Sworn Medical Translation Package', 
    amount: 490, 
    totalAmount: 490, 
    balance: 0, 
    type: 'Income', 
    category: 'International Referral', 
    relatedName: 'Sahra Cabdillaahi Warsame', 
    personId: 'pat-4', 
    accountingClassification: 'Accounts Receivable', 
    period: 'Nov 2026',
    paymentMethod: 'Bank Transfer',
    reference: 'SWIFT-9920184',
    status: 'Settled',
    agencyIntakeFee: 180,
    doctorReviewFee: 220,
    translationFee: 90,
    adminOverheadFee: 0
  },
  { 
    id: 'tx-104', 
    date: '2026-11-06', 
    description: 'Monthly Specialist & Medical Interpreter Disbursement', 
    amount: 420, 
    totalAmount: 420, 
    balance: 0, 
    type: 'Payroll', 
    category: 'Salary', 
    relatedName: 'Hamse CabdiQaadir (CMI)', 
    personId: 'trn-1', 
    accountingClassification: 'Payroll Payable', 
    period: 'Nov 2026',
    paymentMethod: 'Bank Transfer',
    reference: 'PAY-2026-1104',
    status: 'Settled'
  }
];

export const INITIAL_FACULTIES: Faculty[] = [
  { id: '1', name: 'Cardiology', code: 'CARD', dean: 'Prof. Dr. Emre Yilmaz', budget: 500000, programs: [
      { name: 'Interventional Cardiology', durationYears: 4, semestersPerYear: 2 },
      { name: 'Cardiothoracic Surgery', durationYears: 4, semestersPerYear: 2 }
  ]},
  { id: '2', name: 'Neurology', code: 'NEUR', dean: 'Prof. Dr. Hodan Duale', budget: 450000, programs: [
      { name: 'Neurosurgery & Spine', durationYears: 4, semestersPerYear: 2 }
  ]},
  { id: '3', name: 'Oncology', code: 'ONCO', dean: 'Dr. Rajesh Sharma', budget: 600000, programs: [
      { name: 'Medical & Surgical Oncology', durationYears: 4, semestersPerYear: 2 }
  ]},
  { id: '4', name: 'Nephrology', code: 'NEPH', dean: 'Dr. Tariq Al-Mansoor', budget: 400000, programs: [
      { name: 'Renal Sciences & Urology', durationYears: 4, semestersPerYear: 2 }
  ]},
  { id: '5', name: 'Medical Translation', code: 'TRNS', dean: 'Hamse CabdiQaadir', budget: 250000, programs: [
      { name: 'Clinical Interpretation & Localization', durationYears: 2, semestersPerYear: 2 }
  ]}
];

export const INITIAL_ROOMS: Room[] = [
  { id: '1', name: 'Tele-Bridge Consult Room 1', capacity: 10, type: 'Office', building: 'Clinical Wing A' },
  { id: '2', name: 'Diagnostic & MRI Suite B2', capacity: 25, type: 'Lab', building: 'Diagnostic Center' },
];

export const INITIAL_SHIFTS: Shift[] = [
  { id: '1', name: 'Morning Clinical Shift', startTime: '08:00', endTime: '16:00' },
  { id: '2', name: 'Evening Emergency Shift', startTime: '16:00', endTime: '23:59' },
];

export const INITIAL_CLASSES: SchoolClass[] = [
  {
    id: '1',
    name: 'CARD-COHORT-A',
    faculty: 'Cardiology',
    program: 'Interventional Cardiology',
    year: 1,
    semester: 1,
    startDate: '2026-01-01',
    instructorId: 'doc-1',
    courseIds: ['1'],
    shiftId: '1',
    roomId: '1',
    studentIds: ['pat-1'],
    examIds: ['1']
  }
];

export const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [
  {
    id: '1',
    employeeId: 'doc-2',
    type: 'Annual',
    startDate: '2026-12-01',
    endDate: '2026-12-10',
    days: 10,
    reason: 'International Medical Conference in Istanbul',
    status: 'Approved',
    appliedOn: '2026-11-01',
    approvedBy: 'Admin'
  },
  {
    id: '2',
    employeeId: 'trn-1',
    type: 'Casual',
    startDate: '2026-11-20',
    endDate: '2026-11-22',
    days: 3,
    reason: 'Family Medical Accompaniment',
    status: 'Pending',
    appliedOn: '2026-11-06'
  }
];

export const INITIAL_JOB_VACANCIES: JobVacancy[] = [
  {
    id: '1',
    title: 'Senior Consultant - Orthopedic & Trauma Surgery',
    department: 'Medicine',
    type: 'Full-time',
    location: 'Hargeisa Main Hospital / Tele-Consult',
    status: 'Open',
    postedDate: '2026-10-15',
    closingDate: '2026-12-15',
    applicantsCount: 9,
    description: 'Seeking board-certified Orthopedic Surgeon for regional consultations and international surgical triage.'
  },
  {
    id: '2',
    title: 'Certified Medical Interpreter (Somali <-> Turkish)',
    department: 'Health Sciences',
    type: 'Full-time',
    location: 'Istanbul Liaison Office / Remote',
    status: 'Open',
    postedDate: '2026-10-25',
    closingDate: '2026-11-30',
    applicantsCount: 14,
    description: 'Translate clinical dossiers, pathology reports, and provide live video interpretation for patients.'
  }
];

export const COLOR_PRESETS = [
  { name: 'Clinical Deep Blue', color: '#1e40af', dark: '#1e3a8a' },
  { name: 'Surgical Teal', color: '#0f766e', dark: '#115e59' },
  { name: 'Emergency Crimson', color: '#991b1b', dark: '#7f1d1d' },
  { name: 'Executive Slate', color: '#334155', dark: '#1e293b' },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-101',
    userId: 'admin-1',
    username: 'admin',
    action: 'LOGIN',
    entity: 'Authentication',
    details: 'Super Admin Dr. Liban Farah authenticated via HIPAA/PHI compliant clinical security gateway.',
    affectedNode: 'System -> Auth Gateway',
    ipAddress: '197.234.12.44',
    macAddress: 'F4:D4:88:5A:19:2C',
    device: 'Desktop Console (Chrome / macOS)',
    timestamp: '2026-11-08 08:30:15',
    status: 'Success'
  },
  {
    id: 'log-102',
    userId: 'triage-1',
    username: 'triage',
    action: 'CREATE',
    entity: 'Patient',
    details: 'Registered new urgent cardiac referral patient Cabdiraxmaan Maxamed Cali [MB-PAT-2026-001] and assigned to Prof. Dr. Emre Yilmaz.',
    affectedNode: 'Patients -> Case Triage',
    ipAddress: '197.234.12.82',
    macAddress: '00:1E:67:8B:D3:45',
    device: 'Desktop Console (Firefox / Windows)',
    timestamp: '2026-11-08 09:14:22',
    status: 'Success'
  },
  {
    id: 'log-103',
    userId: 'cmo-1',
    username: 'doctor',
    action: 'CREATE',
    entity: 'DiagnosticReport',
    details: 'Verified and digitally signed MRI Lumbosacral Spine report [RAD-2026-512] with Somali clinical translation for Xaawo Xasan Nuur.',
    affectedNode: 'Diagnostics -> Lab & Radiology Results',
    ipAddress: '197.234.12.19',
    macAddress: 'E8:6A:64:1C:78:9A',
    device: 'Desktop Console (Edge / Windows)',
    timestamp: '2026-11-08 10:02:44',
    status: 'Success'
  },
  {
    id: 'log-104',
    userId: 'usr-sec-bot',
    username: 'SYSTEM_BOT',
    action: 'SECURITY_EVENT',
    entity: 'PHI Protection',
    details: 'Blocked unauthorized external IP attempt to access restricted patient medical dossiers.',
    affectedNode: 'Security -> PHI Firewall',
    ipAddress: '41.223.109.15',
    macAddress: '70:85:C2:59:E4:10',
    device: 'Automated Guard',
    timestamp: '2026-11-08 10:45:30',
    status: 'Failed'
  }
];

export const INITIAL_CERTIFICATES: Certificate[] = [];
export const INITIAL_CERTIFICATE_TEMPLATES: CertificateTemplate[] = [];
