import React, { useState, useMemo } from 'react';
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
  Activity
} from 'lucide-react';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { useData } from '../services/dataService';
import { Hospital, HospitalDepartment, HospitalDoctorRosterItem, MedicalDoctor } from '../types';

const getDocDisplayName = (d: MedicalDoctor) =>
  d.fullName || `${d.title ? `${d.title} ` : ''}${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Specialist Doctor';

export const Hospitals: React.FC = () => {
  const {
    hospitals,
    doctors,
    patients,
    addHospital,
    updateHospital,
    deleteHospital,
    addDoctor,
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
        id: 'Hospital Network',
        label: tr('Hospital Network Directory', 'Shabakadda Cisbitaallada', 'شبكة المستشفيات المعتمدة', 'የሆስፒታሎች ኔትወርክ'),
        icon: Building2
      },
      {
        id: 'Partner Registration',
        label: tr('Register / Edit Hospital', 'Diiwaan-geli Cisbitaal', 'تسجيل / تعديل مستشفى', 'ሆስፒታል መመዝገቢያ'),
        icon: Plus
      }
    ];
    return tabs.filter(tab => canAccessTab('hospitals', tab.id));
  }, [canAccessTab, lang]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'Hospital Network');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Hospital Profile Window State
  const [viewingHospitalId, setViewingHospitalId] = useState<string | null>(null);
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

  // Create / Edit Hospital Form State
  const [editingHospital, setEditingHospital] = useState<Hospital | null>(null);
  const [hospitalForm, setHospitalForm] = useState({
    hospitalCode: '',
    name: '',
    shortName: '',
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

  const perms = getTabPermissions('hospitals', activeTab);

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
  };

  const openNewHospitalForm = () => {
    const nextCode = `MB-HSP-${101 + hospitals.length}`;
    setEditingHospital(null);
    setHospitalForm({
      hospitalCode: nextCode,
      name: '',
      shortName: '',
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
    setActiveTab('Partner Registration');
  };

  const openEditHospitalForm = (hosp: Hospital) => {
    setEditingHospital(hosp);
    setHospitalForm({
      hospitalCode: hosp.hospitalCode,
      name: hosp.name,
      shortName: hosp.shortName || '',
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
    setActiveTab('Partner Registration');
  };

  const handleAddDepartmentToForm = () => {
    if (!deptDraft.name.trim()) return;
    const newDept: HospitalDepartment = {
      id: `dep-${Date.now()}`,
      name: deptDraft.name.trim(),
      headDoctor: deptDraft.headDoctor.trim() || undefined,
      bedCapacity: Number(deptDraft.bedCapacity) || undefined,
      floorOrWing: deptDraft.floorOrWing.trim() || undefined,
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
      type: hospitalForm.type,
      status: hospitalForm.status,
      accreditations: hospitalForm.accreditations.split(',').map(s => s.trim()).filter(Boolean),
      establishedYear: Number(hospitalForm.establishedYear) || undefined,
      overview: hospitalForm.overview.trim(),
      country: hospitalForm.country.trim(),
      city: hospitalForm.city.trim(),
      address: hospitalForm.address.trim(),
      airportDistance: hospitalForm.airportDistance.trim() || undefined,
      timezone: hospitalForm.timezone.trim() || undefined,
      phone: hospitalForm.phone.trim(),
      emergencyPhone: hospitalForm.emergencyPhone.trim() || undefined,
      email: hospitalForm.email.trim(),
      website: hospitalForm.website.trim() || undefined,
      coordinatorName: hospitalForm.coordinatorName.trim() || undefined,
      coordinatorPhone: hospitalForm.coordinatorPhone.trim() || undefined,
      coordinatorEmail: hospitalForm.coordinatorEmail.trim() || undefined,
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

    setEditingHospital(null);
    setActiveTab('Hospital Network');
  };

  const handleAddDepartmentInsideProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingHospital || !newDeptForm.name.trim()) return;
    const dept: HospitalDepartment = {
      id: `dep-${Date.now()}`,
      name: newDeptForm.name.trim(),
      headDoctor: newDeptForm.headDoctor.trim() || undefined,
      bedCapacity: Number(newDeptForm.bedCapacity) || undefined,
      floorOrWing: newDeptForm.floorOrWing.trim() || undefined,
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

  return (
    <div className="max-w-[1440px] mx-auto w-full space-y-6" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Header Banner (Matching Platform Pages) */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-900 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-sky-600/10 text-sky-600 dark:text-sky-400 shrink-0 ring-2 sm:ring-4 ring-sky-500/10 mt-0.5 sm:mt-0">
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

        {/* Navigation Tabs */}
        <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-slate-100/80 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-inner w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative z-10">
          {availableTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'Partner Registration' && !editingHospital) {
                    openNewHospitalForm();
                  } else {
                    if (tab.id !== 'Partner Registration') setEditingHospital(null);
                    setActiveTab(tab.id);
                  }
                }}
                style={isActive ? { backgroundColor: theme.primaryColor || '#0284c7', boxShadow: `0 4px 14px ${(theme.primaryColor || '#0284c7')}40` } : {}}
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

      {/* TAB 1: HOSPITAL NETWORK DIRECTORY */}
      {activeTab === 'Hospital Network' && (
        <div className="space-y-5">
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {tr('Partner Hospitals', 'Wadarta Cisbitaallada', 'إجمالي المستشفيات', 'አጋር ሆስፒታሎች')}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">
                  {hospitals.length}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
                <Building2 size={22} />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {tr('Verified Accreditation', 'Cisbitaallada La Xaqiijiyay', 'المستشفيات المعتمدة', 'የተረጋገጡ ማዕከላት')}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 font-mono tabular-nums">
                  {verifiedPartnersCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <ShieldCheck size={22} />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {tr('Clinical Departments', 'Qaybaha Caafimaadka', 'الأقسام الطبية', 'የህክምና ክፍሎች')}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-indigo-600 dark:text-indigo-400 mt-1 font-mono tabular-nums">
                  {totalDepartmentsCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                <Layers size={22} />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {tr('Operating Specialists', 'Dhakhaatiirta Ka Hawl Gala', 'الأطباء العاملون', 'ስፔሻሊስት ሐኪሞች')}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1 font-mono tabular-nums">
                  {totalAffiliatedDoctorsCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                <Stethoscope size={22} />
              </div>
            </div>
          </div>

          {/* Search & Filters Toolbar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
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
                className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={countryFilter}
                onChange={e => setCountryFilter(e.target.value)}
                className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
              >
                <option value="All">{tr('All Countries', 'Dhammaan Dalalka', 'كل الدول', 'ሁሉም ሀገራት')}</option>
                {uniqueCountries.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
              >
                <option value="All">{tr('All Hospital Types', 'Dhammaan Noocyada', 'كل الأنواع', 'ሁሉም ዓይነቶች')}</option>
                <option value="International Referral Partner">International Referral Partner</option>
                <option value="Regional Tertiary Center">Regional Tertiary Center</option>
                <option value="Specialized Medical Center">Specialized Medical Center</option>
              </select>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={isSo ? 'Muuqaalka Kaadhadhka' : 'Card Grid View'}
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={isSo ? 'Muuqaalka Shaxda' : 'Table View'}
                >
                  <List size={16} />
                </button>
              </div>

              {perms.write && canAccessTab('hospitals', 'Partner Registration') && (
                <button
                  type="button"
                  onClick={openNewHospitalForm}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus size={15} />
                  <span>{tr('Add Hospital', 'Ku Dar Cisbitaal', 'إضافة مستشفى', 'ሆስፒታል ጨምር')}</span>
                </button>
              )}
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
            /* GRID VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredHospitals.map(hosp => {
                const hospDoctors = getHospitalDoctors(hosp);
                const hospPatients = getHospitalPatients(hosp);
                return (
                  <div
                    key={hosp.id}
                    onClick={() => openHospitalProfile(hosp)}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-sky-500/60 transition-colors cursor-pointer flex flex-col justify-between overflow-hidden group"
                  >
                    <div className="p-5 space-y-4">
                      {/* Clean Unboxed Header Metadata */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                              {hosp.hospitalCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{hosp.city}, {hosp.country}</span>
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1 leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors" style={{ textWrap: 'balance' }}>
                            {hosp.name}
                          </h3>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {hosp.type}
                          </div>
                        </div>
                        <span className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
                          hosp.status === 'Verified Partner'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : hosp.status === 'Active'
                              ? 'text-sky-600 dark:text-sky-400'
                              : 'text-amber-600 dark:text-amber-400'
                        }`}>
                          <CheckCircle2 size={13} />
                          <span>{hosp.status === 'Verified Partner' ? (isSo ? 'La Xaqiijiyay' : 'Verified') : hosp.status}</span>
                        </span>
                      </div>

                      <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                        {hosp.overview}
                      </p>

                      {/* Contact & Location Summary */}
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2 min-w-0">
                          <MapPin size={13} className="text-slate-400 shrink-0" />
                          <span className="truncate">{hosp.address}</span>
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                          <Phone size={13} className="text-slate-400 shrink-0" />
                          <span className="font-mono tabular-nums truncate">{hosp.phone}</span>
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                          <Mail size={13} className="text-slate-400 shrink-0" />
                          <span className="truncate">{hosp.email}</span>
                        </div>
                      </div>

                      {/* Departments Summary */}
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] font-semibold text-slate-400 mb-1">
                          {tr('Key Departments', 'Qaybaha Muhiimka Ah', 'الأقسام الرئيسية', 'ዋና ክፍሎች')}
                        </div>
                        <div className="text-xs font-medium text-slate-700 dark:text-slate-200 line-clamp-1">
                          {(hosp.departments || []).map(d => d.name).join(' · ') || (isSo ? 'Qaybo kala duwan' : 'Multi-Specialty')}
                        </div>
                      </div>
                    </div>

                    {/* Metrics & Actions Footer */}
                    <div>
                      <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 grid grid-cols-4 gap-2 text-center">
                        <div>
                          <div className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                            {hosp.departments?.length || 0}
                          </div>
                          <div className="text-[11px] text-slate-500">{isSo ? 'Qaybo' : 'Depts'}</div>
                        </div>
                        <div>
                          <div className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                            {hospDoctors.length}
                          </div>
                          <div className="text-[11px] text-slate-500">{isSo ? 'Dhakhaatiir' : 'Doctors'}</div>
                        </div>
                        <div>
                          <div className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                            {hosp.bedCount}
                          </div>
                          <div className="text-[11px] text-slate-500">{isSo ? 'Sariiro' : 'Beds'}</div>
                        </div>
                        <div>
                          <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {hospPatients.length}
                          </div>
                          <div className="text-[11px] text-slate-500">{isSo ? 'Bukaanno' : 'Cases'}</div>
                        </div>
                      </div>

                      <div
                        className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openHospitalProfile(hosp)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600/10 text-sky-600 hover:bg-sky-600 hover:text-white dark:bg-sky-500/15 dark:text-sky-400 dark:hover:bg-sky-600 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye size={14} />
                          <span>{tr('Open Hospital Profile', 'Eeg Profile-ka Cisbitaalka', 'عرض ملف المستشفى', 'የሆስፒታል መገለጫ ክፈት')}</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {perms.update && (
                            <button
                              type="button"
                              onClick={() => openEditHospitalForm(hosp)}
                              title={isSo ? 'Wax ka beddel' : 'Edit Hospital'}
                              className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Edit3 size={15} />
                            </button>
                          )}
                          {perms.write && (
                            <button
                              type="button"
                              onClick={() => deleteHospital(hosp.id)}
                              title={isSo ? 'Tirtir' : 'Delete Hospital'}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Trash2 size={15} />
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
            /* TABLE VIEW */
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Cisbitaalka & Koodhka' : 'Hospital & Code'}</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Goobta & Dalka' : 'Location'}</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">{isSo ? 'Xiriirka' : 'Contact'}</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">{isSo ? 'Qaybaha' : 'Depts'}</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">{isSo ? 'Dhakhaatiirta' : 'Doctors'}</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">{isSo ? 'Sariiraha' : 'Beds'}</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">{isSo ? 'Ficil' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredHospitals.map(hosp => {
                      const hospDoctors = getHospitalDoctors(hosp);
                      return (
                        <tr
                          key={hosp.id}
                          onClick={() => openHospitalProfile(hosp)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                              {hosp.hospitalCode}
                            </div>
                            <div className="font-bold text-slate-900 dark:text-white">{hosp.name}</div>
                            <div className="text-xs text-slate-500">{hosp.type}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{hosp.city}, {hosp.country}</div>
                            <div className="text-xs text-slate-500 max-w-[220px] truncate">{hosp.address}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-mono text-xs text-slate-800 dark:text-slate-200 tabular-nums">{hosp.phone}</div>
                            <div className="text-xs text-slate-500 truncate max-w-[200px]">{hosp.email}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            {hosp.departments?.length || 0}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                            {hospDoctors.length}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            {hosp.bedCount}
                          </td>
                          <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openHospitalProfile(hosp)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600/10 text-sky-600 hover:bg-sky-600 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                <Eye size={13} />
                                <span>{isSo ? 'Profile' : 'Profile'}</span>
                              </button>
                              {perms.update && (
                                <button
                                  type="button"
                                  onClick={() => openEditHospitalForm(hosp)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  <Edit3 size={14} />
                                </button>
                              )}
                              {perms.write && (
                                <button
                                  type="button"
                                  onClick={() => deleteHospital(hosp.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer"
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
      )}

      {/* TAB 2: REGISTER / EDIT PARTNER HOSPITAL */}
      {activeTab === 'Partner Registration' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingHospital
                  ? tr(`Edit Hospital: ${editingHospital.name}`, `Wax ka beddel: ${editingHospital.name}`, `تعديل: ${editingHospital.name}`, `አርትዕ: ${editingHospital.name}`)
                  : tr('Register New Partner Hospital', 'Diiwaan-geli Cisbitaal Cusub', 'تسجيل مستشفى شريك جديد', 'አዲስ ሆስፒታል ይመዝግቡ')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tr(
                  'Enter complete institutional contact details, physical location, capacity metrics, and clinical departments.',
                  'Buuxi xogta cisbitaalka: magaca, xiriirka, goobta, awoodda sariiraha, iyo qaybaha caafimaadka.',
                  'أدخل بيانات التواصل والموقع الجغرافي والسعة الاستيعابية والأقسام السريرية.',
                  'የሆስፒታሉን አድራሻ፣ የመገናኛ መረጃ፣ አቅም እና የህክምና ክፍሎችን ያስገቡ።'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingHospital(null);
                setActiveTab('Hospital Network');
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {isSo ? 'Ku Noqo Shabakadda' : 'Back to Directory'}
            </button>
          </div>

          <form onSubmit={handleSaveHospital} className="space-y-6">
            {/* Section 1: Identity */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Nooca Cisbitaalka' : 'Hospital Classification'}
                </label>
                <select
                  value={hospitalForm.type}
                  onChange={e => setHospitalForm({ ...hospitalForm, type: e.target.value as Hospital['type'] })}
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="International Referral Partner">International Referral Partner</option>
                  <option value="Regional Tertiary Center">Regional Tertiary Center</option>
                  <option value="Specialized Medical Center">Specialized Medical Center</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Xaaladda Xaqiijinta' : 'Accreditation Status'}
                </label>
                <select
                  value={hospitalForm.status}
                  onChange={e => setHospitalForm({ ...hospitalForm, status: e.target.value as Hospital['status'] })}
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Verified Partner">Verified Partner</option>
                  <option value="Active">Active</option>
                  <option value="Pending Accreditation">Pending Accreditation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Shahaadooyinka (JCI, ISO)' : 'Accreditations (comma-separated)'}
                </label>
                <input
                  type="text"
                  value={hospitalForm.accreditations}
                  onChange={e => setHospitalForm({ ...hospitalForm, accreditations: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                {isSo ? 'Faahfaahinta Guud ee Cisbitaalka' : 'Clinical Overview & Capabilities'}
              </label>
              <textarea
                rows={3}
                value={hospitalForm.overview}
                onChange={e => setHospitalForm({ ...hospitalForm, overview: e.target.value })}
                placeholder={isSo ? 'Sharaxaad kooban oo ku saabsan adeegyada iyo tayada cisbitaalka...' : 'Describe surgical capabilities, accreditation highlights, and patient referral workflow...'}
                className="w-full p-3.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            {/* Section 2: Location & Contact */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Dalka *' : 'Country *'}
                </label>
                <input
                  type="text"
                  required
                  value={hospitalForm.country}
                  onChange={e => setHospitalForm({ ...hospitalForm, country: e.target.value })}
                  placeholder="Turkey / India / Kenya / Somaliland"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  placeholder="Istanbul / New Delhi / Nairobi"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Ciwaanka Rasmiga Ah (Address) *' : 'Full Street Address *'}
                </label>
                <input
                  type="text"
                  required
                  value={hospitalForm.address}
                  onChange={e => setHospitalForm({ ...hospitalForm, address: e.target.value })}
                  placeholder="Street, district, postal code..."
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Section 3: Referral Coordinator & Capacity */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Isku-duwaha Cisbitaalka (Coordinator)' : 'International Desk Coordinator'}
                </label>
                <input
                  type="text"
                  value={hospitalForm.coordinatorName}
                  onChange={e => setHospitalForm({ ...hospitalForm, coordinatorName: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Fogaanta Garoonka Diyaaradaha' : 'Airport Transfer Distance'}
                </label>
                <input
                  type="text"
                  value={hospitalForm.airportDistance}
                  onChange={e => setHospitalForm({ ...hospitalForm, airportDistance: e.target.value })}
                  placeholder="e.g., 30 min from Airport"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Tirada Sariiraha' : 'Total Beds'}
                </label>
                <input
                  type="number"
                  value={hospitalForm.bedCount}
                  onChange={e => setHospitalForm({ ...hospitalForm, bedCount: Number(e.target.value) })}
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <label className="flex items-center gap-2.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={hospitalForm.emergency24x7}
                  onChange={e => setHospitalForm({ ...hospitalForm, emergency24x7: e.target.checked })}
                  className="rounded border-slate-300 text-sky-600"
                />
                <span>{isSo ? 'Gargaar Degdeg 24/7' : '24/7 Emergency Unit'}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {isSo ? 'Luuqadaha La Helo (Languages)' : 'Languages Supported (comma-separated)'}
                </label>
                <input
                  type="text"
                  value={hospitalForm.languagesSupported}
                  onChange={e => setHospitalForm({ ...hospitalForm, languagesSupported: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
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
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Section 4: Clinical Departments Builder */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {tr('Hospital Clinical Departments', 'Qaybaha Caafimaadka ee Cisbitaalka', 'الأقسام السريرية في المستشفى', 'የሆስፒታሉ የህክምና ክፍሎች')}
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">{formDepartments.length} {isSo ? 'qaybood' : 'departments'}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 items-end">
                <div className="md:col-span-2">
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
                <button
                  type="button"
                  onClick={handleAddDepartmentToForm}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-600 text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  + {isSo ? 'Ku Dar Qayb' : 'Add Dept'}
                </button>
              </div>

              {formDepartments.length > 0 && (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                  {formDepartments.map(dep => (
                    <div key={dep.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white">{dep.name}</div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {[dep.headDoctor, dep.floorOrWing, dep.bedCapacity ? `${dep.bedCapacity} beds` : ''].filter(Boolean).join(' · ') || 'Clinical Unit'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormDepartments(prev => prev.filter(d => d.id !== dep.id))}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setEditingHospital(null);
                  setActiveTab('Hospital Network');
                }}
                className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
              >
                {isSo ? 'Jooji' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
              >
                {editingHospital
                  ? (isSo ? 'Keydi Isbeddelka Cisbitaalka' : 'Save Hospital Changes')
                  : (isSo ? 'Diiwaan-geli Cisbitaalka' : 'Register Partner Hospital')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* HOSPITAL PROFILE WINDOW / FULL DOSSIER MODAL */}
      {viewingHospital && (() => {
        const hospDoctors = getHospitalDoctors(viewingHospital);
        const hospPatients = getHospitalPatients(viewingHospital);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
            onClick={() => setViewingHospitalId(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Top Executive Hospital Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white p-5 sm:p-6 rounded-t-2xl border-b border-slate-800">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pr-10 sm:pr-0">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
                      <Building2 size={28} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300">
                        <span className="font-mono font-bold text-sky-300 tabular-nums">{viewingHospital.hospitalCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{viewingHospital.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-300 font-semibold">{viewingHospital.status}</span>
                        {viewingHospital.emergency24x7 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-300 font-semibold">24/7 Emergency</span>
                          </>
                        )}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white mt-1 leading-snug" style={{ textWrap: 'balance' }}>
                        {viewingHospital.name}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 mt-1.5">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} className="text-sky-400" />
                          <span>{viewingHospital.city}, {viewingHospital.country}</span>
                        </span>
                        {viewingHospital.establishedYear && (
                          <span>Est. {viewingHospital.establishedYear}</span>
                        )}
                        {viewingHospital.accreditations?.length > 0 && (
                          <span>{viewingHospital.accreditations.join(' · ')}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {perms.update && (
                      <button
                        type="button"
                        onClick={() => openEditHospitalForm(viewingHospital)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Edit3 size={14} />
                        <span>{isSo ? 'Wax ka beddel' : 'Edit'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setViewingHospitalId(null)}
                      className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
                      title={isSo ? 'Xir' : 'Close'}
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Profile Internal Section Switcher */}
                <div className="mt-5 flex flex-nowrap items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {[
                    { id: 'overview' as const, label: tr('Overview, Contact & Location', 'Xogta Guud, Xiriirka & Goobta', 'نظرة عامة والتواصل والموقع', 'አጠቃላይ እና አድራሻ') },
                    { id: 'departments' as const, label: `${tr('Departments', 'Qaybaha Cisbitaalka', 'الأقسام الطبية', 'ክፍሎች')} (${viewingHospital.departments?.length || 0})` },
                    { id: 'doctors' as const, label: `${tr('Doctors Operating Here', 'Dhakhaatiirta Ka Hawl Gala', 'الأطباء العاملون', 'ሐኪሞች')} (${hospDoctors.length})` },
                    { id: 'referrals' as const, label: `${tr('Referred Patients', 'Bukaannada La Gudbiyay', 'المرضى المحولون', 'ታካሚዎች')} (${hospPatients.length})` }
                  ].map(tab => {
                    const active = profileTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setProfileTab(tab.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'bg-sky-500 text-white'
                            : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Profile Window Body */}
              <div className="p-5 sm:p-6 space-y-6 flex-1">
                {profileTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Capacity Metrics Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-slate-500 dark:text-slate-400 font-semibold">{isSo ? 'Wadarta Sariiraha' : 'Total Beds'}</div>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono mt-1 tabular-nums">
                          {viewingHospital.bedCount}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-slate-500 dark:text-slate-400 font-semibold">{isSo ? 'Sariiraha ICU' : 'ICU Capacity'}</div>
                        <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 font-mono mt-1 tabular-nums">
                          {viewingHospital.icuBeds ?? 0}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-slate-500 dark:text-slate-400 font-semibold">{isSo ? 'Qolalka Qalliinka' : 'Operating Theaters'}</div>
                        <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 font-mono mt-1 tabular-nums">
                          {viewingHospital.operatingTheaters ?? 0}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-slate-500 dark:text-slate-400 font-semibold">{isSo ? 'Dhakhaatiirta' : 'Active Specialists'}</div>
                        <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 tabular-nums">
                          {hospDoctors.length}
                        </div>
                      </div>
                    </div>

                    {/* Overview */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        {tr('Institutional Profile & Clinical Scope', 'Faahfaahinta Cisbitaalka', 'نبذة عن المستشفى', 'የሆስፒታል መግለጫ')}
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {viewingHospital.overview || 'Accredited partner medical institution providing specialized diagnostic, surgical, and inpatient care.'}
                      </p>
                    </div>

                    {/* Contact Information & Physical Location Split */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {/* Contact Information */}
                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Phone size={15} className="text-sky-600 dark:text-sky-400" />
                          <span>{tr('Contact Information & Referral Desk', 'Xogta Xiriirka Cisbitaalka', 'بيانات التواصل ومكتب التحويل', 'የመገናኛ መረጃ')}</span>
                        </h3>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                          <div className="py-2.5 flex items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Telefoonka Guud' : 'Main Switchboard'}</span>
                            <div className="flex items-center gap-2">
                              <a href={`tel:${viewingHospital.phone}`} className="font-mono font-semibold text-sky-600 dark:text-sky-400 hover:underline tabular-nums">
                                {viewingHospital.phone}
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopy(viewingHospital.phone)}
                                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                                title="Copy phone"
                              >
                                {copiedValue === viewingHospital.phone ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                              </button>
                            </div>
                          </div>

                          {viewingHospital.emergencyPhone && (
                            <div className="py-2.5 flex items-center justify-between gap-2">
                              <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Khadka Degdegga (24/7)' : '24/7 Emergency Hotline'}</span>
                              <a href={`tel:${viewingHospital.emergencyPhone}`} className="font-mono font-semibold text-rose-600 dark:text-rose-400 hover:underline tabular-nums">
                                {viewingHospital.emergencyPhone}
                              </a>
                            </div>
                          )}

                          <div className="py-2.5 flex items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Email-ka Rasmiga' : 'Official Email'}</span>
                            <div className="flex items-center gap-2 min-w-0">
                              <a href={`mailto:${viewingHospital.email}`} className="font-semibold text-sky-600 dark:text-sky-400 hover:underline truncate">
                                {viewingHospital.email}
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopy(viewingHospital.email)}
                                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer shrink-0"
                                title="Copy email"
                              >
                                {copiedValue === viewingHospital.email ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                              </button>
                            </div>
                          </div>

                          {viewingHospital.website && (
                            <div className="py-2.5 flex items-center justify-between gap-2">
                              <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Website' : 'Website'}</span>
                              <a
                                href={viewingHospital.website.startsWith('http') ? viewingHospital.website : `https://${viewingHospital.website}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-sky-600 dark:text-sky-400 hover:underline truncate"
                              >
                                <Globe size={13} />
                                <span className="truncate">{viewingHospital.website}</span>
                              </a>
                            </div>
                          )}

                          {viewingHospital.coordinatorName && (
                            <div className="pt-3 space-y-1">
                              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {isSo ? 'Isku-duwaha Qaabilaadda Bukaanka' : 'International Desk Coordinator'}
                              </div>
                              <div className="font-bold text-slate-900 dark:text-white">{viewingHospital.coordinatorName}</div>
                              <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                                {viewingHospital.coordinatorPhone && <span className="font-mono tabular-nums">{viewingHospital.coordinatorPhone}</span>}
                                {viewingHospital.coordinatorEmail && <span>{viewingHospital.coordinatorEmail}</span>}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Location & Logistics */}
                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <MapPin size={15} className="text-sky-600 dark:text-sky-400" />
                          <span>{tr('Location & Logistics', 'Goobta & Ciwaanka Cisbitaalka', 'الموقع الجغرافي واللوجستيات', 'አድራሻ እና ቦታ')}</span>
                        </h3>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                          <div className="py-2.5 flex items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Magaalada & Dalka' : 'City & Country'}</span>
                            <span className="font-bold text-slate-900 dark:text-white">{viewingHospital.city}, {viewingHospital.country}</span>
                          </div>

                          <div className="py-2.5 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 dark:text-slate-400">{isSo ? 'Ciwaanka Buuxa' : 'Full Street Address'}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(viewingHospital.address)}
                                className="inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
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
                            <div className="py-2.5 flex items-center justify-between gap-2">
                              <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                                <Clock size={13} />
                                <span>{isSo ? 'Saacadda' : 'Timezone'}</span>
                              </span>
                              <span className="font-mono text-slate-800 dark:text-slate-200">{viewingHospital.timezone}</span>
                            </div>
                          )}

                          <div className="pt-3 space-y-2 text-xs">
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
                      {perms.update && (
                        <button
                          type="button"
                          onClick={() => setShowAddDeptForm(v => !v)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Plus size={14} />
                          <span>{isSo ? 'Ku Dar Qayb Cusub' : 'Add Department'}</span>
                        </button>
                      )}
                    </div>

                    {showAddDeptForm && (
                      <form onSubmit={handleAddDepartmentInsideProfile} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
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
                        <button
                          type="submit"
                          className="min-h-[38px] px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                        >
                          {isSo ? 'Keydi' : 'Save'}
                        </button>
                      </form>
                    )}

                    {(!viewingHospital.departments || viewingHospital.departments.length === 0) ? (
                      <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                        {isSo ? 'Weli qaybo gaar ah looma diiwaan-gelin cisbitaalkan.' : 'No clinical departments listed yet.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {viewingHospital.departments.map(dep => (
                          <div key={dep.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{dep.name}</h4>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {[dep.headDoctor, dep.floorOrWing].filter(Boolean).join(' · ') || 'Clinical Unit'}
                                </div>
                              </div>
                              {dep.bedCapacity !== undefined && (
                                <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums whitespace-nowrap">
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
                      {(perms.write || perms.update) && (
                        <button
                          type="button"
                          onClick={() => setShowAddDocForm(v => !v)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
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
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isSo ? 'Khidmadda La-talinta ($)' : 'Consult Fee ($)'}</label>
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
                        {hospDoctors.map(doc => (
                          <div key={doc.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{doc.fullName}</div>
                                <div className="text-xs font-semibold text-sky-600 dark:text-sky-400">{doc.specialty}</div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{doc.department}</div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block">
                                  {doc.status || 'Active'}
                                </span>
                                {doc.consultationFee !== undefined && (
                                  <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                    ${doc.consultationFee}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                              {doc.licenseNumber && (
                                <div>
                                  <span className="text-slate-400">{isSo ? 'Shatiga: ' : 'License: '}</span>
                                  <span className="font-mono">{doc.licenseNumber}</span>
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
                            </div>
                          </div>
                        ))}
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
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                            <tr>
                              <th className="px-4 py-3">{isSo ? 'Koodhka' : 'Patient ID'}</th>
                              <th className="px-4 py-3">{isSo ? 'Magaca Bukaanka' : 'Patient Name'}</th>
                              <th className="px-4 py-3">{isSo ? 'Xaaladda Caafimaad' : 'Condition / Specialty'}</th>
                              <th className="px-4 py-3">{isSo ? 'Heerka Kiiska' : 'Case Status'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {hospPatients.map(pat => (
                              <tr key={pat.id}>
                                <td className="px-4 py-3 font-mono text-xs font-bold text-sky-600 dark:text-sky-400 tabular-nums whitespace-nowrap">
                                  {pat.patientCode}
                                </td>
                                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                  {pat.fullName || `${pat.firstName || ''} ${pat.lastName || ''}`.trim()}
                                </td>
                                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                  <div>{pat.primaryCondition || pat.chiefComplaint}</div>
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

              {/* Profile Modal Footer */}
              <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-b-2xl border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {viewingHospital.hospitalCode} · {viewingHospital.city}, {viewingHospital.country}
                </span>
                <button
                  type="button"
                  onClick={() => setViewingHospitalId(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                >
                  {isSo ? 'Xir Daaqadda' : 'Close Profile'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
