import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Search,
  Plus,
  MapPin,
  Phone,
  Mail,
  Globe,
  Stethoscope,
  Users,
  BedDouble,
  ShieldCheck,
  Eye,
  Edit3,
  Trash2,
  X,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  Plane,
  HeartPulse,
  LayoutGrid,
  List,
  Layers,
  UserCheck,
  Activity,
  Upload,
  Image as ImageIcon,
  RotateCcw
} from 'lucide-react';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { useData } from '../services/dataService';
import { Hospital, HospitalDepartment, HospitalDoctorRosterItem, MedicalDoctor } from '../types';
import { DeletionAuditModal, DeletionAuditTarget } from '../components/DeletionAuditModal';

const getDocDisplayName = (d: MedicalDoctor) =>
  d.fullName || `${d.title ? `${d.title} ` : ''}${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Specialist Doctor';

const LOGO_PALETTES = [
  'from-sky-600 to-blue-700 ring-sky-500/20',
  'from-emerald-600 to-teal-700 ring-emerald-500/20',
  'from-indigo-600 to-blue-800 ring-indigo-500/20',
  'from-cyan-600 to-sky-700 ring-cyan-500/20',
  'from-slate-700 to-slate-900 ring-slate-500/20'
];

const getHospitalMonogram = (hosp: Hospital) => {
  const source = (hosp.shortName || hosp.name || 'H')
    .replace(/^(Hospital|Cisbitaalka|Dr\.?)\s+/i, '')
    .trim();
  const words = source
    .split(/[\s,-]+/)
    .filter(w => w.length > 1 && !['of', 'and', 'the', 'for'].includes(w.toLowerCase()));
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
};

const HospitalLogo: React.FC<{ hospital: Hospital; size?: 'sm' | 'md' | 'lg' }> = ({ hospital, size = 'sm' }) => {
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [hospital.logoUrl]);
  const hash = (hospital.hospitalCode || hospital.id || hospital.name)
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = LOGO_PALETTES[hash % LOGO_PALETTES.length];
  const monogram = getHospitalMonogram(hospital);

  const dims =
    size === 'lg'
      ? 'w-12 h-12 sm:w-14 sm:h-14 rounded-xl text-sm'
      : size === 'md'
        ? 'w-11 h-11 rounded-xl text-xs'
        : 'w-10 h-10 rounded-xl text-[11px]';

  if (hospital.logoUrl && !imgError) {
    return (
      <div className={`${dims} bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 p-1 shadow-2xs`}>
        <img
          src={hospital.logoUrl}
          alt={`${hospital.name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} bg-gradient-to-br ${palette} text-white font-display font-extrabold tracking-tight flex flex-col items-center justify-center shrink-0 ring-2 shadow-xs relative overflow-hidden`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="w-3 h-3 text-white/85 mb-0.5"
        fill="currentColor"
      >
        <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" />
      </svg>
      <span className="leading-none tracking-wider font-mono text-[9px] font-bold opacity-95">
        {monogram}
      </span>
    </div>
  );
};

export const Hospitals: React.FC = () => {
  const {
    hospitals,
    doctors,
    patients,
    addHospital,
    updateHospital,
    deletionRequests,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    canAccessTab,
    getTabPermissions,
    theme,
    addNotification,
    financeSettings
  } = useData();
  const currSym = financeSettings?.currencySymbol || '$';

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

  const canViewHospitals = canAccessTab('hospitals', 'Hospital Network');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Hospital Profile Window State
  const [viewingHospitalId, setViewingHospitalId] = useState<string | null>(null);
  const [deleteAuditTarget, setDeleteAuditTarget] = useState<DeletionAuditTarget | null>(null);

  const pendingHospitalDeleteIds = useMemo(() => {
    const ids = new Set<string>();
    (deletionRequests || []).forEach(req => {
      if (req.status === 'Pending' && req.entityType === 'Hospital') {
        ids.add(req.entityId);
      }
    });
    return ids;
  }, [deletionRequests]);

  const openHospitalDeletionAudit = (hosp: Hospital) => {
    setDeleteAuditTarget({
      entityType: 'Hospital',
      entityId: hosp.id,
      entityName: hosp.name,
      subtitle: `${hosp.hospitalCode} · ${hosp.city}, ${hosp.country} · ${hosp.type}`
    });
  };
  const [profileTab, setProfileTab] = useState<'overview' | 'departments' | 'doctors' | 'referrals'>('overview');
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  // Add Department inline inside Profile
  const [showAddDeptForm, setShowAddDeptForm] = useState(false);
  const [newDeptForm, setNewDeptForm] = useState({
    name: '',
    headDoctor: '',
    bedCapacity: 20,
    floorOrWing: '',
    keyProcedures: ''
  });

  // Add Doctor inline inside Profile
  const [showAddDocForm, setShowAddDocForm] = useState(false);
  const [newDocForm, setNewDocForm] = useState({
    title: 'Dr.',
    firstName: '',
    lastName: '',
    specialty: '',
    department: '',
    licenseNumber: '',
    phone: '',
    email: '',
    languages: 'English, Somali',
    availability: 'Mon - Fri · 09:00 - 17:00',
    consultationFee: 160
  });

  // View / Edit / Delete Doctor inside Profile
  type HospitalDoctorItem = HospitalDoctorRosterItem & { isGlobalRegistry?: boolean };
  const [viewingHospitalDoctor, setViewingHospitalDoctor] = useState<HospitalDoctorItem | null>(null);
  const [editingHospitalDoctor, setEditingHospitalDoctor] = useState<HospitalDoctorItem | null>(null);
  const [deletingHospitalDoctor, setDeletingHospitalDoctor] = useState<HospitalDoctorItem | null>(null);
  const [editDocForm, setEditDocForm] = useState({
    title: '',
    firstName: '',
    lastName: '',
    specialty: '',
    department: '',
    licenseNumber: '',
    phone: '',
    email: '',
    languages: '',
    availability: '',
    consultationFee: 160,
    status: 'Active' as 'Active' | 'In Surgery / Busy' | 'On Leave'
  });

  // Create / Edit Hospital Popup Modal State
  const [isHospitalFormOpen, setIsHospitalFormOpen] = useState(false);
  const [editingHospital, setEditingHospital] = useState<Hospital | null>(null);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [hospitalForm, setHospitalForm] = useState({
    hospitalCode: '',
    name: '',
    shortName: '',
    logoUrl: '',
    type: 'International Referral Partner' as Hospital['type'],
    status: 'Verified Partner' as Hospital['status'],
    accreditations: 'JCI Accredited, ISO 9001:2015',
    establishedYear: 2015,
    overview: '',
    country: '',
    city: '',
    address: '',
    airportDistance: '',
    timezone: 'EAT (UTC+3)',
    phone: '',
    emergencyPhone: '',
    email: '',
    website: '',
    coordinatorName: '',
    coordinatorPhone: '',
    coordinatorEmail: '',
    bedCount: 150,
    icuBeds: 24,
    operatingTheaters: 8,
    emergency24x7: true,
    languagesSupported: 'English, Somali, Arabic',
    acceptedPaymentMethods: 'International Wire (SWIFT), Visa / Mastercard'
  });
  const [formDepartments, setFormDepartments] = useState<HospitalDepartment[]>([
    {
      id: `dep-${Date.now()}`,
      name: 'Cardiology & Internal Medicine',
      headDoctor: '',
      bedCapacity: 30,
      floorOrWing: 'Wing A · Floor 2',
      keyProcedures: ['Diagnostic Echocardiography', 'Coronary Care']
    }
  ]);
  const [deptDraft, setDeptDraft] = useState({
    name: '',
    headDoctor: '',
    bedCapacity: 20,
    floorOrWing: '',
    keyProcedures: ''
  });

  const perms = getTabPermissions('hospitals', 'Hospital Network');

  // Match doctors operating at a given hospital (from global doctors registry + hospital-embedded roster)
  const getHospitalDoctors = (hosp: Hospital): Array<HospitalDoctorRosterItem & { isGlobalRegistry?: boolean }> => {
    const hName = hosp.name.toLowerCase();
    const hShort = (hosp.shortName || '').toLowerCase();
    const hCity = hosp.city.toLowerCase();

    const matchedGlobal: Array<HospitalDoctorRosterItem & { isGlobalRegistry?: boolean }> = doctors
      .filter(d => {
        const aff = (d.hospitalAffiliation || '').toLowerCase();
        if (!aff) return false;
        return (
          aff.includes(hName) ||
          hName.includes(aff) ||
          (hShort && aff.includes(hShort)) ||
          (hCity && aff.includes(hCity) && aff.includes(hosp.name.split(' ')[0].toLowerCase()))
        );
      })
      .map(d => ({
        id: d.id,
        fullName: getDocDisplayName(d),
        specialty: d.specialty,
        department: d.department || d.specialty,
        phone: d.phone,
        email: d.email,
        licenseNumber: d.licenseNumber,
        languages: d.languages,
        availability: d.availability,
        consultationFee: d.consultationFee,
        status: (d.status === 'On Leave' || d.status === 'In Surgery / Busy') ? d.status : 'Active',
        isGlobalRegistry: true
      }));

    const seenNames = new Set(matchedGlobal.map(d => d.fullName.toLowerCase()));
    const embedded = (hosp.affiliatedDoctors || []).filter(
      d => !seenNames.has(d.fullName.toLowerCase())
    );

    return [...matchedGlobal, ...embedded];
  };

  // Match patients referred to a hospital
  const getHospitalPatients = (hosp: Hospital) => {
    const hDoctors = getHospitalDoctors(hosp);
    const hDoctorIds = new Set(hDoctors.map(d => d.id));
    const hShort = (hosp.shortName || hosp.name.split(',')[0]).toLowerCase();
    const hCity = hosp.city.toLowerCase();

    return patients.filter(p => {
      const dest = (p.destinationCountry || '').toLowerCase();
      if (p.assignedDoctorId && hDoctorIds.has(p.assignedDoctorId)) return true;
      if (dest && (dest.includes(hShort) || (hCity && dest.includes(hCity)))) return true;
      return false;
    });
  };

  const viewingHospital = useMemo(
    () => hospitals.find(h => h.id === viewingHospitalId) || null,
    [hospitals, viewingHospitalId]
  );

  useEffect(() => {
    if (!viewingHospitalId && !isHospitalFormOpen && !viewingHospitalDoctor && !editingHospitalDoctor && !deletingHospitalDoctor) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deletingHospitalDoctor) {
          setDeletingHospitalDoctor(null);
        } else if (editingHospitalDoctor) {
          setEditingHospitalDoctor(null);
        } else if (viewingHospitalDoctor) {
          setViewingHospitalDoctor(null);
        } else if (isHospitalFormOpen) {
          setIsHospitalFormOpen(false);
          setEditingHospital(null);
          setLogoUploadError(null);
        } else if (viewingHospitalId) {
          setViewingHospitalId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingHospitalId, isHospitalFormOpen, viewingHospitalDoctor, editingHospitalDoctor, deletingHospitalDoctor]);

  const uniqueCountries = useMemo(() => {
    const set = new Set(hospitals.map(h => h.country).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [hospitals]);

  const filteredHospitals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hospitals.filter(h => {
      if (countryFilter !== 'All' && h.country !== countryFilter) return false;
      if (typeFilter !== 'All' && h.type !== typeFilter) return false;
      if (!q) return true;
      const docNames = getHospitalDoctors(h).map(d => `${d.fullName} ${d.specialty}`).join(' ').toLowerCase();
      const deptNames = (h.departments || []).map(d => d.name).join(' ').toLowerCase();
      return (
        h.name.toLowerCase().includes(q) ||
        h.hospitalCode.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.country.toLowerCase().includes(q) ||
        h.type.toLowerCase().includes(q) ||
        deptNames.includes(q) ||
        docNames.includes(q)
      );
    });
  }, [hospitals, doctors, searchQuery, countryFilter, typeFilter]);

  // KPI summary figures
  const totalDepartmentsCount = useMemo(
    () => hospitals.reduce((sum, h) => sum + (h.departments?.length || 0), 0),
    [hospitals]
  );
  const totalAffiliatedDoctorsCount = useMemo(() => {
    const seen = new Set<string>();
    hospitals.forEach(h => {
      getHospitalDoctors(h).forEach(d => seen.add(d.fullName.toLowerCase()));
    });
    return seen.size;
  }, [hospitals, doctors]);
  const verifiedPartnersCount = useMemo(
    () => hospitals.filter(h => h.status === 'Verified Partner').length,
    [hospitals]
  );

  const handleCopy = (text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedValue(text);
    setTimeout(() => setCopiedValue(null), 1600);
  };

  const openHospitalProfile = (hosp: Hospital, initialProfileTab: 'overview' | 'departments' | 'doctors' | 'referrals' = 'overview') => {
    setViewingHospitalId(hosp.id);
    setProfileTab(initialProfileTab);
    setShowAddDeptForm(false);
    setShowAddDocForm(false);
    setViewingHospitalDoctor(null);
    setEditingHospitalDoctor(null);
    setDeletingHospitalDoctor(null);
  };

  const closeHospitalFormModal = () => {
    setIsHospitalFormOpen(false);
    setEditingHospital(null);
    setLogoUploadError(null);
  };

  const processLogoFile = (file: File) => {
    setLogoUploadError(null);
    if (!file.type.startsWith('image/')) {
      setLogoUploadError(
        isSo
          ? 'Fadlan dooro fayl sawir ah (PNG, JPG, SVG, WEBP).'
          : 'Please select a valid image file (PNG, JPG, SVG, or WEBP).'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoUploadError(
        isSo
          ? 'Cabirka sawirku wuxuu ka weyn yahay 5MB. Fadlan dooro mid yar.'
          : 'Image file exceeds 5MB limit. Please choose a smaller logo.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;

      if (file.type === 'image/svg+xml' && result.length < 180000) {
        setHospitalForm(prev => ({ ...prev, logoUrl: result }));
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
          setHospitalForm(prev => ({ ...prev, logoUrl: result }));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/png');
        setHospitalForm(prev => ({ ...prev, logoUrl: compressed }));
      };
      img.onerror = () => {
        setHospitalForm(prev => ({ ...prev, logoUrl: result }));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processLogoFile(file);
    }
    e.target.value = '';
  };

  const openNewHospitalForm = () => {
    const nextCode = `MB-HSP-${101 + hospitals.length}`;
    setEditingHospital(null);
    setLogoUploadError(null);
    setHospitalForm({
      hospitalCode: nextCode,
      name: '',
      shortName: '',
      logoUrl: '',
      type: 'International Referral Partner',
      status: 'Verified Partner',
      accreditations: 'JCI Accredited, ISO 9001:2015',
      establishedYear: 2015,
      overview: '',
      country: '',
      city: '',
      address: '',
      airportDistance: '',
      timezone: 'EAT (UTC+3)',
      phone: '',
      emergencyPhone: '',
      email: '',
      website: '',
      coordinatorName: '',
      coordinatorPhone: '',
      coordinatorEmail: '',
      bedCount: 150,
      icuBeds: 24,
      operatingTheaters: 8,
      emergency24x7: true,
      languagesSupported: 'English, Somali, Arabic',
      acceptedPaymentMethods: 'International Wire (SWIFT), Visa / Mastercard'
    });
    setFormDepartments([]);
    setIsHospitalFormOpen(true);
  };

  const openEditHospitalForm = (hosp: Hospital) => {
    setEditingHospital(hosp);
    setLogoUploadError(null);
    setHospitalForm({
      hospitalCode: hosp.hospitalCode,
      name: hosp.name,
      shortName: hosp.shortName || '',
      logoUrl: hosp.logoUrl || '',
      type: hosp.type,
      status: hosp.status,
      accreditations: (hosp.accreditations || []).join(', '),
      establishedYear: hosp.establishedYear || 2015,
      overview: hosp.overview || '',
      country: hosp.country,
      city: hosp.city,
      address: hosp.address,
      airportDistance: hosp.airportDistance || '',
      timezone: hosp.timezone || '',
      phone: hosp.phone,
      emergencyPhone: hosp.emergencyPhone || '',
      email: hosp.email,
      website: hosp.website || '',
      coordinatorName: hosp.coordinatorName || '',
      coordinatorPhone: hosp.coordinatorPhone || '',
      coordinatorEmail: hosp.coordinatorEmail || '',
      bedCount: hosp.bedCount || 0,
      icuBeds: hosp.icuBeds || 0,
      operatingTheaters: hosp.operatingTheaters || 0,
      emergency24x7: Boolean(hosp.emergency24x7),
      languagesSupported: (hosp.languagesSupported || []).join(', '),
      acceptedPaymentMethods: (hosp.acceptedPaymentMethods || []).join(', ')
    });
    setFormDepartments(hosp.departments || []);
    setViewingHospitalId(null);
    setIsHospitalFormOpen(true);
  };

  const handleAddDepartmentToForm = () => {
    if (!deptDraft.name.trim()) return;
    const newDept: HospitalDepartment = {
      id: `dep-${Date.now()}`,
      name: deptDraft.name.trim(),
      ...(deptDraft.headDoctor.trim() ? { headDoctor: deptDraft.headDoctor.trim() } : {}),
      ...(Number(deptDraft.bedCapacity) > 0 ? { bedCapacity: Number(deptDraft.bedCapacity) } : {}),
      ...(deptDraft.floorOrWing.trim() ? { floorOrWing: deptDraft.floorOrWing.trim() } : {}),
      keyProcedures: deptDraft.keyProcedures
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    };
    setFormDepartments(prev => [...prev, newDept]);
    setDeptDraft({ name: '', headDoctor: '', bedCapacity: 20, floorOrWing: '', keyProcedures: '' });
  };

  const handleSaveHospital = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospitalForm.name.trim() || !hospitalForm.country.trim() || !hospitalForm.city.trim()) return;

    const payload: Hospital = {
      id: editingHospital ? editingHospital.id : `hosp-${Date.now()}`,
      hospitalCode: hospitalForm.hospitalCode.trim() || `MB-HSP-${101 + hospitals.length}`,
      name: hospitalForm.name.trim(),
      shortName: hospitalForm.shortName.trim() || hospitalForm.name.trim().split(',')[0],
      logoUrl: hospitalForm.logoUrl.trim(),
      type: hospitalForm.type,
      status: hospitalForm.status,
      accreditations: hospitalForm.accreditations.split(',').map(s => s.trim()).filter(Boolean),
      ...(Number(hospitalForm.establishedYear) > 0 ? { establishedYear: Number(hospitalForm.establishedYear) } : {}),
      overview: hospitalForm.overview.trim(),
      country: hospitalForm.country.trim(),
      city: hospitalForm.city.trim(),
      address: hospitalForm.address.trim(),
      airportDistance: hospitalForm.airportDistance.trim(),
      timezone: hospitalForm.timezone.trim(),
      phone: hospitalForm.phone.trim(),
      emergencyPhone: hospitalForm.emergencyPhone.trim(),
      email: hospitalForm.email.trim(),
      website: hospitalForm.website.trim(),
      coordinatorName: hospitalForm.coordinatorName.trim(),
      coordinatorPhone: hospitalForm.coordinatorPhone.trim(),
      coordinatorEmail: hospitalForm.coordinatorEmail.trim(),
      bedCount: Number(hospitalForm.bedCount) || 0,
      icuBeds: Number(hospitalForm.icuBeds) || 0,
      operatingTheaters: Number(hospitalForm.operatingTheaters) || 0,
      emergency24x7: hospitalForm.emergency24x7,
      languagesSupported: hospitalForm.languagesSupported.split(',').map(s => s.trim()).filter(Boolean),
      acceptedPaymentMethods: hospitalForm.acceptedPaymentMethods.split(',').map(s => s.trim()).filter(Boolean),
      departments: formDepartments,
      affiliatedDoctors: editingHospital?.affiliatedDoctors || []
    };

    if (editingHospital) {
      updateHospital(payload);
      addNotification({
        title: isSo ? 'Xogta Cisbitaalka Waa La Cusboonaysiiyay' : 'Hospital Profile Updated',
        message: `${payload.name} (${payload.city}, ${payload.country}) details saved.`,
        type: 'success'
      });
    } else {
      addHospital(payload);
      addNotification({
        title: isSo ? 'Cisbitaal Cusub Waa La Diiwaan-geliyay' : 'Partner Hospital Registered',
        message: `${payload.name} (${payload.hospitalCode}) added to Medi-Bridge network.`,
        type: 'success'
      });
    }

    closeHospitalFormModal();
  };

  const handleAddDepartmentInsideProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingHospital || !newDeptForm.name.trim()) return;
    const dept: HospitalDepartment = {
      id: `dep-${Date.now()}`,
      name: newDeptForm.name.trim(),
      ...(newDeptForm.headDoctor.trim() ? { headDoctor: newDeptForm.headDoctor.trim() } : {}),
      ...(Number(newDeptForm.bedCapacity) > 0 ? { bedCapacity: Number(newDeptForm.bedCapacity) } : {}),
      ...(newDeptForm.floorOrWing.trim() ? { floorOrWing: newDeptForm.floorOrWing.trim() } : {}),
      keyProcedures: newDeptForm.keyProcedures.split(',').map(s => s.trim()).filter(Boolean)
    };
    updateHospital({
      ...viewingHospital,
      departments: [...(viewingHospital.departments || []), dept]
    });
    setNewDeptForm({ name: '', headDoctor: '', bedCapacity: 20, floorOrWing: '', keyProcedures: '' });
    setShowAddDeptForm(false);
    addNotification({
      title: isSo ? 'Qayb Cusub Waa Lagu Daray' : 'Clinical Department Added',
      message: `${dept.name} added to ${viewingHospital.name}.`,
      type: 'success'
    });
  };

  const handleAddDoctorInsideProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingHospital || !newDocForm.firstName.trim() || !newDocForm.specialty.trim()) return;
    const fullName = `${newDocForm.title ? `${newDocForm.title} ` : ''}${newDocForm.firstName.trim()} ${newDocForm.lastName.trim()}`.trim();
    const docCode = `MB-DOC-${101 + doctors.length}`;
    const newDoctor: MedicalDoctor = {
      id: `doc-${Date.now()}`,
      doctorCode: docCode,
      title: newDocForm.title.trim() || 'Dr.',
      firstName: newDocForm.firstName.trim(),
      lastName: newDocForm.lastName.trim(),
      fullName,
      specialty: newDocForm.specialty.trim(),
      department: newDocForm.department.trim() || newDocForm.specialty.trim(),
      hospitalAffiliation: viewingHospital.name,
      country: viewingHospital.country,
      email: newDocForm.email.trim() || viewingHospital.email,
      phone: newDocForm.phone.trim() || viewingHospital.phone,
      licenseNumber: newDocForm.licenseNumber.trim() || `LIC-${Date.now().toString().slice(-5)}`,
      consultationFee: Number(newDocForm.consultationFee) || 150,
      languages: newDocForm.languages.split(',').map(s => s.trim()).filter(Boolean),
      availability: newDocForm.availability.trim() || 'Mon - Fri · 09:00 - 17:00',
      status: 'Active',
      digitalStampCode: `STAMP-${docCode}`
    };

    addDoctor(newDoctor);
    setNewDocForm({
      title: 'Dr.',
      firstName: '',
      lastName: '',
      specialty: '',
      department: '',
      licenseNumber: '',
      phone: '',
      email: '',
      languages: 'English, Somali',
      availability: 'Mon - Fri · 09:00 - 17:00',
      consultationFee: 160
    });
    setShowAddDocForm(false);
    addNotification({
      title: isSo ? 'Dhakhtar Waa Lagu Daray Cisbitaalka' : 'Specialist Assigned to Hospital',
      message: `${fullName} (${newDoctor.specialty}) added to ${viewingHospital.name}.`,
      type: 'success'
    });
  };

  const openEditHospitalDoctor = (docItem: HospitalDoctorItem) => {
    const existingGlobal = doctors.find(d => d.id === docItem.id);
    if (existingGlobal) {
      setEditDocForm({
        title: existingGlobal.title || '',
        firstName: existingGlobal.firstName || '',
        lastName: existingGlobal.lastName || '',
        specialty: existingGlobal.specialty || '',
        department: existingGlobal.department || '',
        licenseNumber: existingGlobal.licenseNumber || '',
        phone: existingGlobal.phone || '',
        email: existingGlobal.email || '',
        languages: (existingGlobal.languages || []).join(', '),
        availability: existingGlobal.availability || '',
        consultationFee: Number(existingGlobal.consultationFee) || 0,
        status: (existingGlobal.status === 'On Leave' || existingGlobal.status === 'In Surgery / Busy') ? existingGlobal.status : 'Active'
      });
    } else {
      const trimmed = (docItem.fullName || '').trim();
      const titleMatch = trimmed.match(/^(Prof\.?\s*Dr\.?|Dr\.?|Prof\.?|Mr\.?|Mrs\.?|Ms\.?|Eng\.?)\s+(.+)$/i);
      const parsedTitle = titleMatch ? titleMatch[1].trim() : '';
      const nameBody = titleMatch ? titleMatch[2].trim() : trimmed;
      const parts = nameBody.split(/\s+/).filter(Boolean);
      setEditDocForm({
        title: parsedTitle,
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' '),
        specialty: docItem.specialty || '',
        department: docItem.department || '',
        licenseNumber: docItem.licenseNumber || '',
        phone: docItem.phone || '',
        email: docItem.email || '',
        languages: (docItem.languages || []).join(', '),
        availability: docItem.availability || '',
        consultationFee: Number(docItem.consultationFee) || 0,
        status: (docItem.status === 'On Leave' || docItem.status === 'In Surgery / Busy') ? docItem.status : 'Active'
      });
    }
    setEditingHospitalDoctor(docItem);
  };

  const handleSaveEditHospitalDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingHospital || !editingHospitalDoctor || !editDocForm.firstName.trim() || !editDocForm.specialty.trim()) return;

    const cleanTitle = editDocForm.title.trim();
    const cleanFirst = editDocForm.firstName.trim();
    const cleanLast = editDocForm.lastName.trim();
    const fullName = [cleanTitle, cleanFirst, cleanLast].filter(Boolean).join(' ');
    const languagesArr = editDocForm.languages.split(',').map(s => s.trim()).filter(Boolean);
    const cleanSpec = editDocForm.specialty.trim();
    const cleanDept = editDocForm.department.trim() || cleanSpec;
    const cleanFee = Number(editDocForm.consultationFee) || 0;

    const existingGlobal = doctors.find(d => d.id === editingHospitalDoctor.id);
    if (existingGlobal) {
      updateDoctor({
        ...existingGlobal,
        title: cleanTitle,
        firstName: cleanFirst,
        lastName: cleanLast,
        fullName,
        specialty: cleanSpec,
        department: cleanDept,
        licenseNumber: editDocForm.licenseNumber.trim(),
        phone: editDocForm.phone.trim(),
        email: editDocForm.email.trim(),
        languages: languagesArr,
        availability: editDocForm.availability.trim(),
        consultationFee: cleanFee,
        status: editDocForm.status
      });
    }

    const updatedRosterItem: HospitalDoctorRosterItem = {
      id: editingHospitalDoctor.id,
      fullName,
      specialty: cleanSpec,
      department: cleanDept,
      phone: editDocForm.phone.trim(),
      email: editDocForm.email.trim(),
      licenseNumber: editDocForm.licenseNumber.trim(),
      languages: languagesArr,
      availability: editDocForm.availability.trim(),
      consultationFee: cleanFee,
      status: editDocForm.status
    };

    const existingAffiliated = viewingHospital.affiliatedDoctors || [];
    const hasEmbeddedMatch = existingAffiliated.some(
      d => d.id === editingHospitalDoctor.id || d.fullName.toLowerCase() === editingHospitalDoctor.fullName.toLowerCase()
    );
    if (hasEmbeddedMatch || !existingGlobal) {
      const nextAffiliated = hasEmbeddedMatch
        ? existingAffiliated.map(d =>
            d.id === editingHospitalDoctor.id || d.fullName.toLowerCase() === editingHospitalDoctor.fullName.toLowerCase()
              ? updatedRosterItem
              : d
          )
        : [...existingAffiliated, updatedRosterItem];
      updateHospital({
        ...viewingHospital,
        affiliatedDoctors: nextAffiliated
      });
    }

    if (viewingHospitalDoctor && viewingHospitalDoctor.id === editingHospitalDoctor.id) {
      setViewingHospitalDoctor({ ...updatedRosterItem, isGlobalRegistry: editingHospitalDoctor.isGlobalRegistry });
    }
    setEditingHospitalDoctor(null);
    addNotification({
      title: tr('Doctor Updated', 'Xogta Dhakhtarka Waa La Cusboonaysiiyay', 'تم تحديث بيانات الطبيب', 'የሐኪሙ መረጃ ተዘምኗል'),
      message: `${fullName} (${cleanSpec})`,
      type: 'success'
    });
  };

  const handleConfirmDeleteHospitalDoctor = () => {
    if (!viewingHospital || !deletingHospitalDoctor) return;
    const target = deletingHospitalDoctor;

    if (target.isGlobalRegistry || doctors.some(d => d.id === target.id)) {
      deleteDoctor(target.id);
    }

    const existingAffiliated = viewingHospital.affiliatedDoctors || [];
    const filteredAffiliated = existingAffiliated.filter(
      d => d.id !== target.id && d.fullName.toLowerCase() !== target.fullName.toLowerCase()
    );
    if (filteredAffiliated.length !== existingAffiliated.length) {
      updateHospital({
        ...viewingHospital,
        affiliatedDoctors: filteredAffiliated
      });
    }

    if (viewingHospitalDoctor && viewingHospitalDoctor.id === target.id) {
      setViewingHospitalDoctor(null);
    }
    setDeletingHospitalDoctor(null);
    addNotification({
      title: tr('Doctor Removed', 'Dhakhtarka Waa La Saaray', 'تمت إزالة الطبيب', 'ሐኪሙ ተሰርዟል'),
      message: `${target.fullName} — ${viewingHospital.name}`,
      type: 'info'
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full space-y-6" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Header Banner (Matching Platform Pages) */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-sky-600/10 text-sky-600 dark:text-sky-400 shrink-0 border border-sky-500/15 mt-0.5 sm:mt-0">
              <Building2 size={22} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/60">
                  {tr('Accredited Partner Hospitals', 'Cisbitaallada Xiriirka Caafimaadka', 'شبكة المستشفيات المعتمدة', 'የተረጋገጡ ሆስፒታሎች')}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60">
                  <ShieldCheck size={11} className="text-emerald-500" />
                  <span>{tr('JCI & Tertiary Care', 'JCI & Daryeel Sare', 'اعتماد JCI الدولي', 'JCI የተረጋገጠ')}</span>
                </span>
              </div>
              <h1 className="text-base sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight" style={{ textWrap: 'balance' }}>
                {tr(
                  'Hospitals & Clinical Medical Centers',
                  'Cisbitaallada & Xarumaha Caafimaadka',
                  'المستشفيات والمراكز الطبية المعتمدة',
                  'ሆስፒታሎች እና ልዩ የህክምና ማዕከላት'
                )}
              </h1>
              <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
                {tr(
                  'Complete directory of international and regional partner hospitals with verified contact desks, physical locations, specialized clinical departments, and operating medical boards.',
                  'Diiwaanka buuxa ee cisbitaallada caalamiga ah iyo kuwa gudaha oo wata xogta xiriirka, goobta ay ku yaallaan, qaybaha takhasuska, iyo dhakhaatiirta ka hawl gala.',
                  'الدليل الشامل للمستشفيات الشريكة محلياً ودولياً مع بيانات التواصل الدقيقة، المواقع الجغرافية، الأقسام السريرية، وقائمة الأطباء العاملين.',
                  'የዓለም አቀፍ እና የክልል አጋር ሆስፒታሎች ሙሉ መዝገብ ከመገኛ አድራሻ፣ የስልክ እና ኢሜይል መረጃ፣ ክፍሎች እና ስፔሻሊስት ሐኪሞች ጋር።'
                )}
              </p>
            </div>
          </div>
          <HeaderBannerImage badgeText={tr('Partner Hospital Network', 'Shabakadda Cisbitaallada', 'شبكة المستشفيات', 'የሆስፒታሎች ኔትወርክ')} />
        </div>
      </div>

      {/* HOSPITAL NETWORK DIRECTORY */}
      {canViewHospitals ? (
        <div className="space-y-5">
          {/* Single-Elevation 4-Metric KPI Summary Strip */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-slate-200 dark:divide-slate-800">
              <div className="p-4 sm:p-5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {tr('Partner Hospitals', 'Wadarta Cisbitaallada', 'إجمالي المستشفيات', 'አጋር ሆስፒታሎች')}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                    {hospitals.length}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {tr('Network centers', 'Xarumo xiriir leh', 'مراكز الشبكة', 'የአውታረ መረብ ማዕከላት')}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {tr('Verified Accreditation', 'Cisbitaallada La Xaqiijiyay', 'المستشفيات المعتمدة', 'የተረጋገጡ ማዕከላት')}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {verifiedPartnersCount}
                  </span>
                  <span className="text-[11px] font-medium text-emerald-600/80 dark:text-emerald-400/80 truncate">
                    {tr('Accredited hubs', 'La aqoonsan yahay', 'اعتماد دولي', 'የተረጋገጡ')}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {tr('Clinical Departments', 'Qaybaha Caafimaadka', 'الأقسام الطبية', 'የህክምና ክፍሎች')}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums">
                    {totalDepartmentsCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {tr('Specialty units', 'Qaybo takhasus', 'أقسام تخصصية', 'ልዩ ክፍሎች')}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  {tr('Operating Specialists', 'Dhakhaatiirta Ka Hawl Gala', 'الأطباء العاملون', 'ስፔሻሊስት ሐኪሞች')}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-purple-600 dark:text-purple-400 tabular-nums">
                    {totalAffiliatedDoctorsCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {tr('Medical board', 'Dhakhaatiir hawlgal', 'أطباء استشاريون', 'ስፔሻሊስቶች')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Unified Search, Filter & Action Toolbar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-200 dark:divide-slate-800">
            {/* Top Row: Search, Country Filter, View Switcher & Add CTA */}
            <div className="p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
                <div className="relative flex-1 min-w-0">
                  <Search size={16} className={`absolute ${isAr ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={tr(
                      'Search hospitals by name, code, city, country, department, or doctor...',
                      'Raadi cisbitaal: magaca, koodhka, magaalada, qaybaha, ama dhakhaatiirta...',
                      'ابحث باسم المستشفى أو المدينة أو القسم أو الطبيب...',
                      'ሆስፒታል በስም፣ በከተማ፣ በክፍል ወይም በሐኪም ይፈልጉ...'
                    )}
                    className={`w-full min-h-[42px] ${isAr ? 'pr-10 pl-9' : 'pl-10 pr-9'} py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={tr('Clear search', 'Nadiifi raadinta', 'مسح البحث', 'ፍለጋ አጽዳ')}
                      className={`absolute ${isAr ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer`}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <select
                  value={countryFilter}
                  onChange={e => setCountryFilter(e.target.value)}
                  aria-label={tr('Filter by country', 'Ku shaandhee dalka', 'تصفية حسب الدولة', 'በሀገር አጣራ')}
                  className="min-h-[42px] sm:w-52 px-3.5 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
                >
                  <option value="All">{tr('All Countries', 'Dhammaan Dalalka', 'كل الدول', 'ሁሉም ሀገራት')}</option>
                  {uniqueCountries.filter(c => c !== 'All').map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
                {/* Grid / Table Toggle */}
                <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    title={tr('Card View', 'Muuqaalka Kaarka', 'عرض البطاقات', 'የካርድ እይታ')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'grid'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid size={14} />
                    <span className="hidden sm:inline">{tr('Cards', 'Kaarar', 'بطاقات', 'ካርዶች')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    title={tr('Table View', 'Muuqaalka Shaxda', 'عرض الجدول', 'የሰንጠረዥ እይታ')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'table'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <List size={14} />
                    <span className="hidden sm:inline">{tr('Table', 'Shax', 'جدول', 'ሰንጠረዥ')}</span>
                  </button>
                </div>

                {perms.write && canAccessTab('hospitals', 'Partner Registration') && (
                  <button
                    type="button"
                    onClick={openNewHospitalForm}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus size={15} />
                    <span>{tr('Add Hospital', 'Ku Dar Cisbitaal', 'إضافة مستشفى', 'ሆስፒታል ጨምር')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Row: Hospital Type Filter Chips & Filtered Count */}
            <div className="px-4 py-3 bg-slate-50/60 dark:bg-slate-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {([
                  { id: 'All', label: tr('All', 'Dhammaan', 'الكل', 'ሁሉም') },
                  { id: 'International Referral Partner', label: tr('International Referral Partner', 'Xarun Caalami ah', 'شريك إحالة دولي', 'ዓለም አቀፍ አጋር') },
                  { id: 'Regional Tertiary Center', label: tr('Regional Tertiary Center', 'Xarun Goboleed', 'مركز إقليمي تخصصي', 'ክልላዊ ማዕከል') },
                  { id: 'Specialized Medical Center', label: tr('Specialized Medical Center', 'Xarun Takhasus', 'مركز طبي تخصصي', 'ልዩ የህክምና ማዕከል') }
                ] as const).map(opt => {
                  const active = typeFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTypeFilter(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 dark:bg-sky-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-sky-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                <span>
                  {tr(
                    `Showing ${filteredHospitals.length} of ${hospitals.length} hospitals`,
                    `Waxaa muuqda ${filteredHospitals.length} / ${hospitals.length} cisbitaal`,
                    `عرض ${filteredHospitals.length} من أصل ${hospitals.length} مستشفى`,
                    `${filteredHospitals.length} / ${hospitals.length} ሆስፒታሎች`
                  )}
                </span>
                {(searchQuery.trim() !== '' || countryFilter !== 'All' || typeFilter !== 'All') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCountryFilter('All');
                      setTypeFilter('All');
                    }}
                    className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold hover:underline cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    <span>{tr('Reset', 'Dib u deji', 'إعادة ضبط', 'አጽዳ')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Empty State */}
          {filteredHospitals.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
              <Building2 size={32} className="mx-auto text-slate-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {tr('No Matching Hospitals Found', 'Cisbitaal Lama Helin', 'لم يتم العثور على مستشفيات', 'ምንም ሆስፒታል አልተገኘም')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {tr(
                  'Adjust your search filter or register a new accredited hospital to the referral network.',
                  'Beddel raadinta ama diiwaan-geli cisbitaal cusub oo ka mid ah shabakadda.',
                  'قم بتعديل خيارات البحث أو تسجيل مستشفى شريك جديد.',
                  'ፍለጋውን ይቀይሩ ወይም አዲስ ሆስፒታል ይመዝግቡ።'
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCountryFilter('All');
                  setTypeFilter('All');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                <span>{tr('Reset Filters', 'Dib u Deji', 'إعادة ضبط', 'ማጣሪያ አጽዳ')}</span>
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            /* GRID VIEW (Compact Cards with Top Hospital Logo) */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredHospitals.map(hosp => {
                const hospDoctors = getHospitalDoctors(hosp);
                const hospPatients = getHospitalPatients(hosp);
                const isPendingDelete = pendingHospitalDeleteIds.has(hosp.id);
                return (
                  <div
                    key={hosp.id}
                    onClick={() => openHospitalProfile(hosp)}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-500/60 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between overflow-hidden group"
                  >
                    <div className="p-4 space-y-2.5">
                      {/* Top Row: Hospital Logo + Title + Verification Status */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <HospitalLogo hospital={hosp} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-none">
                              <span className="font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                                {hosp.hospitalCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{hosp.city}, {hosp.country}</span>
                            </div>
                            <h3 className="text-[15px] font-bold text-slate-900 dark:text-white mt-1 leading-snug line-clamp-1 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors" title={hosp.name}>
                              {hosp.name}
                            </h3>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {hosp.type}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0 pt-0.5">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                            hosp.status === 'Verified Partner'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : hosp.status === 'Active'
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}>
                            <CheckCircle2 size={12} />
                            <span>{hosp.status === 'Verified Partner' ? (isSo ? 'La Xaqiijiyay' : 'Verified') : hosp.status}</span>
                          </span>
                          {isPendingDelete && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 whitespace-nowrap">
                              {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Compact Contact, Address & Departments */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11.5px] text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <MapPin size={12} className="text-slate-400 shrink-0" />
                          <span className="truncate">{hosp.address}</span>
                        </div>
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="inline-flex items-center gap-1.5 min-w-0 shrink-0">
                            <Phone size={12} className="text-slate-400 shrink-0" />
                            <span className="font-mono tabular-nums">{hosp.phone}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 min-w-0 flex-1">
                            <Mail size={12} className="text-slate-400 shrink-0" />
                            <span className="truncate">{hosp.email}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0 text-slate-500 dark:text-slate-400">
                          <Layers size={12} className="text-slate-400 shrink-0" />
                          <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                            {(hosp.departments || []).map(d => d.name).join(' · ') || (isSo ? 'Qaybo kala duwan' : 'Multi-Specialty')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Compact Metrics & Actions Footer */}
                    <div>
                      <div className="px-4 py-2 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 grid grid-cols-4 gap-2 text-center">
                        <div>
                          <div className="font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                            {hosp.departments?.length || 0}
                          </div>
                          <div className="text-[10px] text-slate-500">{isSo ? 'Qaybo' : 'Depts'}</div>
                        </div>
                        <div>
                          <div className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                            {hospDoctors.length}
                          </div>
                          <div className="text-[10px] text-slate-500">{isSo ? 'Dhakhaatiir' : 'Doctors'}</div>
                        </div>
                        <div>
                          <div className="font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                            {hosp.bedCount}
                          </div>
                          <div className="text-[10px] text-slate-500">{isSo ? 'Sariiro' : 'Beds'}</div>
                        </div>
                        <div>
                          <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {hospPatients.length}
                          </div>
                          <div className="text-[10px] text-slate-500">{isSo ? 'Bukaanno' : 'Cases'}</div>
                        </div>
                      </div>

                      <div
                        className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openHospitalProfile(hosp)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-sky-600/10 text-sky-600 hover:bg-sky-600 hover:text-white dark:bg-sky-500/15 dark:text-sky-400 dark:hover:bg-sky-600 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye size={13} />
                          <span>{tr('Open Profile', 'Eeg Profile-ka', 'عرض الملف', 'መገለጫ ክፈት')}</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {perms.update && (
                            <button
                              type="button"
                              onClick={() => openEditHospitalForm(hosp)}
                              title={isSo ? 'Wax ka beddel' : 'Edit Hospital'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Edit3 size={14} />
                            </button>
                          )}
                          {perms.write && (
                            <button
                              type="button"
                              onClick={() => openHospitalDeletionAudit(hosp)}
                              title={
                                isPendingDelete
                                  ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                  : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                              }
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isPendingDelete
                                  ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                  : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* TABLE VIEW (Compact & Streamlined) */
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-4 whitespace-nowrap">{isSo ? 'Cisbitaalka' : 'Hospital'}</th>
                      <th className="py-2.5 px-3.5 whitespace-nowrap">{isSo ? 'Goobta' : 'Location'}</th>
                      <th className="py-2.5 px-3.5 whitespace-nowrap">{isSo ? 'Telefoon' : 'Phone'}</th>
                      <th className="py-2.5 px-3.5 text-right whitespace-nowrap">{isSo ? 'Qaybaha' : 'Depts'}</th>
                      <th className="py-2.5 px-3.5 text-right whitespace-nowrap">{isSo ? 'Dhakhaatiir' : 'Doctors'}</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">{isSo ? 'Ficil' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredHospitals.map(hosp => {
                      const hospDoctors = getHospitalDoctors(hosp);
                      const isPendingDelete = pendingHospitalDeleteIds.has(hosp.id);
                      return (
                        <tr
                          key={hosp.id}
                          onClick={() => openHospitalProfile(hosp)}
                          className="hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                        >
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <HospitalLogo hospital={hosp} size="sm" />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate max-w-[220px] sm:max-w-[280px] group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                                  {hosp.shortName || hosp.name}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  <span className="font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums">{hosp.hospitalCode}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span>{hosp.status}</span>
                                  </span>
                                  {isPendingDelete && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                                      {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                              <MapPin size={13} className="text-slate-400 shrink-0" />
                              <span>{hosp.city}, {hosp.country}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                            {hosp.phone}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                            {hosp.departments?.length || 0}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono text-xs font-bold text-sky-600 dark:text-sky-400 tabular-nums whitespace-nowrap">
                            {hospDoctors.length}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openHospitalProfile(hosp)}
                                title={isSo ? 'Eeg Profile-ka' : 'View Profile'}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600/10 text-sky-600 dark:text-sky-400 hover:bg-sky-600 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Eye size={13} />
                                <span>{isSo ? 'Eeg' : 'View'}</span>
                              </button>
                              {perms.update && (
                                <button
                                  type="button"
                                  onClick={() => openEditHospitalForm(hosp)}
                                  title={isSo ? 'Wax ka beddel' : 'Edit Hospital'}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  <Edit3 size={14} />
                                </button>
                              )}
                              {perms.write && (
                                <button
                                  type="button"
                                  onClick={() => openHospitalDeletionAudit(hosp)}
                                  title={
                                    isPendingDelete
                                      ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                      : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                                  }
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    isPendingDelete
                                      ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                      : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <Trash2 size={14} />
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
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <ShieldCheck size={24} />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {tr('Hospital Network Access Restricted', 'Ogolaanshaha Cisbitaallada Waa Xaddidan Yahay', 'الوصول إلى شبكة المستشفيات مقيد', 'የሆስፒታሎች መዝገብ መዳረሻ የተገደበ ነው')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {tr(
              'Your current role does not have permission to view the Partner Hospital Network.',
              'Doorkaaga hadda ma laha ogolaansho uu ku eego shabakadda cisbitaallada.',
              'لا يمتلك دورك الحالي صلاحية عرض شبكة المستشفيات المعتمدة.',
              'የአሁኑ ሚናዎ የአጋር ሆስፒታሎችን ዝርዝር የማየት ፈቃድ የለውም።'
            )}
          </p>
        </div>
      )}

      {/* POPUP MODAL: REGISTER / EDIT PARTNER HOSPITAL (Portaled above Header & Sidebar) */}
      {isHospitalFormOpen && typeof document !== 'undefined' && createPortal((() => {
        const previewHospital: Hospital = {
          id: editingHospital?.id || 'preview',
          hospitalCode: hospitalForm.hospitalCode || 'MB-HSP-NEW',
          name: hospitalForm.name || tr('New Partner Hospital', 'Cisbitaal Cusub', 'مستشفى شريك جديد', 'አዲስ ሆስፒታል'),
          shortName: hospitalForm.shortName || undefined,
          logoUrl: hospitalForm.logoUrl || undefined,
          type: hospitalForm.type,
          status: hospitalForm.status,
          country: hospitalForm.country || 'International',
          city: hospitalForm.city || '',
          address: hospitalForm.address || '',
          phone: hospitalForm.phone || '',
          email: hospitalForm.email || '',
          overview: hospitalForm.overview || '',
          bedCount: Number(hospitalForm.bedCount) || 0,
          emergency24x7: Boolean(hospitalForm.emergency24x7),
          accreditations: [],
          languagesSupported: [],
          departments: formDepartments,
          affiliatedDoctors: []
        };

        return (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={editingHospital ? `Edit ${editingHospital.name}` : 'Register Partner Hospital'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-hidden animate-in fade-in duration-150"
            onClick={closeHospitalFormModal}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[92vh] shadow-2xl flex flex-col overflow-hidden relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Modal Header */}
              <div className="shrink-0 bg-slate-900 dark:bg-slate-950 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-sky-500/15 blur-3xl"
                />
                <div className="relative flex items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-10 sm:pr-0">
                    <HospitalLogo hospital={previewHospital} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="font-mono font-bold text-sky-300 tabular-nums">
                          {hospitalForm.hospitalCode || 'MB-HSP-NEW'}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-300">
                          {editingHospital
                            ? tr('Update Hospital Dossier', 'Cusboonaysii Xogta Cisbitaalka', 'تحديث ملف المستشفى', 'የሆስፒታል መረጃ አድስ')
                            : tr('Partner Hospital Registry', 'Diiwaangelinta Cisbitaalka Cusub', 'تسجيل مستشفى شريك', 'አዲስ ሆስፒታል መዝገብ')}
                        </span>
                      </div>
                      <h2 className="text-base sm:text-xl font-bold text-white mt-0.5 truncate">
                        {editingHospital
                          ? tr(`Edit: ${editingHospital.name}`, `Wax ka beddel: ${editingHospital.name}`, `تعديل: ${editingHospital.name}`, `አርትዕ: ${editingHospital.name}`)
                          : tr('Register New Partner Hospital', 'Diiwaan-geli Cisbitaal Cusub', 'تسجيل مستشفى شريك جديد', 'አዲስ ሆስፒታል ይመዝግቡ')}
                      </h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeHospitalFormModal}
                    aria-label={isSo ? 'Xir' : 'Close'}
                    title={isSo ? 'Xir (Esc)' : 'Close (Esc)'}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              {/* Scrollable Form Content */}
              <form
                id="hospital-registry-form"
                onSubmit={handleSaveHospital}
                className="flex-1 min-h-0 flex flex-col overflow-hidden"
              >
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                  {/* Card 1: Hospital Logo & Institutional Identity */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-5">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                        <Building2 size={15} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('1. Hospital Logo & Institutional Identity', '1. Logada & Aqoonsiga Cisbitaalka', '1. شعار المستشفى والهوية المؤسسية', '1. የሆስፒታል ሎጎ እና መለያ')}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isSo
                            ? 'Soo geli logada rasmiga ah ee cisbitaalka iyo magaca, koodhka iyo shahaadooyinka.'
                            : 'Upload the official hospital crest/logo and define institutional classification.'}
                        </p>
                      </div>
                    </div>

                    {/* Logo Uploader Dropzone */}
                    <div
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) processLogoFile(file);
                      }}
                      className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-4 transition-colors hover:border-sky-400 dark:hover:border-sky-600"
                    >
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoFileChange}
                        className="hidden"
                      />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3.5 shrink-0">
                          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center p-1.5 shadow-xs overflow-hidden">
                            {hospitalForm.logoUrl ? (
                              <img
                                src={hospitalForm.logoUrl}
                                alt="Hospital logo preview"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <HospitalLogo hospital={previewHospital} size="lg" />
                            )}
                          </div>
                          <div className="sm:hidden">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {isSo ? 'Logada Cisbitaalka' : 'Hospital Logo'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              PNG, JPG, SVG, WEBP
                            </p>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 w-full space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="hidden sm:block">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                {tr('Official Hospital Logo', 'Logada Rasmiga Ah ee Cisbitaalka', 'الشعار الرسمي للمستشفى', 'የሆስፒታል ኦፊሴላዊ ሎጎ')}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {isSo
                                  ? 'Soo geli sawir (PNG, JPG, SVG, WEBP — ugu badnaan 5MB) ama geli URL.'
                                  : 'Drag & drop or upload PNG, JPG, SVG, WEBP (max 5MB), or paste an image URL.'}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => logoInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <Upload size={14} />
                                <span>{isSo ? 'Soo Geli Logo' : 'Upload Logo'}</span>
                              </button>
                              {hospitalForm.logoUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHospitalForm(prev => ({ ...prev, logoUrl: '' }));
                                    setLogoUploadError(null);
                                  }}
                                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors cursor-pointer"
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
                              value={hospitalForm.logoUrl.startsWith('data:') ? '' : hospitalForm.logoUrl}
                              onChange={e => {
                                setLogoUploadError(null);
                                setHospitalForm(prev => ({ ...prev, logoUrl: e.target.value }));
                              }}
                              placeholder={
                                hospitalForm.logoUrl.startsWith('data:')
                                  ? (isSo ? 'Sawirka logada waa la soo geliyay ✓' : 'Uploaded logo image ready ✓ (paste URL to replace)')
                                  : (isSo ? 'Ama halkan ku dheji URL-ka logada (https://...)' : 'Optional: paste external logo URL (https://...)')
                              }
                              className="w-full min-h-[36px] pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>

                          {logoUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {logoUploadError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div className="lg:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Magaca Buuxa ee Cisbitaalka *' : 'Hospital Full Name *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={hospitalForm.name}
                          onChange={e => setHospitalForm({ ...hospitalForm, name: e.target.value })}
                          placeholder="e.g., Acibadem Maslak Hospital, Istanbul"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Magaca Gaaban' : 'Short Name'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.shortName}
                          onChange={e => setHospitalForm({ ...hospitalForm, shortName: e.target.value })}
                          placeholder="e.g., Acibadem Maslak"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Koodhka Cisbitaalka' : 'Hospital Code'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.hospitalCode}
                          onChange={e => setHospitalForm({ ...hospitalForm, hospitalCode: e.target.value })}
                          placeholder="MB-HSP-106"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Nooca Cisbitaalka' : 'Hospital Classification'}
                        </label>
                        <select
                          value={hospitalForm.type}
                          onChange={e => setHospitalForm({ ...hospitalForm, type: e.target.value as Hospital['type'] })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                          <option value="International Referral Partner">International Referral Partner</option>
                          <option value="Regional Tertiary Center">Regional Tertiary Center</option>
                          <option value="Specialized Medical Center">Specialized Medical Center</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Xaaladda Xaqiijinta' : 'Accreditation Status'}
                        </label>
                        <select
                          value={hospitalForm.status}
                          onChange={e => setHospitalForm({ ...hospitalForm, status: e.target.value as Hospital['status'] })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                          <option value="Verified Partner">Verified Partner</option>
                          <option value="Active">Active</option>
                          <option value="Pending Accreditation">Pending Accreditation</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Shahaadooyinka (JCI, ISO)' : 'Accreditations'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.accreditations}
                          onChange={e => setHospitalForm({ ...hospitalForm, accreditations: e.target.value })}
                          placeholder="JCI, ISO 9001"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Sanadka la aasaasay' : 'Established Year'}
                        </label>
                        <input
                          type="number"
                          value={hospitalForm.establishedYear}
                          onChange={e => setHospitalForm({ ...hospitalForm, establishedYear: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {isSo ? 'Faahfaahinta Guud ee Cisbitaalka' : 'Clinical Overview & Capabilities'}
                      </label>
                      <textarea
                        rows={2}
                        value={hospitalForm.overview}
                        onChange={e => setHospitalForm({ ...hospitalForm, overview: e.target.value })}
                        placeholder={isSo ? 'Sharaxaad kooban oo ku saabsan adeegyada iyo tayada cisbitaalka...' : 'Describe surgical capabilities, accreditation highlights, and patient referral workflow...'}
                        className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </section>

                  {/* Card 2: Location & Official Contacts */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <MapPin size={15} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('2. Physical Location & Contact Desks', '2. Goobta & Xiriirka Rasmiga Ah', '2. الموقع الجغرافي وبيانات التواصل', '2. አድራሻ እና የመገናኛ መረጃ')}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isSo
                            ? 'Cinwaanka buuxa, telefoonka degdegga, email-ka gudbinta iyo isku-duwaha.'
                            : 'Address, emergency hotlines, referral desk email, and international coordinator.'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Dalka *' : 'Country *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={hospitalForm.country}
                          onChange={e => setHospitalForm({ ...hospitalForm, country: e.target.value })}
                          placeholder="Turkey / India / Kenya"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Magaalada *' : 'City *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={hospitalForm.city}
                          onChange={e => setHospitalForm({ ...hospitalForm, city: e.target.value })}
                          placeholder="Istanbul / New Delhi"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Ciwaanka Rasmiga Ah (Address) *' : 'Full Street Address *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={hospitalForm.address}
                          onChange={e => setHospitalForm({ ...hospitalForm, address: e.target.value })}
                          placeholder="Street, district, postal code..."
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Telefoonka Guud *' : 'Main Phone *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={hospitalForm.phone}
                          onChange={e => setHospitalForm({ ...hospitalForm, phone: e.target.value })}
                          placeholder="+90 212 304 4400"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Telefoonka Degdegga (24/7)' : 'Emergency Hotline'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.emergencyPhone}
                          onChange={e => setHospitalForm({ ...hospitalForm, emergencyPhone: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Email-ka Gudbinta *' : 'Official Referral Email *'}
                        </label>
                        <input
                          type="email"
                          required
                          value={hospitalForm.email}
                          onChange={e => setHospitalForm({ ...hospitalForm, email: e.target.value })}
                          placeholder="referrals@hospital.org"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Website-ka' : 'Official Website'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.website}
                          onChange={e => setHospitalForm({ ...hospitalForm, website: e.target.value })}
                          placeholder="https://..."
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Isku-duwaha Cisbitaalka' : 'Intl Desk Coordinator'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.coordinatorName}
                          onChange={e => setHospitalForm({ ...hospitalForm, coordinatorName: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Telefoonka Isku-duwaha' : 'Coordinator Phone'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.coordinatorPhone}
                          onChange={e => setHospitalForm({ ...hospitalForm, coordinatorPhone: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Fogaanta Garoonka' : 'Airport Distance'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.airportDistance}
                          onChange={e => setHospitalForm({ ...hospitalForm, airportDistance: e.target.value })}
                          placeholder="e.g., 30 min transfer"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Aagga Saacadda' : 'Timezone'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.timezone}
                          onChange={e => setHospitalForm({ ...hospitalForm, timezone: e.target.value })}
                          placeholder="EAT (UTC+3)"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Card 3: Capacity, Languages & Billing */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <BedDouble size={15} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('3. Clinical Capacity, Languages & Payments', '3. Awoodda Sariiraha, Luuqadaha & Lacag-bixinta', '3. السعة السريرية واللغات والدفع', '3. የአልጋ አቅም፣ ቋንቋዎች እና ክፍያ')}
                        </h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 items-end">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Tirada Sariiraha' : 'Total Beds'}
                        </label>
                        <input
                          type="number"
                          value={hospitalForm.bedCount}
                          onChange={e => setHospitalForm({ ...hospitalForm, bedCount: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Sariiraha ICU' : 'ICU Beds'}
                        </label>
                        <input
                          type="number"
                          value={hospitalForm.icuBeds}
                          onChange={e => setHospitalForm({ ...hospitalForm, icuBeds: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Qolalka Qalliinka' : 'Operating Theaters'}
                        </label>
                        <input
                          type="number"
                          value={hospitalForm.operatingTheaters}
                          onChange={e => setHospitalForm({ ...hospitalForm, operatingTheaters: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <label className="flex items-center gap-2.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={hospitalForm.emergency24x7}
                          onChange={e => setHospitalForm({ ...hospitalForm, emergency24x7: e.target.checked })}
                          className="rounded border-slate-300 text-sky-600"
                        />
                        <span className="truncate">{isSo ? 'Gargaar Degdeg 24/7' : '24/7 Emergency Unit'}</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Luuqadaha La Helo (Languages)' : 'Languages Supported (comma-separated)'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.languagesSupported}
                          onChange={e => setHospitalForm({ ...hospitalForm, languagesSupported: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {isSo ? 'Hababka Lacag-bixinta' : 'Accepted Payment Methods'}
                        </label>
                        <input
                          type="text"
                          value={hospitalForm.acceptedPaymentMethods}
                          onChange={e => setHospitalForm({ ...hospitalForm, acceptedPaymentMethods: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Card 4: Clinical Departments Builder */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <Layers size={15} />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('4. Clinical Departments', '4. Qaybaha Caafimaadka', '4. الأقسام السريرية', '4. የህክምና ክፍሎች')}
                        </h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                        {formDepartments.length} {isSo ? 'qaybood' : 'departments'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 items-end">
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Magaca Qaybta' : 'Department Name'}</label>
                        <input
                          type="text"
                          value={deptDraft.name}
                          onChange={e => setDeptDraft({ ...deptDraft, name: e.target.value })}
                          placeholder="e.g., Cardiology & Cath Lab"
                          className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Madaxa Qaybta' : 'Department Head'}</label>
                        <input
                          type="text"
                          value={deptDraft.headDoctor}
                          onChange={e => setDeptDraft({ ...deptDraft, headDoctor: e.target.value })}
                          placeholder="Dr. Name"
                          className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Dabaqa / Qaybta' : 'Floor / Wing'}</label>
                        <input
                          type="text"
                          value={deptDraft.floorOrWing}
                          onChange={e => setDeptDraft({ ...deptDraft, floorOrWing: e.target.value })}
                          placeholder="Block A · Floor 3"
                          className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Sariiraha' : 'Beds'}</label>
                        <input
                          type="number"
                          value={deptDraft.bedCapacity}
                          onChange={e => setDeptDraft({ ...deptDraft, bedCapacity: Number(e.target.value) })}
                          className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddDepartmentToForm}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-600 text-white text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
                      >
                        + {isSo ? 'Ku Dar Qayb' : 'Add Dept'}
                      </button>
                    </div>

                    {formDepartments.length > 0 && (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                        {formDepartments.map(dep => (
                          <div key={dep.id} className="p-3 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white truncate">{dep.name}</div>
                              <div className="text-slate-500 dark:text-slate-400 truncate">
                                {[dep.headDoctor, dep.floorOrWing, dep.bedCapacity ? `${dep.bedCapacity} beds` : ''].filter(Boolean).join(' · ') || 'Clinical Unit'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setFormDepartments(prev => prev.filter(d => d.id !== dep.id))}
                              aria-label={isSo ? 'Tirtir qaybta' : 'Remove department'}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Sticky Modal Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    {isSo ? '* Meelaha xiddigta leh waa khasab' : '* Required institutional fields'}
                  </span>
                  <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={closeHospitalFormModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {isSo ? 'Jooji' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {editingHospital
                        ? (isSo ? 'Keydi Isbeddelka Cisbitaalka' : 'Save Hospital Changes')
                        : (isSo ? 'Diiwaan-geli Cisbitaalka' : 'Register Partner Hospital')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}

      {/* HOSPITAL PROFILE WINDOW / FULL DOSSIER MODAL (Portaled above Header & Sidebar) */}
      {viewingHospital && typeof document !== 'undefined' && createPortal((() => {
        const hospDoctors = getHospitalDoctors(viewingHospital);
        const hospPatients = getHospitalPatients(viewingHospital);

        return (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={viewingHospital.name}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-hidden animate-in fade-in duration-150"
            onClick={() => setViewingHospitalId(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-5xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Hospital Header */}
              <div className="shrink-0 bg-slate-900 dark:bg-slate-950 text-white px-5 pt-5 pb-3.5 sm:px-7 sm:pt-6 sm:pb-4 border-b border-slate-800 relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-500/15 blur-3xl"
                />

                <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1 pr-10 sm:pr-0">
                    <HospitalLogo hospital={viewingHospital} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
                        <span className="font-mono font-bold text-sky-300 tabular-nums">{viewingHospital.hospitalCode}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>{viewingHospital.type}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                          <CheckCircle2 size={12} />
                          <span>{viewingHospital.status}</span>
                        </span>
                        {viewingHospital.emergency24x7 && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-amber-300 font-semibold">24/7 Emergency</span>
                          </>
                        )}
                      </div>

                      <h2 className="text-lg sm:text-2xl font-bold text-white mt-1 leading-snug tracking-tight" style={{ textWrap: 'balance' }}>
                        {viewingHospital.name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 mt-1">
                        <span className="inline-flex items-center gap-1 text-slate-300">
                          <MapPin size={12} className="text-sky-400 shrink-0" />
                          <span>{viewingHospital.city}, {viewingHospital.country}</span>
                        </span>
                        {viewingHospital.establishedYear && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="tabular-nums">Est. {viewingHospital.establishedYear}</span>
                          </>
                        )}
                        {viewingHospital.accreditations?.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-slate-300">{viewingHospital.accreditations.join(' · ')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Single Primary Action Cluster (No Duplicate Buttons) */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                    {perms.write && (
                      <button
                        type="button"
                        onClick={() => openHospitalDeletionAudit(viewingHospital)}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        title={tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')}
                      >
                        <Trash2 size={14} />
                        <span className="hidden sm:inline">{tr('Request Delete', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}</span>
                      </button>
                    )}
                    {perms.update && (
                      <button
                        type="button"
                        onClick={() => openEditHospitalForm(viewingHospital)}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Edit3 size={14} />
                        <span>{isSo ? 'Wax ka beddel' : 'Edit Hospital'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setViewingHospitalId(null)}
                      aria-label={isSo ? 'Xir' : 'Close'}
                      title={isSo ? 'Xir (Esc)' : 'Close (Esc)'}
                      className="absolute top-0 right-0 sm:relative w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                      <X size={17} />
                    </button>
                  </div>
                </div>

                {/* Section Navigation Tabs */}
                <div role="tablist" className="relative mt-4 pt-3 border-t border-slate-800/90 flex flex-nowrap items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {[
                    { id: 'overview' as const, icon: Building2, label: tr('Overview & Contact', 'Xogta Guud & Xiriirka', 'نظرة عامة والتواصل', 'አጠቃላይ እና አድራሻ') },
                    { id: 'departments' as const, icon: Layers, label: `${tr('Departments', 'Qaybaha Cisbitaalka', 'الأقسام الطبية', 'ክፍሎች')} (${viewingHospital.departments?.length || 0})` },
                    { id: 'doctors' as const, icon: Stethoscope, label: `${tr('Doctors Operating Here', 'Dhakhaatiirta Ka Hawl Gala', 'الأطباء العاملون', 'ሐኪሞች')} (${hospDoctors.length})` },
                    { id: 'referrals' as const, icon: Users, label: `${tr('Referred Patients', 'Bukaannada La Gudbiyay', 'المرضى المحولون', 'ታካሚዎች')} (${hospPatients.length})` }
                  ].map(tab => {
                    const active = profileTab === tab.id;
                    const TabIcon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setProfileTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <TabIcon size={13} className="shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Profile Window Body */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-white dark:bg-slate-900">
                {profileTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Capacity Metrics Strip */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                            {isSo ? 'Wadarta Sariiraha' : 'Total Beds'}
                          </div>
                          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono mt-1 tabular-nums">
                            {viewingHospital.bedCount}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          <BedDouble size={18} />
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                            {isSo ? 'Sariiraha ICU' : 'ICU Capacity'}
                          </div>
                          <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 font-mono mt-1 tabular-nums">
                            {viewingHospital.icuBeds ?? 0}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
                          <Activity size={18} />
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                            {isSo ? 'Qolalka Qalliinka' : 'Operating Theaters'}
                          </div>
                          <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 font-mono mt-1 tabular-nums">
                            {viewingHospital.operatingTheaters ?? 0}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                          <HeartPulse size={18} />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setProfileTab('doctors')}
                        className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {isSo ? 'Dhakhaatiirta' : 'Active Specialists'}
                          </div>
                          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 tabular-nums">
                            {hospDoctors.length}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <Stethoscope size={18} />
                        </div>
                      </button>
                    </div>

                    {/* Institutional Overview */}
                    <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        {tr('Institutional Profile & Clinical Scope', 'Faahfaahinta Cisbitaalka', 'نبذة عن المستشفى', 'የሆስፒታል መግለጫ')}
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed max-w-4xl">
                        {viewingHospital.overview || 'Accredited partner medical institution providing specialized diagnostic, surgical, and inpatient care.'}
                      </p>
                    </div>

                    {/* Contact Information & Physical Location Split */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                      {/* Contact Information */}
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                            <Phone size={15} className="text-sky-600 dark:text-sky-400 shrink-0" />
                            <span>{tr('Contact Information & Referral Desk', 'Xogta Xiriirka Cisbitaalka', 'بيانات التواصل ومكتب التحويل', 'የመገናኛ መረጃ')}</span>
                          </h3>

                          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                            <div className="py-2.5 flex items-center justify-between gap-3">
                              <span className="text-slate-500 dark:text-slate-400 shrink-0">{isSo ? 'Telefoonka Guud' : 'Main Switchboard'}</span>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <a href={`tel:${viewingHospital.phone}`} className="font-mono font-semibold text-sky-600 dark:text-sky-400 hover:underline tabular-nums truncate">
                                  {viewingHospital.phone}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(viewingHospital.phone)}
                                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                                  title={isSo ? 'Koobiyee telefoonka' : 'Copy phone'}
                                >
                                  {copiedValue === viewingHospital.phone ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                                </button>
                              </div>
                            </div>

                            {viewingHospital.emergencyPhone && (
                              <div className="py-2.5 flex items-center justify-between gap-3">
                                <span className="text-slate-500 dark:text-slate-400 shrink-0">{isSo ? 'Khadka Degdegga (24/7)' : '24/7 Emergency Hotline'}</span>
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <a href={`tel:${viewingHospital.emergencyPhone}`} className="font-mono font-semibold text-rose-600 dark:text-rose-400 hover:underline tabular-nums truncate">
                                    {viewingHospital.emergencyPhone}
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(viewingHospital.emergencyPhone || '')}
                                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                                    title={isSo ? 'Koobiyee khadka degdegga' : 'Copy emergency phone'}
                                  >
                                    {copiedValue === viewingHospital.emergencyPhone ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="py-2.5 flex items-center justify-between gap-3">
                              <span className="text-slate-500 dark:text-slate-400 shrink-0">{isSo ? 'Email-ka Rasmiga' : 'Official Email'}</span>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <a href={`mailto:${viewingHospital.email}`} className="font-semibold text-sky-600 dark:text-sky-400 hover:underline truncate">
                                  {viewingHospital.email}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(viewingHospital.email)}
                                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                                  title={isSo ? 'Koobiyee email-ka' : 'Copy email'}
                                >
                                  {copiedValue === viewingHospital.email ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                                </button>
                              </div>
                            </div>

                            {viewingHospital.website && (
                              <div className="py-2.5 flex items-center justify-between gap-3">
                                <span className="text-slate-500 dark:text-slate-400 shrink-0">Website</span>
                                <a
                                  href={viewingHospital.website.startsWith('http') ? viewingHospital.website : `https://${viewingHospital.website}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-400 hover:underline truncate"
                                >
                                  <Globe size={13} className="shrink-0" />
                                  <span className="truncate">{viewingHospital.website}</span>
                                </a>
                              </div>
                            )}
                          </div>
                        </div>

                        {viewingHospital.coordinatorName && (
                          <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-start gap-3">
                            <div className="p-2 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
                              <UserCheck size={16} />
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                {isSo ? 'Isku-duwaha Qaabilaadda Bukaanka' : 'International Desk Coordinator'}
                              </div>
                              <div className="text-sm font-bold text-slate-900 dark:text-white">{viewingHospital.coordinatorName}</div>
                              <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-0.5">
                                {viewingHospital.coordinatorPhone && <span className="font-mono tabular-nums">{viewingHospital.coordinatorPhone}</span>}
                                {viewingHospital.coordinatorEmail && <span>{viewingHospital.coordinatorEmail}</span>}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Location & Logistics */}
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                            <MapPin size={15} className="text-sky-600 dark:text-sky-400 shrink-0" />
                            <span>{tr('Location & Logistics', 'Goobta & Ciwaanka Cisbitaalka', 'الموقع الجغرافي واللوجستيات', 'አድራሻ እና ቦታ')}</span>
                          </h3>

                          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                            <div className="py-2.5 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Ciwaanka Buuxa' : 'Full Street Address'}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(viewingHospital.address)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer shrink-0"
                                >
                                  {copiedValue === viewingHospital.address ? <Check size={12} /> : <Copy size={12} />}
                                  <span>{copiedValue === viewingHospital.address ? (isSo ? 'La Koobiyeeyay' : 'Copied') : (isSo ? 'Koobiyee' : 'Copy')}</span>
                                </button>
                              </div>
                              <p className="font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                                {viewingHospital.address}
                              </p>
                            </div>

                            {viewingHospital.airportDistance && (
                              <div className="py-2.5 flex items-start justify-between gap-3">
                                <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 shrink-0">
                                  <Plane size={13} />
                                  <span>{isSo ? 'Garoonka' : 'Airport Access'}</span>
                                </span>
                                <span className="font-medium text-slate-800 dark:text-slate-200 text-right">{viewingHospital.airportDistance}</span>
                              </div>
                            )}

                            {viewingHospital.timezone && (
                              <div className="py-2.5 flex items-center justify-between gap-3">
                                <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 shrink-0">
                                  <Clock size={13} />
                                  <span>{isSo ? 'Saacadda' : 'Timezone'}</span>
                                </span>
                                <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">{viewingHospital.timezone}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                          <div>
                            <span className="font-semibold text-slate-500 dark:text-slate-400">{isSo ? 'Luuqadaha: ' : 'Languages: '}</span>
                            <span className="text-slate-800 dark:text-slate-200">{(viewingHospital.languagesSupported || []).join(' · ')}</span>
                          </div>
                          {viewingHospital.acceptedPaymentMethods && viewingHospital.acceptedPaymentMethods.length > 0 && (
                            <div>
                              <span className="font-semibold text-slate-500 dark:text-slate-400">{isSo ? 'Lacag-bixinta: ' : 'Payments: '}</span>
                              <span className="text-slate-800 dark:text-slate-200">{viewingHospital.acceptedPaymentMethods.join(' · ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {profileTab === 'departments' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {tr('Specialized Clinical Departments', 'Qaybaha Caafimaadka ee Cisbitaalka', 'الأقسام السريرية المتخصصة', 'የህክምና ክፍሎች')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {tr('Active medical units, department chairs, ward locations, and procedures available.', 'Waaxyaha firfircoon, madaxda qaybaha, iyo qalliinnada/baadhitaanada la qabto.', 'الأقسام الطبية ورؤساء الأقسام والإجراءات المتوفرة.', 'ንቁ የህክምና ክፍሎች እና የሚሰጡ አገልግሎቶች።')}
                        </p>
                      </div>
                      {perms.update && !showAddDeptForm && (
                        <button
                          type="button"
                          onClick={() => setShowAddDeptForm(true)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Plus size={14} />
                          <span>{isSo ? 'Ku Dar Qayb Cusub' : 'Add Department'}</span>
                        </button>
                      )}
                    </div>

                    {showAddDeptForm && (
                      <form onSubmit={handleAddDepartmentInsideProfile} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="lg:col-span-2">
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Magaca Qaybta *' : 'Department Name *'}</label>
                            <input
                              type="text"
                              required
                              value={newDeptForm.name}
                              onChange={e => setNewDeptForm({ ...newDeptForm, name: e.target.value })}
                              placeholder="e.g., Pediatric Cardiology"
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Madaxa Qaybta' : 'Head Doctor'}</label>
                            <input
                              type="text"
                              value={newDeptForm.headDoctor}
                              onChange={e => setNewDeptForm({ ...newDeptForm, headDoctor: e.target.value })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Dabaqa / Qaybta' : 'Floor / Wing'}</label>
                            <input
                              type="text"
                              value={newDeptForm.floorOrWing}
                              onChange={e => setNewDeptForm({ ...newDeptForm, floorOrWing: e.target.value })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddDeptForm(false)}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            {isSo ? 'Jooji' : 'Cancel'}
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                          >
                            {isSo ? 'Keydi Qaybta' : 'Save Department'}
                          </button>
                        </div>
                      </form>
                    )}

                    {(!viewingHospital.departments || viewingHospital.departments.length === 0) ? (
                      <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                        {isSo ? 'Weli qaybo gaar ah looma diiwaan-gelin cisbitaalkan.' : 'No clinical departments listed yet.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {viewingHospital.departments.map(dep => (
                          <div key={dep.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 hover:border-sky-500/40 transition-colors">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{dep.name}</h4>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {[dep.headDoctor, dep.floorOrWing].filter(Boolean).join(' · ') || 'Clinical Unit'}
                                </div>
                              </div>
                              {dep.bedCapacity !== undefined && (
                                <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums whitespace-nowrap shrink-0">
                                  {dep.bedCapacity} {isSo ? 'sariir' : 'beds'}
                                </span>
                              )}
                            </div>
                            {dep.keyProcedures && dep.keyProcedures.length > 0 && (
                              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">{isSo ? 'Adeegyada: ' : 'Procedures: '}</span>
                                <span>{dep.keyProcedures.join(' · ')}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {profileTab === 'doctors' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {tr('Doctors Operating at This Hospital', 'Dhakhaatiirta Ka Hawl Gala Cisbitaalkan', 'الأطباء العاملون في المستشفى', 'በዚህ ሆስፒታል የሚሰሩ ሐኪሞች')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {tr('Verified specialists affiliated with this facility for consultations, surgery, and second-opinion reviews.', 'Dhakhaatiirta takhasuska leh ee ka hawl gala cisbitaalkan.', 'الأطباء الاستشاريون المعتمدون في هذا المستشفى.', 'በዚህ ሆስፒታል ውስጥ ያሉ ስፔሻሊስት ሐኪሞች።')}
                        </p>
                      </div>
                      {(perms.write || perms.update) && !showAddDocForm && (
                        <button
                          type="button"
                          onClick={() => setShowAddDocForm(true)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Plus size={14} />
                          <span>{isSo ? 'Ku Dar Dhakhtar Cusub' : 'Add Specialist Doctor'}</span>
                        </button>
                      )}
                    </div>

                    {showAddDocForm && (
                      <form onSubmit={handleAddDoctorInsideProfile} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Darajada (Title)' : 'Title'}</label>
                            <input
                              type="text"
                              value={newDocForm.title}
                              onChange={e => setNewDocForm({ ...newDocForm, title: e.target.value })}
                              placeholder="Prof. Dr. / Dr."
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Magaca Koowaad *' : 'First Name *'}</label>
                            <input
                              type="text"
                              required
                              value={newDocForm.firstName}
                              onChange={e => setNewDocForm({ ...newDocForm, firstName: e.target.value })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Magaca Dambe' : 'Last Name'}</label>
                            <input
                              type="text"
                              value={newDocForm.lastName}
                              onChange={e => setNewDocForm({ ...newDocForm, lastName: e.target.value })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Takhasuska *' : 'Medical Specialty *'}</label>
                            <input
                              type="text"
                              required
                              value={newDocForm.specialty}
                              onChange={e => setNewDocForm({ ...newDocForm, specialty: e.target.value })}
                              placeholder="e.g., Cardiology"
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Qaybta Cisbitaalka' : 'Department'}</label>
                            <input
                              type="text"
                              value={newDocForm.department}
                              onChange={e => setNewDocForm({ ...newDocForm, department: e.target.value })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Telefoonka' : 'Phone'}</label>
                            <input
                              type="text"
                              value={newDocForm.phone}
                              onChange={e => setNewDocForm({ ...newDocForm, phone: e.target.value })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Email-ka' : 'Email'}</label>
                            <input
                              type="email"
                              value={newDocForm.email}
                              onChange={e => setNewDocForm({ ...newDocForm, email: e.target.value })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? `Khidmadda La-talinta (${currSym})` : `Consult Fee (${currSym})`}</label>
                            <input
                              type="number"
                              value={newDocForm.consultationFee}
                              onChange={e => setNewDocForm({ ...newDocForm, consultationFee: Number(e.target.value) })}
                              className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddDocForm(false)}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            {isSo ? 'Jooji' : 'Cancel'}
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
                          >
                            {isSo ? 'Keydi Dhakhtarka' : 'Save Specialist'}
                          </button>
                        </div>
                      </form>
                    )}

                    {hospDoctors.length === 0 ? (
                      <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                        {isSo ? 'Weli dhakhaatiir looma diiwaan-gelin cisbitaalkan.' : 'No specialist doctors linked to this hospital yet.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {hospDoctors.map(doc => {
                          const initials = doc.fullName
                            .replace(/^(Prof\.|Dr\.)\s*/gi, '')
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map(w => w[0]?.toUpperCase())
                            .join('') || 'DR';
                          return (
                            <div key={doc.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 hover:border-sky-500/40 transition-colors">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300 font-bold text-xs flex items-center justify-center shrink-0">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{doc.fullName}</div>
                                    <div className="text-xs font-semibold text-sky-600 dark:text-sky-400">{doc.specialty}</div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{doc.department}</div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className={`text-xs font-semibold block ${
                                    doc.status === 'On Leave'
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : doc.status === 'In Surgery / Busy'
                                        ? 'text-indigo-600 dark:text-indigo-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                  }`}>
                                    {doc.status || 'Active'}
                                  </span>
                                  {doc.consultationFee !== undefined && (
                                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                      {currSym}{doc.consultationFee}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                                {doc.licenseNumber && (
                                  <div>
                                    <span className="text-slate-400">{isSo ? 'Shatiga: ' : 'License: '}</span>
                                    <span className="font-mono tabular-nums">{doc.licenseNumber}</span>
                                  </div>
                                )}
                                {doc.availability && (
                                  <div>
                                    <span className="text-slate-400">{isSo ? 'Waqtiga: ' : 'Schedule: '}</span>
                                    <span>{doc.availability}</span>
                                  </div>
                                )}
                                {doc.languages && doc.languages.length > 0 && (
                                  <div>
                                    <span className="text-slate-400">{isSo ? 'Luuqadaha: ' : 'Languages: '}</span>
                                    <span>{doc.languages.join(' · ')}</span>
                                  </div>
                                )}
                                {(doc.phone || doc.email) && (
                                  <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                                    {doc.phone && (
                                      <a href={`tel:${doc.phone}`} className="font-mono text-sky-600 dark:text-sky-400 hover:underline tabular-nums">
                                        {doc.phone}
                                      </a>
                                    )}
                                    {doc.email && (
                                      <a href={`mailto:${doc.email}`} className="text-sky-600 dark:text-sky-400 hover:underline truncate">
                                        {doc.email}
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setViewingHospitalDoctor(doc)}
                                  title={tr('View Doctor Details', 'Eeg Xogta Dhakhtarka', 'عرض تفاصيل الطبيب', 'የሐኪሙን ዝርዝር ይመልከቱ')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-600/10 text-sky-600 hover:bg-sky-600 hover:text-white dark:bg-sky-500/15 dark:text-sky-400 dark:hover:bg-sky-600 dark:hover:text-white transition-colors cursor-pointer"
                                >
                                  <Eye size={13} />
                                  <span>{tr('View', 'Eeg', 'عرض', 'እይ')}</span>
                                </button>
                                {(perms.write || perms.update) && (
                                  <button
                                    type="button"
                                    onClick={() => openEditHospitalDoctor(doc)}
                                    title={tr('Edit Doctor', 'Wax ka beddel Dhakhtarka', 'تعديل الطبيب', 'ሐኪሙን አርትዕ')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-indigo-600 hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-indigo-600 dark:hover:text-white transition-colors cursor-pointer"
                                  >
                                    <Edit3 size={13} />
                                    <span>{tr('Edit', 'Beddel', 'تعديل', 'አርትዕ')}</span>
                                  </button>
                                )}
                                {(perms.delete || perms.write || perms.update) && (
                                  <button
                                    type="button"
                                    onClick={() => setDeletingHospitalDoctor(doc)}
                                    title={tr('Delete Doctor', 'Tirtir Dhakhtarka', 'حذف الطبيب', 'ሐኪሙን ሰርዝ')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white dark:bg-rose-950/50 dark:text-rose-400 dark:hover:bg-rose-600 dark:hover:text-white transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={13} />
                                    <span>{tr('Delete', 'Tirtir', 'حذف', 'ሰርዝ')}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {profileTab === 'referrals' && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {tr('Referred Patients & Active Cases', 'Bukaannada Loo Gudbiyay Cisbitaalkan', 'المرضى المحولون لهذا المستشفى', 'ወደዚህ ሆስፒታል የተላኩ ታካሚዎች')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tr('Patients whose referral destination or assigned specialist doctor belongs to this hospital.', 'Bukaannada ku xiran cisbitaalkan ama dhakhaatiirtiisa.', 'المرضى المرتبطون بهذا المستشفى.', 'ከዚህ ሆስፒታል ጋር የተያያዙ ታካሚዎች።')}
                      </p>
                    </div>

                    {hospPatients.length === 0 ? (
                      <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                        {isSo ? 'Weli bukaan si toos ah looguma gudbin cisbitaalkan.' : 'No active patient referrals linked to this hospital yet.'}
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-left text-xs sm:text-sm border-collapse">
                          <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                            <tr>
                              <th className="px-4 py-3 whitespace-nowrap">{isSo ? 'Koodhka' : 'Patient ID'}</th>
                              <th className="px-4 py-3 whitespace-nowrap">{isSo ? 'Magaca Bukaanka' : 'Patient Name'}</th>
                              <th className="px-4 py-3 whitespace-nowrap">{isSo ? 'Xaaladda Caafimaad' : 'Condition / Specialty'}</th>
                              <th className="px-4 py-3 whitespace-nowrap">{isSo ? 'Heerka Kiiska' : 'Case Status'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {hospPatients.map(pat => (
                              <tr key={pat.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                <td className="px-4 py-3 font-mono text-xs font-bold text-sky-600 dark:text-sky-400 tabular-nums whitespace-nowrap">
                                  {pat.patientCode || pat.patientId}
                                </td>
                                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                  {pat.fullName || `${pat.firstName || ''} ${pat.lastName || ''}`.trim()}
                                </td>
                                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                  <div>{pat.primaryCondition || pat.chiefComplaint || pat.primaryDiagnosis}</div>
                                  <div className="text-xs text-slate-400">{pat.specialtyRequired || pat.requiredSpecialty}</div>
                                </td>
                                <td className="px-4 py-3 font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                  {pat.caseStatus}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      <DeletionAuditModal
        target={deleteAuditTarget}
        onClose={() => setDeleteAuditTarget(null)}
        onSubmitted={submitted => {
          if (viewingHospitalId && viewingHospitalId === submitted.entityId) {
            setViewingHospitalId(null);
          }
        }}
      />

      {/* View Hospital Specialist Doctor Modal */}
      {viewingHospitalDoctor && viewingHospital && typeof document !== 'undefined' && createPortal((() => {
        const doc = viewingHospitalDoctor;
        const initials = doc.fullName
          .replace(/^(Prof\.|Dr\.)\s*/gi, '')
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map(w => w[0]?.toUpperCase())
          .join('') || 'DR';
        return (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-label={doc.fullName}
            className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
            onClick={() => setViewingHospitalDoctor(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="bg-slate-900 dark:bg-slate-950 text-white px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/30 font-bold text-sm flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        doc.status === 'On Leave'
                          ? 'bg-amber-500/20 text-amber-300'
                          : doc.status === 'In Surgery / Busy'
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                      }`}>
                        {doc.status || 'Active'}
                      </span>
                      {doc.consultationFee !== undefined && (
                        <span className="font-mono text-xs font-bold text-sky-300 tabular-nums">
                          {currSym}{doc.consultationFee}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white mt-1 truncate">{doc.fullName}</h3>
                    <p className="text-xs text-sky-300 font-medium truncate">{doc.specialty}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingHospitalDoctor(null)}
                  aria-label={tr('Close', 'Xidh', 'إغلاق', 'ዝጋ')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-3 text-xs sm:text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                    <span className="text-[11px] font-semibold text-slate-400 block">{tr('Hospital', 'Cisbitaalka', 'المستشفى', 'ሆስፒታል')}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{viewingHospital.name}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                    <span className="text-[11px] font-semibold text-slate-400 block">{tr('Department', 'Qaybta', 'القسم', 'ክፍል')}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{doc.department || doc.specialty}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                    <span className="text-[11px] font-semibold text-slate-400 block">{tr('License Number', 'Shatiga', 'رقم الترخيص', 'የፈቃድ ቁጥር')}</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">{doc.licenseNumber || '—'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                    <span className="text-[11px] font-semibold text-slate-400 block">{tr('Schedule', 'Waqtiga Shaqada', 'جدول العمل', 'የስራ ሰዓት')}</span>
                    <span className="font-medium text-slate-900 dark:text-white">{doc.availability || '—'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                  <span className="text-[11px] font-semibold text-slate-400 block">{tr('Languages Spoken', 'Luuqadaha', 'اللغات', 'ቋንቋዎች')}</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {doc.languages && doc.languages.length > 0 ? doc.languages.join(' · ') : '—'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                    <span className="text-[11px] font-semibold text-slate-400 block">{tr('Phone', 'Telefoonka', 'الهاتف', 'ስልክ')}</span>
                    {doc.phone ? (
                      <a href={`tel:${doc.phone}`} className="font-mono font-semibold text-sky-600 dark:text-sky-400 hover:underline tabular-nums">
                        {doc.phone}
                      </a>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 min-w-0">
                    <span className="text-[11px] font-semibold text-slate-400 block">{tr('Email', 'Email-ka', 'البريد الإلكتروني', 'ኢሜይል')}</span>
                    {doc.email ? (
                      <a href={`mailto:${doc.email}`} className="font-medium text-sky-600 dark:text-sky-400 hover:underline block truncate">
                        {doc.email}
                      </a>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
                {(perms.delete || perms.write || perms.update) && (
                  <button
                    type="button"
                    onClick={() => setDeletingHospitalDoctor(doc)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white dark:bg-rose-950/60 dark:text-rose-400 dark:hover:bg-rose-600 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                    <span>{tr('Delete', 'Tirtir', 'حذف', 'ሰርዝ')}</span>
                  </button>
                )}
                {(perms.write || perms.update) && (
                  <button
                    type="button"
                    onClick={() => openEditHospitalDoctor(doc)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                  >
                    <Edit3 size={14} />
                    <span>{tr('Edit Doctor', 'Wax ka beddel', 'تعديل الطبيب', 'ሐኪም አርትዕ')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingHospitalDoctor(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 cursor-pointer"
                >
                  {tr('Close', 'Xidh', 'إغلاق', 'ዝጋ')}
                </button>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* Edit Hospital Specialist Doctor Modal */}
      {editingHospitalDoctor && viewingHospital && typeof document !== 'undefined' && createPortal(
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          role="dialog"
          aria-modal="true"
          aria-label={tr('Edit Specialist Doctor', 'Wax ka beddel Dhakhtarka', 'تعديل الطبيب', 'ሐኪም አርትዕ')}
          className="fixed inset-0 z-[115] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
          onClick={() => setEditingHospitalDoctor(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-slate-900 dark:bg-slate-950 text-white px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold">
                  {tr('Edit Specialist Doctor', 'Wax ka beddel Xogta Dhakhtarka', 'تعديل بيانات الطبيب', 'የሐኪሙን መረጃ አርትዕ')}
                </h3>
                <p className="text-xs text-slate-400 truncate">{viewingHospital.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingHospitalDoctor(null)}
                aria-label={tr('Close', 'Xidh', 'إغلاق', 'ዝጋ')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditHospitalDoctor} className="overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Title (Optional)', 'Darajada (Ikhtiyaari)', 'اللقب (اختياري)', 'ማዕረግ (አማራጭ)')}</label>
                  <select
                    value={editDocForm.title}
                    onChange={e => setEditDocForm({ ...editDocForm, title: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    <option value="">{tr('No Title (None)', 'Title La’aan', 'بدون لقب', 'ያለ ማዕረግ')}</option>
                    <option value="Dr.">Dr.</option>
                    <option value="Prof. Dr.">Prof. Dr.</option>
                    <option value="Prof.">Prof.</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Ms.">Ms.</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('First Name *', 'Magaca Koowaad *', 'الاسم الأول *', 'የመጀመሪያ ስም *')}</label>
                  <input
                    type="text"
                    required
                    value={editDocForm.firstName}
                    onChange={e => setEditDocForm({ ...editDocForm, firstName: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Last Name', 'Magaca Dambe', 'اسم العائلة', 'የአባት ስም')}</label>
                  <input
                    type="text"
                    value={editDocForm.lastName}
                    onChange={e => setEditDocForm({ ...editDocForm, lastName: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Medical Specialty *', 'Takhasuska *', 'التخصص الطبي *', 'የህክምና ስፔሻሊቲ *')}</label>
                  <input
                    type="text"
                    required
                    value={editDocForm.specialty}
                    onChange={e => setEditDocForm({ ...editDocForm, specialty: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Department', 'Qaybta', 'القسم', 'ክፍል')}</label>
                  <input
                    type="text"
                    value={editDocForm.department}
                    onChange={e => setEditDocForm({ ...editDocForm, department: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}</label>
                  <select
                    value={editDocForm.status}
                    onChange={e => setEditDocForm({ ...editDocForm, status: e.target.value as 'Active' | 'In Surgery / Busy' | 'On Leave' })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="In Surgery / Busy">In Surgery / Busy</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr(`Consult Fee (${currSym})`, `Khidmadda (${currSym})`, `رسوم الاستشارة (${currSym})`, `የምክክር ክፍያ (${currSym})`)}</label>
                  <input
                    type="number"
                    min={0}
                    value={editDocForm.consultationFee}
                    onChange={e => setEditDocForm({ ...editDocForm, consultationFee: Number(e.target.value) })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('License Number', 'Shatiga', 'رقم الترخيص', 'የፈቃድ ቁጥር')}</label>
                  <input
                    type="text"
                    value={editDocForm.licenseNumber}
                    onChange={e => setEditDocForm({ ...editDocForm, licenseNumber: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Phone', 'Telefoonka', 'الهاتف', 'ስልክ')}</label>
                  <input
                    type="text"
                    value={editDocForm.phone}
                    onChange={e => setEditDocForm({ ...editDocForm, phone: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Email', 'Email-ka', 'البريد الإلكتروني', 'ኢሜይል')}</label>
                  <input
                    type="email"
                    value={editDocForm.email}
                    onChange={e => setEditDocForm({ ...editDocForm, email: e.target.value })}
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Languages', 'Luuqadaha', 'اللغات', 'ቋንቋዎች')}</label>
                  <input
                    type="text"
                    value={editDocForm.languages}
                    onChange={e => setEditDocForm({ ...editDocForm, languages: e.target.value })}
                    placeholder="English, Somali"
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{tr('Schedule', 'Waqtiga Shaqada', 'جدول العمل', 'የስራ ሰዓት')}</label>
                  <input
                    type="text"
                    value={editDocForm.availability}
                    onChange={e => setEditDocForm({ ...editDocForm, availability: e.target.value })}
                    placeholder="Mon - Fri · 09:00 - 17:00"
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingHospitalDoctor(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
                >
                  {tr('Save Changes', 'Keydi Isbeddelka', 'حفظ التغييرات', 'ለውጦችን አስቀምጥ')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Hospital Specialist Doctor Confirmation Modal */}
      {deletingHospitalDoctor && viewingHospital && typeof document !== 'undefined' && createPortal(
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          role="dialog"
          aria-modal="true"
          aria-label={tr('Confirm Delete Doctor', 'Xaqiiji Tirtiridda Dhakhtarka', 'تأكيد حذف الطبيب', 'የሐኪም ስረዛ አረጋግጥ')}
          className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
          onClick={() => setDeletingHospitalDoctor(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 max-w-md w-full shadow-2xl overflow-hidden p-5 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0">
                <Trash2 size={20} />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {tr('Remove Specialist Doctor?', 'Ma Hubtaa Inaad Saarto Dhakhtarkan?', 'هل أنت متأكد من حذف الطبيب؟', 'ሐኪሙን ማስወገድ ይፈልጋሉ?')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {tr(
                    `${deletingHospitalDoctor.fullName} (${deletingHospitalDoctor.specialty}) will be removed from ${viewingHospital.name}.`,
                    `${deletingHospitalDoctor.fullName} (${deletingHospitalDoctor.specialty}) waa laga saari doonaa ${viewingHospital.name}.`,
                    `سيتم إزالة ${deletingHospitalDoctor.fullName} (${deletingHospitalDoctor.specialty}) من ${viewingHospital.name}.`,
                    `${deletingHospitalDoctor.fullName} (${deletingHospitalDoctor.specialty}) ከ${viewingHospital.name} ይወገዳል።`
                  )}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingHospitalDoctor(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {tr('Cancel', 'Jooji', 'إلغاء', 'ተወው')}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteHospitalDoctor}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                {tr('Delete Doctor', 'Haa, Tirtir', 'نعم، احذف', 'አዎ፣ ሰርዝ')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
