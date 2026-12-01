import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  Calendar,
  Clock,
  Stethoscope,
  Video,
  Plus,
  Search,
  Printer,
  ShieldCheck,
  Trash2,
  X,
  Eye,
  FileText,
  Users,
  Languages,
  MapPin,
  Phone,
  Edit3,
  Upload,
  Image as ImageIcon,
  ClipboardList,
  Pill,
  RotateCcw
} from 'lucide-react';
import { useData } from '../services/dataService';
import { Appointment, Patient, MedicalDoctor, MedicalTranslator } from '../types';
import { getInitialsAvatar } from '../constants';
import { DeletionAuditModal, DeletionAuditTarget } from '../components/DeletionAuditModal';

const getPatName = (p: Patient) =>
  p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Patient';

const getDocName = (d: MedicalDoctor) =>
  d.fullName || `${d.title ? d.title + ' ' : ''}${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Doctor';

const getTransName = (t: MedicalTranslator) =>
  t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter';

export const Appointments: React.FC = () => {
  const {
    appointments,
    patients,
    doctors,
    hospitals,
    translators,
    addAppointment,
    updateAppointment,
    deletionRequests,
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
  const isRTL = isAr;

  const tr = (en: string, so: string, ar: string, am: string) => {
    if (isSo) return so;
    if (isAr) return ar;
    if (isAm) return am;
    return en;
  };

  const hasScheduleAccess = canAccessTab('appointments', 'Schedule & Queue');
  const perms = getTabPermissions('appointments', 'Schedule & Queue');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('All');
  const [viewingAppointment, setViewingAppointment] = useState<Appointment | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [deleteAuditTarget, setDeleteAuditTarget] = useState<DeletionAuditTarget | null>(null);

  const pendingAppointmentDeleteIds = useMemo(() => {
    const ids = new Set<string>();
    (deletionRequests || []).forEach(req => {
      if (req.status === 'Pending' && req.entityType === 'Appointment') {
        ids.add(req.entityId);
      }
    });
    return ids;
  }, [deletionRequests]);

  const openAppointmentDeletionAudit = (apt: Appointment) => {
    setDeleteAuditTarget({
      entityType: 'Appointment',
      entityId: apt.id,
      entityName: `${apt.patientName} — ${apt.specialty}`,
      subtitle: `${apt.appointmentCode} · ${apt.date} ${apt.time}${apt.hospitalName ? ` · ${apt.hospitalName}` : ''}`
    });
  };

  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const findHospitalForDoctorOrName = (hospitalId?: string, hospitalName?: string, doctorId?: string) => {
    if (hospitalId) {
      const byId = hospitals.find(h => h.id === hospitalId);
      if (byId) return byId;
    }
    if (hospitalName && hospitalName !== 'No Hospital') {
      const target = hospitalName.trim().toLowerCase();
      const byName = hospitals.find(
        h => h.name.toLowerCase() === target || (h.shortName && h.shortName.toLowerCase() === target)
      );
      if (byName) return byName;
    }
    if (doctorId) {
      const doc = doctors.find(d => d.id === doctorId);
      if (doc?.hospitalAffiliation) {
        const aff = doc.hospitalAffiliation.toLowerCase();
        const byAff = hospitals.find(
          h =>
            h.name.toLowerCase().includes(aff) ||
            aff.includes(h.name.toLowerCase()) ||
            (h.shortName ? aff.includes(h.shortName.toLowerCase()) : false)
        );
        if (byAff) return byAff;
      }
    }
    return undefined;
  };

  const resolveDoctorForHospital = (hospitalId?: string, preferredSpec?: string, fallbackDocId?: string) => {
    const hosp = hospitals.find(h => h.id === hospitalId);
    if (hosp) {
      const hName = hosp.name.toLowerCase();
      const hShort = hosp.shortName?.toLowerCase();
      const affiliatedPool = doctors.filter(d => {
        const aff = (d.hospitalAffiliation || '').toLowerCase();
        return aff && (aff.includes(hName) || hName.includes(aff) || (hShort ? aff.includes(hShort) : false));
      });
      if (affiliatedPool.length > 0) {
        if (preferredSpec) {
          const specLower = preferredSpec.toLowerCase();
          const specMatch = affiliatedPool.find(d => d.specialty.toLowerCase().includes(specLower) || specLower.includes(d.specialty.toLowerCase()));
          if (specMatch) return specMatch;
        }
        return affiliatedPool[0];
      }
    }
    if (fallbackDocId) {
      const existing = doctors.find(d => d.id === fallbackDocId);
      if (existing) return existing;
    }
    if (preferredSpec) {
      const specLower = preferredSpec.toLowerCase();
      const bySpec = doctors.find(d => d.specialty.toLowerCase().includes(specLower));
      if (bySpec) return bySpec;
    }
    return doctors[0];
  };

  const buildDefaultForm = (apt?: Appointment | null) => {
    const hasHospitalRef = Boolean(apt && (apt.hospitalId || (apt.hospitalName && apt.hospitalName !== 'No Hospital')));
    const matchedHosp = apt && hasHospitalRef
      ? findHospitalForDoctorOrName(apt.hospitalId, apt.hospitalName, undefined)
      : undefined;
    const customHospitalName =
      apt && !matchedHosp && apt.hospitalName && apt.hospitalName !== 'No Hospital'
        ? apt.hospitalName
        : '';
    const defaultRoom = matchedHosp
      ? `${matchedHosp.name} — ${matchedHosp.city}, ${matchedHosp.country}`
      : (customHospitalName || 'Medi-Bridge Hospital Wing A / Diagnostic Suite #2');

    return {
      patientId: apt?.patientId || patients[0]?.id || '',
      hospitalId: matchedHosp?.id || '',
      customHospitalName,
      doctorId: apt?.doctorId || doctors[0]?.id || '',
      translatorId: apt?.translatorId || '',
      avatarUrl: apt?.avatarUrl || '',
      date: apt?.date || new Date().toISOString().split('T')[0],
      time: apt?.time || '10:30 AM',
      durationMinutes: apt?.durationMinutes || 45,
      status: (apt?.status || 'Scheduled') as Appointment['status'],
      type: (apt?.type || 'Diagnostic Workup & Clinical Evaluation') as Appointment['type'],
      clinicalScope: (apt?.clinicalScope || 'Diagnostic Workup') as NonNullable<Appointment['clinicalScope']>,
      treatmentPlanSummary: apt?.treatmentPlanSummary || '',
      followUpTimeline: apt?.followUpTimeline || 'Weekly follow-up and monitoring',
      roomOrLink: apt?.roomOrLink || defaultRoom,
      notes: apt?.notes || ''
    };
  };

  const [aptForm, setAptForm] = useState(() => buildDefaultForm(null));

  useEffect(() => {
    if (!showFormModal && !viewingAppointment) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showFormModal) {
          setShowFormModal(false);
          setEditingAppointment(null);
          setAvatarUploadError(null);
        } else if (viewingAppointment) {
          setViewingAppointment(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFormModal, viewingAppointment]);

  const processAvatarFile = (file: File) => {
    setAvatarUploadError(null);
    if (!file.type.startsWith('image/')) {
      setAvatarUploadError(
        tr(
          'Please select a valid image file (PNG, JPG, SVG, or WEBP).',
          'Fadlan dooro fayl sawir ah (PNG, JPG, SVG, WEBP).',
          'يرجى اختيار ملف صورة صالح (PNG, JPG, SVG, WEBP).',
          'እባክዎ ትክክለኛ የምስል ፋይል ይምረጡ (PNG, JPG, SVG, WEBP)።'
        )
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarUploadError(
        tr(
          'Image exceeds 5MB limit. Please choose a smaller photo.',
          'Cabirka sawirku wuxuu ka weyn yahay 5MB. Fadlan dooro mid yar.',
          'حجم الصورة يتجاوز 5 ميجابايت. يرجى اختيار صورة أصغر.',
          'ምስሉ ከ5MB ይበልጣል። እባክዎ አነስ ያለ ምስል ይምረጡ።'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type === 'image/svg+xml' && result.length < 180000) {
        setAptForm(prev => ({ ...prev, avatarUrl: result }));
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
          setAptForm(prev => ({ ...prev, avatarUrl: result }));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        setAptForm(prev => ({ ...prev, avatarUrl: canvas.toDataURL('image/jpeg', 0.88) }));
      };
      img.onerror = () => {
        setAptForm(prev => ({ ...prev, avatarUrl: result }));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processAvatarFile(file);
    e.target.value = '';
  };

  const openNewAppointmentModal = () => {
    setAvatarUploadError(null);
    setEditingAppointment(null);
    setAptForm(buildDefaultForm(null));
    setShowFormModal(true);
  };

  const openEditAppointmentModal = (apt: Appointment) => {
    setAvatarUploadError(null);
    setEditingAppointment(apt);
    setAptForm(buildDefaultForm(apt));
    setShowFormModal(true);
  };

  const closeFormModal = () => {
    setShowFormModal(false);
    setEditingAppointment(null);
    setAvatarUploadError(null);
  };

  const handleSaveAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = patients.find(p => p.id === aptForm.patientId) || patients[0];
    if (!pat) return;

    const selectedHospital = aptForm.hospitalId ? hospitals.find(h => h.id === aptForm.hospitalId) : undefined;
    const customHospitalText = aptForm.customHospitalName.trim();
    const resolvedHospitalName = selectedHospital
      ? selectedHospital.name
      : (customHospitalText || 'No Hospital');

    const preferredSpec = pat?.requiredSpecialty || pat?.specialtyRequired;
    const doc = selectedHospital
      ? resolveDoctorForHospital(
          selectedHospital.id,
          preferredSpec,
          editingAppointment?.hospitalId === selectedHospital.id ? aptForm.doctorId : undefined
        )
      : (editingAppointment?.doctorId
          ? doctors.find(d => d.id === editingAppointment.doctorId)
          : undefined);
    const rosterDoc = selectedHospital?.affiliatedDoctors?.[0];
    const trMatch = translators.find(t => t.id === aptForm.translatorId);

    const resolvedDoctorId = doc?.id || rosterDoc?.id || selectedHospital?.id || 'NO-HOSPITAL';
    const resolvedDoctorName =
      rosterDoc?.fullName ||
      (doc
        ? getDocName(doc)
        : (selectedHospital
            ? `${selectedHospital.name} Medical Board`
            : (customHospitalText || 'Medi-Bridge Clinical Care')));
    const resolvedSpecialty =
      preferredSpec ||
      rosterDoc?.specialty ||
      selectedHospital?.departments?.[0]?.name ||
      doc?.specialty ||
      'Specialist Referral';
    const resolvedFee = rosterDoc?.consultationFee ?? doc?.consultationFee ?? 150;

    const trimmedAvatar = aptForm.avatarUrl.trim();
    const trimmedNotes = aptForm.notes.trim();
    const fallbackRoom = selectedHospital
      ? `${selectedHospital.name} — ${selectedHospital.city}`
      : (customHospitalText || 'Medi-Bridge Tele-Consult');

    if (editingAppointment) {
      const updated: Appointment = {
        ...editingAppointment,
        patientId: pat.id,
        patientName: getPatName(pat),
        hospitalId: selectedHospital ? selectedHospital.id : '',
        hospitalName: resolvedHospitalName,
        doctorId: resolvedDoctorId,
        doctorName: resolvedDoctorName,
        specialty: resolvedSpecialty,
        translatorId: trMatch ? trMatch.id : undefined,
        translatorName: trMatch ? getTransName(trMatch) : undefined,
        languagePair: trMatch?.languagePairs?.[0] || editingAppointment.languagePair,
        date: aptForm.date,
        time: aptForm.time,
        durationMinutes: Number(aptForm.durationMinutes) || 45,
        type: aptForm.type,
        clinicalScope: aptForm.clinicalScope,
        treatmentPlanSummary: aptForm.treatmentPlanSummary.trim(),
        followUpTimeline: aptForm.followUpTimeline.trim(),
        status: aptForm.status,
        roomOrLink: aptForm.roomOrLink.trim() || fallbackRoom,
        doctorDigitalStamp: doc?.digitalStampCode || editingAppointment.doctorDigitalStamp || 'STAMP-MB-VERIFIED',
        consultationFee: editingAppointment.consultationFee ?? resolvedFee,
        medicalCareFee: editingAppointment.medicalCareFee ?? resolvedFee,
        avatarUrl: trimmedAvatar || undefined,
        notes: trimmedNotes || undefined
      };
      updateAppointment(updated);
      if (viewingAppointment?.id === updated.id) {
        setViewingAppointment(updated);
      }
      closeFormModal();
      addNotification({
        title: tr('Appointment Updated', 'Ballanta Waa La Cusbooneysiiyay', 'تم تحديث الموعد', 'ቀጠሮው ተዘምኗል'),
        message: `${updated.appointmentCode} — ${updated.patientName} (${resolvedHospitalName})`,
        type: 'success'
      });
      return;
    }

    const nextNum = appointments.length + 505;
    const created: Appointment = {
      id: `APT-${nextNum}-${Date.now().toString().slice(-4)}`,
      appointmentCode: `APT-2025-0${nextNum}`,
      patientId: pat.id,
      patientName: getPatName(pat),
      hospitalId: selectedHospital ? selectedHospital.id : '',
      hospitalName: resolvedHospitalName,
      doctorId: resolvedDoctorId,
      doctorName: resolvedDoctorName,
      specialty: resolvedSpecialty,
      ...(trMatch ? { translatorId: trMatch.id, translatorName: getTransName(trMatch) } : {}),
      ...(trMatch?.languagePairs?.length ? { languagePair: trMatch.languagePairs[0] } : {}),
      date: aptForm.date,
      time: aptForm.time,
      durationMinutes: Number(aptForm.durationMinutes) || 45,
      type: aptForm.type,
      clinicalScope: aptForm.clinicalScope,
      treatmentPlanSummary: aptForm.treatmentPlanSummary.trim(),
      followUpTimeline: aptForm.followUpTimeline.trim(),
      status: aptForm.status,
      roomOrLink: aptForm.roomOrLink.trim() || fallbackRoom,
      doctorDigitalStamp: doc?.digitalStampCode || 'STAMP-MB-VERIFIED',
      prescriptions: [],
      consultationFee: resolvedFee,
      medicalCareFee: resolvedFee,
      ...(trimmedAvatar ? { avatarUrl: trimmedAvatar } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {})
    };
    addAppointment(created);
    closeFormModal();
    addNotification({
      title: tr('Appointment Scheduled', 'Ballan Cusub Waa La Diiwaan-geliyay', 'تمت جدولة الموعد', 'አዲስ ቀጠሮ ተመዝግቧል'),
      message: `${created.patientName} · ${resolvedHospitalName}`,
      type: 'success'
    });
  };

  const handleQuickStatusChange = (apt: Appointment, nextStatus: Appointment['status']) => {
    const updated: Appointment = { ...apt, status: nextStatus };
    updateAppointment(updated);
    if (viewingAppointment?.id === apt.id) {
      setViewingAppointment(updated);
    }
    addNotification({
      title: tr('Appointment Status Updated', 'Xaaladda Ballanta Waa La Beddelay', 'تم تحديث حالة الموعد', 'የቀጠሮ ሁኔታ ተቀይሯል'),
      message: `${apt.appointmentCode} → ${nextStatus}`,
      type: 'info'
    });
  };

  const specialtyOptions = useMemo(() => {
    const set = new Set<string>();
    appointments.forEach(a => {
      if (a.specialty) set.add(a.specialty);
    });
    return Array.from(set).sort();
  }, [appointments]);

  const statusMetrics = useMemo(() => {
    const total = appointments.length;
    const upcoming = appointments.filter(a => a.status === 'Scheduled' || a.status === 'Checked-In').length;
    const active = appointments.filter(a => a.status === 'In Consultation').length;
    const completed = appointments.filter(a => a.status === 'Completed').length;
    const cancelled = appointments.filter(a => a.status === 'Cancelled').length;
    return { total, upcoming, active, completed, cancelled };
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments.filter(a => {
      const matchSearch =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q) ||
        (a.hospitalName || '').toLowerCase().includes(q) ||
        a.appointmentCode.toLowerCase().includes(q) ||
        a.specialty.toLowerCase().includes(q) ||
        (a.translatorName || '').toLowerCase().includes(q) ||
        (a.roomOrLink || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      const matchSpecialty = specialtyFilter === 'All' || a.specialty === specialtyFilter;
      return matchSearch && matchStatus && matchSpecialty;
    });
  }, [appointments, searchQuery, statusFilter, specialtyFilter]);

  const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter !== 'All' || specialtyFilter !== 'All');

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setSpecialtyFilter('All');
  };

  const getStatusClass = (status: Appointment['status']) => {
    if (status === 'Completed') return 'text-emerald-700 dark:text-emerald-400';
    if (status === 'In Consultation') return 'text-amber-700 dark:text-amber-400';
    if (status === 'Checked-In') return 'text-cyan-700 dark:text-cyan-400';
    if (status === 'Cancelled') return 'text-rose-700 dark:text-rose-400';
    return 'text-indigo-700 dark:text-indigo-400';
  };

  if (!hasScheduleAccess) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
        <ShieldCheck size={28} className="mx-auto text-slate-400" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {tr('Access Restricted', 'Ogolaansho Looma Hayo', 'الوصول مقيد', 'መዳረሻ ተገድቧል')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {tr(
            'Your role does not currently have permission to view Appointment Scheduling.',
            'Doorkaagu ma laha ogolaanshaha qaybta Jadwalka Ballamaha.',
            'ليس لدى دورك صلاحية عرض جدول المواعيد حالياً.',
            'የእርስዎ ሚና የቀጠሮ ሰሌዳን ለማየት ፈቃድ የለውም።'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Page Header */}
      <div className="flex flex-col gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
            <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5 sm:mt-0">
              <Calendar size={22} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1">
                <span>{tr('Clinical Scheduling', 'Jadwalka Ballamaha', 'جدولة المواعيد الطبية', 'የህክምና ቀጠሮ')}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  {tr('Care Coordination & Queue', 'Isku-xirka Daryeelka & Safka', 'تنسيق الرعاية وقائمة الانتظار', 'የእንክብካቤ ማስተባበሪያ')}
                </span>
              </p>
              <h1 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug">
                {tr(
                  'Appointments & Care Schedule',
                  'Ballamaha & Jadwalka Daryeelka',
                  'المواعيد وجدول الرعاية الطبية',
                  'ቀጠሮዎች እና የህክምና መርሃ ግብር'
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-1 max-w-3xl">
                {tr(
                  'Coordinate specialist encounters, interpreter pairings, hospital suites, tele-consultation links, and active patient queue status.',
                  'Isku-xirka ballamaha bukaanka iyo dhakhaatiirta takhasuska leh, turjubaannada caafimaadka, qolalka isbitaalka, iyo xaaladda safka.',
                  'تنسيق مواعيد الأطباء الاستشاريين، تعيين المترجمين الطبيين، غرف المستشفيات وروابط الاستشارات المرئية وحالة قائمة الانتظار.',
                  'የስፔሻሊስት ሐኪሞች ቀጠሮ፣ የህክምና ተርጓሚዎች ምደባ፣ የሆስፒታል ክፍሎች እና የታካሚዎችን ተራ በቅደም ተከተል ያስተዳድሩ።'
                )}
              </p>
            </div>
          </div>
          <HeaderBannerImage badgeText={tr('Care Schedule', 'Jadwalka Ballamaha', 'جدول المواعيد', 'የቀጠሮ ሰሌዳ')} />
        </div>
      </div>

      {/* Single-Elevation 4-Metric KPI Summary Strip */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              {tr('Total Encounters', 'Wadarta Ballamaha', 'إجمالي المواعيد', 'ጠቅላላ ቀጠሮዎች')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {statusMetrics.total}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {tr('All bookings', 'Dhammaan ballamaha', 'كل الحجوزات', 'ሁሉም ቀጠሮዎች')}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              {tr('Scheduled & Checked-In', 'Sugaya & Soo Galay', 'مجدول وحاضر', 'የተያዙ እና የደረሱ')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                {statusMetrics.upcoming}
              </span>
              <span className="text-[11px] font-medium text-emerald-600/80 dark:text-emerald-400/80 truncate">
                {tr('Ready for queue', 'Diyaar u ah safka', 'جاهز للدور', 'ለተራ ዝግጁ')}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              {tr('In Consultation', 'La-talin Ku Jira', 'في الاستشارة', 'በምክክር ላይ')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums">
                {statusMetrics.active}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {tr('Active sessions', 'La-tashiyo socda', 'جلسات نشطة', 'ንቁ ምክክሮች')}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
              {tr('Completed', 'Dhammaystiran', 'مكتملة', 'የተጠናቀቁ')}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-purple-600 dark:text-purple-400 tabular-nums">
                {statusMetrics.completed}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {tr('Verified visits', 'La dhammaystiray', 'زيارات مكتملة', 'የተረጋገጡ')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Unified Search, Filter & Action Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-200 dark:divide-slate-800">
        {/* Top Row: Search, Specialty Filter & Book Appointment CTA */}
        <div className="p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search size={16} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={tr(
                  'Search appointment ID, patient, specialist, interpreter, or room...',
                  'Raadi koodhka ballanta, bukaanka, dhakhtarka, turjubaanka, ama goobta...',
                  'ابحث برقم الموعد، المريض، الطبيب، المترجم أو الغرفة...',
                  'በቀጠሮ መለያ፣ ታካሚ፣ ሐኪም፣ ተርጓሚ ወይም ክፍል ይፈልጉ...'
                )}
                className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-9' : 'pl-10 pr-9'} py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={tr('Clear search', 'Nadiifi raadinta', 'مسح البحث', 'ፍለጋ አጽዳ')}
                  className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer`}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={specialtyFilter}
              onChange={e => setSpecialtyFilter(e.target.value)}
              aria-label={tr('Filter by specialty', 'Ku shaandhee takhasuska', 'تصفية حسب التخصص', 'በስፔሻሊቲ አጣራ')}
              className="min-h-[42px] sm:w-56 px-3.5 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="All">{tr('All Specialties', 'Dhammaan Takhasusyada', 'جميع التخصصات', 'ሁሉም ስፔሻሊቲዎች')}</option>
              {specialtyOptions.map(spec => (
                <option key={spec} value={spec}>{spec}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
            {perms.write && (
              <button
                type="button"
                onClick={openNewAppointmentModal}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap transition-colors"
              >
                <Plus size={15} />
                <span>{tr('Book Appointment', 'Qabo Ballan Cusub', 'حجز موعد جديد', 'አዲስ ቀጠሮ ያዝ')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Status Filter Chips & Filtered Count */}
        <div className="px-4 py-3 bg-slate-50/60 dark:bg-slate-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {[
              { key: 'All', label: tr('All', 'Dhammaan', 'الكل', 'ሁሉም') },
              { key: 'Scheduled', label: tr('Scheduled', 'Ballansan', 'مجدول', 'የተያዘ') },
              { key: 'Checked-In', label: tr('Checked-In', 'Soo Galay', 'وصل', 'የደረሰ') },
              { key: 'In Consultation', label: tr('In Consultation', 'La-talin', 'في الاستشارة', 'በምክክር ላይ') },
              { key: 'Completed', label: tr('Completed', 'Dhammaaday', 'مكتمل', 'የተጠናቀቀ') },
              { key: 'Cancelled', label: tr('Cancelled', 'La Joojiyay', 'ملغي', 'የተሰረዘ') }
            ].map(st => {
              const active = statusFilter === st.key;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setStatusFilter(st.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            <span>
              {tr(
                `Showing ${filteredAppointments.length} of ${appointments.length} appointments`,
                `Waxaa muuqda ${filteredAppointments.length} / ${appointments.length} ballan`,
                `عرض ${filteredAppointments.length} من أصل ${appointments.length} موعد`,
                `${filteredAppointments.length} / ${appointments.length} ቀጠሮዎች`
              )}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>{tr('Reset', 'Dib u deji', 'إعادة ضبط', 'አጽዳ')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Appointment Queue Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Appointment Schedule Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4 whitespace-nowrap text-start">{tr('Appointment ID', 'Koodhka', 'رقم الموعد', 'መለያ')}</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-start">{tr('Patient', 'Bukaanka', 'المريض', 'ታካሚ')}</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-start">{tr('Specialist & Interpreter', 'Dhakhtarka & Turjubaanka', 'الطبيب والمترجم', 'ሐኪም እና ተርጓሚ')}</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-start">{tr('Date & Time', 'Taariikhda & Waqtiga', 'التاريخ والوقت', 'ቀን እና ሰዓት')}</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-start">{tr('Encounter & Location', 'Nooca & Goobta', 'النوع والمكان', 'አገልግሎት እና ቦታ')}</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-start">{tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-end">{tr('Actions', 'Ficil', 'إجراءات', 'እርምጃዎች')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filteredAppointments.map(apt => {
                const matchedPat = patients.find(p => p.id === apt.patientId || getPatName(p) === apt.patientName);
                const isPendingDelete = pendingAppointmentDeleteIds.has(apt.id);
                return (
                  <tr
                    key={apt.id}
                    onClick={() => setViewingAppointment(apt)}
                    className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono text-xs font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                        {apt.appointmentCode}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={apt.avatarUrl || matchedPat?.avatarUrl || getInitialsAvatar(apt.patientName)}
                          alt={apt.patientName}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate max-w-[190px]">
                            {apt.patientName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {matchedPat?.patientCode || apt.patientId}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                        {apt.hospitalName || apt.doctorName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {apt.hospitalName ? `${apt.doctorName} · ${apt.specialty}` : apt.specialty}
                        {apt.translatorName ? ` · ${apt.translatorName}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap font-mono tabular-nums">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {apt.date}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {apt.time}{apt.durationMinutes ? ` · ${apt.durationMinutes}m` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[220px]" title={apt.type}>
                        {apt.type}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[220px]" title={apt.roomOrLink}>
                        {apt.roomOrLink}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`text-xs font-bold ${getStatusClass(apt.status)}`}>
                          {apt.status}
                        </span>
                        {isPendingDelete && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                            {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-end whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingAppointment(apt)}
                          title={tr('View Full Appointment Dossier', 'Eeg Xogta Ballanta oo Dhammaystiran', 'عرض تفاصيل الموعد', 'የቀጠሮ ዝርዝር ይመልከቱ')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600/10 text-indigo-600 hover:bg-indigo-600 hover:text-white dark:bg-indigo-500/15 dark:text-indigo-400 dark:hover:bg-indigo-600 dark:hover:text-white transition-colors cursor-pointer"
                        >
                          <Eye size={14} />
                          <span>{tr('View', 'Eeg', 'عرض', 'እይ')}</span>
                        </button>
                        {perms.write && (
                          <button
                            type="button"
                            onClick={() => openEditAppointmentModal(apt)}
                            title={tr('Edit Appointment', 'Wax ka beddel Ballanta', 'تعديل الموعد', 'ቀጠሮ አርትዕ')}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:text-slate-400 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Edit3 size={15} />
                          </button>
                        )}
                        {perms.write && (
                          <button
                            type="button"
                            onClick={() => openAppointmentDeletionAudit(apt)}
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
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredAppointments.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-14 px-4 text-center">
                    <div className="max-w-sm mx-auto space-y-3">
                      <Calendar size={28} className="mx-auto text-slate-400" />
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {tr(
                          'No appointments match your current filter.',
                          'Ma jirto ballan u dhiganta raadintaada.',
                          'لا توجد مواعيد مطابقة للبحث الحالي.',
                          'ከፍለጋዎ ጋር የሚዛመድ ቀጠሮ አልተገኘም።'
                        )}
                      </p>
                      <div className="flex items-center justify-center gap-2 pt-1">
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {tr('Reset Filters', 'Nadiifi Miiraha', 'إعادة ضبط الفلترة', 'ማጣሪያ አጽዳ')}
                          </button>
                        )}
                        {perms.write && (
                          <button
                            type="button"
                            onClick={openNewAppointmentModal}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                          >
                            {tr('Book Appointment', 'Qabo Ballan Cusub', 'حجز موعد جديد', 'አዲስ ቀጠሮ ያዝ')}
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: APPOINTMENT DOSSIER VIEW */}
      {viewingAppointment && typeof document !== 'undefined' && createPortal((() => {
        const matchedPat = patients.find(
          p => p.id === viewingAppointment.patientId || getPatName(p) === viewingAppointment.patientName
        );
        const matchedDoc = doctors.find(
          d => d.id === viewingAppointment.doctorId || getDocName(d) === viewingAppointment.doctorName
        );
        const matchedTrans = translators.find(
          t => t.id === viewingAppointment.translatorId || (viewingAppointment.translatorName && getTransName(t) === viewingAppointment.translatorName)
        );
        const rxList = viewingAppointment.prescriptions || [];
        const consultFee = viewingAppointment.consultationFee ?? matchedDoc?.consultationFee ?? 150;
        const headerPhoto = viewingAppointment.avatarUrl || matchedPat?.avatarUrl || getInitialsAvatar(viewingAppointment.patientName);

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={() => setViewingAppointment(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="appointment-view-title"
              className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[94dvh] sm:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              {/* Executive Appointment Header */}
              <div className="shrink-0 bg-slate-950 text-white p-5 sm:p-6 border-b border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border border-white/15 bg-slate-800 shrink-0">
                      <img
                        src={headerPhoto}
                        alt={viewingAppointment.patientName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-mono font-bold text-indigo-300 tabular-nums">
                          {viewingAppointment.appointmentCode}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-semibold text-white">{viewingAppointment.status}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-300">{viewingAppointment.type}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums">{currSym}{consultFee}</span>
                      </div>
                      <h3 id="appointment-view-title" className="text-xl sm:text-2xl font-black text-white mt-1 truncate">
                        {viewingAppointment.patientName} — <span className="text-indigo-300">{viewingAppointment.specialty}</span>
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-mono tabular-nums font-semibold">{viewingAppointment.date}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono tabular-nums">{viewingAppointment.time} ({viewingAppointment.durationMinutes || 45} min)</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-white">{viewingAppointment.roomOrLink}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingAppointment(null)}
                    aria-label={tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                    className="self-end sm:self-center w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Scrollable Dossier Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-6 bg-slate-50/60 dark:bg-slate-950/40">
                {/* 1. Participants */}
                <section className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Users size={14} className="text-indigo-600 dark:text-indigo-400" />
                    <span>{tr('1. Patient, Attending Specialist & Medical Interpreter', '1. Xogta Bukaanka, Dhakhtarka & Turjubaanka', '1. المريض، الطبيب الاستشاري والمترجم الطبي', '1. ታካሚ፣ ስፔሻሊስት ሐኪም እና ተርጓሚ')}</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                      <p className="text-[11px] font-bold uppercase text-slate-400">
                        {tr('Patient Profile', 'Xogta Bukaanka', 'ملف المريض', 'የታካሚ መረጃ')}
                      </p>
                      <div className="flex items-center gap-2.5">
                        <img
                          src={viewingAppointment.avatarUrl || matchedPat?.avatarUrl || getInitialsAvatar(viewingAppointment.patientName)}
                          alt={viewingAppointment.patientName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{viewingAppointment.patientName}</div>
                          <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {matchedPat?.patientCode || viewingAppointment.patientId}
                          </div>
                        </div>
                      </div>
                      {matchedPat && (
                        <div className="pt-2 space-y-1 text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800">
                          <div>
                            {matchedPat.age} {tr('yrs', 'sano', 'سنة', 'ዓመት')} · {matchedPat.gender}
                            {matchedPat.bloodGroup ? ` · ${matchedPat.bloodGroup}` : ''}
                          </div>
                          {matchedPat.phone && (
                            <div dir="ltr" className="flex items-center gap-1.5 text-slate-500 font-mono">
                              <Phone size={11} />
                              <span>{matchedPat.phone}</span>
                            </div>
                          )}
                          {(matchedPat.chiefComplaint || matchedPat.primaryCondition) && (
                            <div className="text-[11px] text-slate-500 line-clamp-2">
                              {matchedPat.chiefComplaint || matchedPat.primaryCondition}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                        <Stethoscope size={13} />
                        <span>{tr('Hospital & Attending Specialist', 'Cisbitaalka & Dhakhtarka', 'المستشفى والطبيب الاستشاري', 'ሆስፒታል እና ስፔሻሊስት ሐኪም')}</span>
                      </p>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {viewingAppointment.hospitalName || matchedDoc?.hospitalAffiliation || viewingAppointment.doctorName}
                      </div>
                      <div className="text-indigo-600 dark:text-indigo-400 font-semibold">
                        {viewingAppointment.doctorName} · {viewingAppointment.specialty}
                      </div>
                      {matchedDoc && (
                        <div className="text-slate-500 dark:text-slate-400">
                          {matchedDoc.hospitalAffiliation} ({matchedDoc.country})
                        </div>
                      )}
                      <div className="pt-2 flex items-center justify-between text-[11px] font-mono text-emerald-600 dark:text-emerald-400 border-t border-slate-100 dark:border-slate-800">
                        <span>{viewingAppointment.doctorDigitalStamp || matchedDoc?.digitalStampCode || 'STAMP-MB-VERIFIED'}</span>
                        <ShieldCheck size={14} />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Languages size={13} className="text-indigo-600 dark:text-indigo-400" />
                        <span>{tr('Interpreter & Session Room', 'Turjubaanka & Goobta', 'المترجم والغرفة', 'ተርጓሚ እና ክፍል')}</span>
                      </p>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {viewingAppointment.translatorName || tr('Direct Consult (No Interpreter)', 'Toos / Turjubaan La\'aan', 'استشارة مباشرة', 'ያለ ተርጓሚ')}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 font-medium">
                        {viewingAppointment.languagePair || matchedTrans?.languagePairs?.join(', ') || tr('Bilingual Session', 'La-talin Laba-luqadle ah', 'جلسة ثنائية اللغة', 'የሁለት ቋንቋ ምክክር')}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-0.5">
                        <div className="font-semibold flex items-center gap-1.5">
                          <Video size={12} className="text-indigo-500 shrink-0" />
                          <span className="truncate">{viewingAppointment.type}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{viewingAppointment.roomOrLink}</div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2. Care Coordination Plan & Notes */}
                <section className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <ClipboardList size={14} className="text-indigo-600 dark:text-indigo-400" />
                    <span>{tr('2. Care Plan, Timeline & Coordination Notes', '2. Qorshaha Daryeelka, Dabagalka & Xusuus-qorka', '2. خطة الرعاية والجدول الزمني', '2. የእንክብካቤ እቅድ እና ማስታወሻ')}</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">{tr('Treatment & Procedure Scope', 'Qorshaha Daaweynta', 'نطاق العلاج', 'የህክምና እቅድ')}</p>
                      <p className="font-semibold text-slate-900 dark:text-white mt-0.5 leading-relaxed">
                        {viewingAppointment.treatmentPlanSummary || tr('Standard specialist evaluation and consultation.', 'Qiimeyn caafimaad iyo la-talin takhasus leh.', 'تقييم واستشارة طبية متخصصة.', 'መደበኛ የስፔሻሊስት ግምገማ።')}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">{tr('Follow-Up Timeline', 'Jadwalka Dabagalka', 'خطة المتابعة', 'የክትትል ጊዜ')}</p>
                      <p className="font-semibold text-slate-900 dark:text-white mt-0.5 leading-relaxed">
                        {viewingAppointment.followUpTimeline || '—'}
                      </p>
                    </div>
                  </div>
                  {viewingAppointment.notes && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-slate-500 dark:text-slate-400">{tr('Coordination Notes', 'Xusuus-qorka Kooxda', 'ملاحظات التنسيق', 'የማስተባበሪያ ማስታወሻ')}</p>
                      <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{viewingAppointment.notes}</p>
                    </div>
                  )}
                </section>

                {/* 3. Recorded Clinical Summary / Medications (Read-Only if available on record) */}
                {(viewingAppointment.soapAssessment || viewingAppointment.soapPlan || viewingAppointment.icd10Code || rxList.length > 0) && (
                  <section className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <FileText size={14} className="text-indigo-600 dark:text-indigo-400" />
                        <span>{tr('3. Recorded Clinical Notes & Medications', '3. Warbixinta Caafimaadka & Daawooyinka Diiwaangashan', '3. الملاحظات السريرية والأدوية المسجلة', '3. የተመዘገቡ ክሊኒካዊ ማስታወሻዎች')}</span>
                      </h4>
                      {viewingAppointment.icd10Code && (
                        <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          ICD-10: {viewingAppointment.icd10Code}
                        </span>
                      )}
                    </div>

                    {(viewingAppointment.soapAssessment || viewingAppointment.soapPlan) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {viewingAppointment.soapAssessment && (
                          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                            <p className="font-semibold text-slate-500 dark:text-slate-400">{tr('Clinical Assessment', 'Qiimeynta Dhakhtarka', 'التقييم السريري', 'ክሊኒካዊ ግምገማ')}</p>
                            <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">{viewingAppointment.soapAssessment}</p>
                          </div>
                        )}
                        {viewingAppointment.soapPlan && (
                          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                            <p className="font-semibold text-slate-500 dark:text-slate-400">{tr('Medical Plan', 'Qorshaha Caafimaadka', 'الخطة العلاجية', 'የህክምና እቅድ')}</p>
                            <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">{viewingAppointment.soapPlan}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {rxList.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <p className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          <Pill size={13} className="text-emerald-600 dark:text-emerald-400" />
                          <span>{tr('Prescribed Medications', 'Daawooyinka La Qoray', 'الأدوية الموصوفة', 'የታዘዙ መድኃኒቶች')} ({rxList.length})</span>
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {rxList.map((rx, idx) => (
                            <div key={idx} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                              <p className="font-bold text-slate-900 dark:text-white">{rx.medicationName} — {rx.dosage}</p>
                              <p className="text-slate-600 dark:text-slate-300 mt-0.5">{rx.route} · {rx.frequency} · {rx.duration}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* Sticky Modal Footer */}
              <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  {perms.write ? (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {tr('Status:', 'Xaaladda:', 'الحالة:', 'ሁኔታ:')}
                      </span>
                      <select
                        value={viewingAppointment.status}
                        onChange={e => handleQuickStatusChange(viewingAppointment, e.target.value as Appointment['status'])}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Scheduled">Scheduled</option>
                        <option value="Checked-In">Checked-In</option>
                        <option value="In Consultation">In Consultation</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  ) : (
                    <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-mono">
                      <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                      <span>{viewingAppointment.doctorDigitalStamp || 'STAMP-MB-VERIFIED'}</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {perms.write && (
                    <button
                      type="button"
                      onClick={() => openAppointmentDeletionAudit(viewingAppointment)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                      <span>{tr('Request Delete', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}</span>
                    </button>
                  )}
                  {perms.write && (
                    <button
                      type="button"
                      onClick={() => {
                        const apt = viewingAppointment;
                        setViewingAppointment(null);
                        openEditAppointmentModal(apt);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                    >
                      <Edit3 size={14} />
                      <span>{tr('Edit Appointment', 'Wax ka beddel', 'تعديل الموعد', 'አርትዕ')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>{tr('Print', 'Daabac', 'طباعة', 'አትም')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingAppointment(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* MODAL: APPOINTMENT REGISTRY (CREATE / EDIT OVERLAYING HEADER & SIDEBAR) */}
      {showFormModal && typeof document !== 'undefined' && createPortal((() => {
        const selectedPat = patients.find(p => p.id === aptForm.patientId) || patients[0];
        const selectedHospital = aptForm.hospitalId ? hospitals.find(h => h.id === aptForm.hospitalId) : undefined;
        const customHospitalText = aptForm.customHospitalName.trim();
        const previewHospitalLabel = selectedHospital
          ? `${selectedHospital.name} (${selectedHospital.city})`
          : (customHospitalText || 'No Hospital');
        const selectedDoc = selectedHospital
          ? resolveDoctorForHospital(
              selectedHospital.id,
              selectedPat?.requiredSpecialty || selectedPat?.specialtyRequired,
              aptForm.doctorId
            )
          : undefined;
        const previewFee = selectedHospital?.affiliatedDoctors?.[0]?.consultationFee ?? selectedDoc?.consultationFee;
        const selectedTrans = translators.find(t => t.id === aptForm.translatorId);
        const previewPatName = selectedPat ? getPatName(selectedPat) : tr('Patient', 'Bukaanka', 'المريض', 'ታካሚ');
        const previewAvatar = aptForm.avatarUrl.trim() || selectedPat?.avatarUrl || getInitialsAvatar(previewPatName);
        const codePreview = editingAppointment ? editingAppointment.appointmentCode : `APT-2025-0${appointments.length + 505}`;

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={closeFormModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="appointment-registry-title"
              className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Header */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-slate-800 border border-white/15 overflow-hidden shrink-0 shadow-md">
                    <img
                      src={previewAvatar}
                      alt={previewPatName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span className="font-mono font-semibold text-indigo-300 tabular-nums">
                        {codePreview}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{aptForm.status}</span>
                      {typeof previewFee === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                            {currSym}{previewFee}
                          </span>
                        </>
                      )}
                    </div>
                    <h3
                      id="appointment-registry-title"
                      className="text-base sm:text-xl font-bold text-white tracking-tight truncate mt-0.5"
                    >
                      {editingAppointment
                        ? tr('Update Appointment Details', 'Cusbooneysii Xogta Ballanta', 'تحديث بيانات الموعد', 'የቀጠሮ መረጃ አዘምን')
                        : tr('Appointment Registry & Scheduling', 'Diiwaangelinta & Jadwalka Ballanta', 'تسجيل وجدولة الموعد الطبي', 'የህክምና ቀጠሮ ምዝገባ እና መርሃ ግብር')}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {previewPatName}
                      {` · ${previewHospitalLabel}`}
                      {selectedTrans ? ` · ${getTransName(selectedTrans)}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeFormModal}
                  aria-label={tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleSaveAppointment} className="flex-1 min-h-0 flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                  {/* Section 1: Appointment Profile Photo & Care Team */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Users size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '1. Appointment Profile & Care Team',
                          '1. Sawirka Profile-ka Ballanta & Kooxda Daryeelka',
                          '1. الصورة التعريفية للموعد والفريق الطبي',
                          '1. የቀጠሮ መገለጫ ፎቶ እና የህክምና ቡድን'
                        )}
                      </h4>
                    </div>

                    {/* Profile Photo Upload Box */}
                    <div
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) processAvatarFile(file);
                      }}
                      className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-4 transition-colors hover:border-indigo-400 dark:hover:border-indigo-600"
                    >
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleAvatarFileChange}
                        className="hidden"
                      />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3.5 shrink-0">
                          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs shrink-0">
                            <img
                              src={previewAvatar}
                              alt="Appointment profile preview"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="sm:hidden">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {tr('Appointment Profile Photo', 'Sawirka Profile-ka Ballanta', 'الصورة التعريفية للموعد', 'የቀጠሮ መገለጫ ፎቶ')}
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
                                {tr('Appointment Profile Photo', 'Sawirka Profile-ka Ballanta', 'الصورة التعريفية للموعد', 'የቀጠሮ መገለጫ ፎቶ')}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {tr(
                                  'Drag & drop or upload PNG, JPG, SVG, WEBP (max 5MB), or paste an image URL.',
                                  'Soo geli sawirka bukaanka ama kiiska ballanta (PNG, JPG, SVG, WEBP — ugu badnaan 5MB) ama geli URL.',
                                  'اسحب وأفلت أو ارفع صورة (PNG, JPG, SVG, WEBP بحد أقصى 5MB) أو الصق الرابط.',
                                  'ምስል ይጎትቱ ወይም ይጫኑ (PNG, JPG, SVG, WEBP እስከ 5MB) ወይም URL ያስገቡ።'
                                )}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => avatarInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Upload size={14} />
                                <span>{tr('Upload Photo', 'Soo Geli Sawir', 'رفع صورة', 'ፎቶ ጫን')}</span>
                              </button>
                              {aptForm.avatarUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAptForm(prev => ({ ...prev, avatarUrl: '' }));
                                    setAvatarUploadError(null);
                                  }}
                                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Trash2 size={13} />
                                  <span>{tr('Remove', 'Ka Saar', 'إزالة', 'አስወግድ')}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="relative">
                            <ImageIcon size={14} className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                            <input
                              type="text"
                              value={aptForm.avatarUrl.startsWith('data:') ? '' : aptForm.avatarUrl}
                              onChange={e => {
                                setAvatarUploadError(null);
                                setAptForm(prev => ({ ...prev, avatarUrl: e.target.value }));
                              }}
                              placeholder={
                                aptForm.avatarUrl.startsWith('data:')
                                  ? tr('Uploaded photo ready (paste URL to replace)', 'Sawirka profile-ka waa diyaar (ku dheji URL si aad u beddesho)', 'الصورة المرفوعة جاهزة', 'የተጫነው ፎቶ ዝግጁ ነው')
                                  : tr('Optional: paste image URL (https://...)', 'Ama halkan ku dheji URL-ka sawirka (https://...)', 'اختياري: الصق رابط الصورة', 'አማራጭ: የምስል URL ያስገቡ')
                              }
                              className={`w-full min-h-[36px] ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                            />
                          </div>

                          {avatarUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {avatarUploadError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Patient *', 'Bukaanka *', 'المريض *', 'ታካሚ *')}
                        </label>
                        <select
                          required
                          value={aptForm.patientId}
                          onChange={e => setAptForm({ ...aptForm, patientId: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {patients.map(p => (
                            <option key={p.id} value={p.id}>
                              {getPatName(p)} ({p.patientCode}{p.requiredSpecialty || p.specialtyRequired ? ` — ${p.requiredSpecialty || p.specialtyRequired}` : ''})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {tr('Hospital (Optional)', 'Cisbitaalka (Ikhtiyaari)', 'المستشفى (اختياري)', 'ሆስፒታል (አማራጭ)')}
                        </label>
                        <select
                          value={aptForm.hospitalId}
                          onChange={e => {
                            const nextHospitalId = e.target.value;
                            const nextHosp = hospitals.find(h => h.id === nextHospitalId);
                            setAptForm(prev => {
                              const prevHosp = hospitals.find(h => h.id === prev.hospitalId);
                              const shouldSyncLocation =
                                !editingAppointment &&
                                (!prev.roomOrLink ||
                                  prev.roomOrLink === 'Medi-Bridge Hospital Wing A / Diagnostic Suite #2' ||
                                  (prevHosp && prev.roomOrLink.startsWith(prevHosp.name)) ||
                                  (prev.customHospitalName && prev.roomOrLink === prev.customHospitalName));
                              return {
                                ...prev,
                                hospitalId: nextHospitalId,
                                ...(nextHospitalId ? { customHospitalName: '' } : {}),
                                ...(shouldSyncLocation
                                  ? {
                                      roomOrLink: nextHosp
                                        ? `${nextHosp.name} — ${nextHosp.city}, ${nextHosp.country}`
                                        : 'Medi-Bridge Hospital Wing A / Diagnostic Suite #2'
                                    }
                                  : {})
                              };
                            });
                          }}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">
                            {tr('-- No Hospital --', '-- No Hospital --', '-- بدون مستشفى --', '-- ሆስፒታል የለም --')}
                          </option>
                          {hospitals.map(h => (
                            <option key={h.id} value={h.id}>
                              {h.name} ({h.city}, {h.country}) — {h.hospitalCode}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={aptForm.customHospitalName}
                          onChange={e => {
                            const val = e.target.value;
                            setAptForm(prev => ({
                              ...prev,
                              customHospitalName: val,
                              ...(val.trim() ? { hospitalId: '' } : {})
                            }));
                          }}
                          placeholder={tr(
                            'Optional: type hospital name...',
                            'Ikhtiyaari: qor magaca cisbitaalka...',
                            'اختياري: اكتب اسم المستشفى...',
                            'አማራጭ: የሆስፒታል ስም ይጻፉ...'
                          )}
                          aria-label={tr('Optional Hospital Name', 'Magaca Cisbitaalka (Ikhtiyaari)', 'اسم المستشفى (اختياري)', 'የሆስፒታል ስም (አማራጭ)')}
                          className="w-full min-h-[36px] px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="sm:col-span-2 lg:col-span-1">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Medical Interpreter', 'Turjubaanka Caafimaadka', 'المترجم الطبي', 'የህክምና ተርጓሚ')}
                        </label>
                        <select
                          value={aptForm.translatorId}
                          onChange={e => setAptForm({ ...aptForm, translatorId: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">{tr('-- Direct Consult (No Interpreter) --', '-- Turjubaan La\'aan --', '-- بدون مترجم --', '-- ያለ ተርጓሚ --')}</option>
                          {translators.map(t => (
                            <option key={t.id} value={t.id}>
                              {getTransName(t)} ({t.languagePairs.join(', ')})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Date, Time, Encounter Type & Location */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Calendar size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '2. Schedule, Clinical Scope & Location',
                          '2. Taariikhda, Nooca Daryeelka & Goobta Ballanta',
                          '2. الموعد ونطاق الخدمة الطبية والموقع',
                          '2. ቀን፣ የህክምና አገልግሎት አይነት እና ቦታ'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Date *', 'Taariikhda *', 'التاريخ *', 'ቀን *')}
                        </label>
                        <input
                          type="date"
                          required
                          value={aptForm.date}
                          onChange={e => setAptForm({ ...aptForm, date: e.target.value })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Time Slot *', 'Waqtiga *', 'الوقت *', 'ሰዓት *')}
                        </label>
                        <input
                          type="text"
                          required
                          value={aptForm.time}
                          onChange={e => setAptForm({ ...aptForm, time: e.target.value })}
                          placeholder="10:30 AM"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Duration (Mins)', 'Mudada (Daqiiqado)', 'المدة (دقائق)', 'ቆይታ (ደቂቃ)')}
                        </label>
                        <select
                          value={aptForm.durationMinutes}
                          onChange={e => setAptForm({ ...aptForm, durationMinutes: Number(e.target.value) })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value={30}>30 mins</option>
                          <option value={45}>45 mins</option>
                          <option value={60}>60 mins</option>
                          <option value={90}>90 mins</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Status', 'Xaaladda Ballanta', 'الحالة', 'ሁኔታ')}
                        </label>
                        <select
                          value={aptForm.status}
                          onChange={e => setAptForm({ ...aptForm, status: e.target.value as Appointment['status'] })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="Checked-In">Checked-In</option>
                          <option value="In Consultation">In Consultation</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Clinical Encounter Type *', 'Nooca Daryeelka & Booqashada *', 'نوع الموعد الطبي *', 'የህክምና አገልግሎት አይነት *')}
                        </label>
                        <select
                          value={aptForm.type}
                          onChange={e => setAptForm({ ...aptForm, type: e.target.value as Appointment['type'] })}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Diagnostic Workup & Clinical Evaluation">
                            {isSo ? 'Baadhitaan & Qiimeyn Caafimaad (Diagnostic Workup)' : 'Diagnostic Workup & Clinical Evaluation'}
                          </option>
                          <option value="Specialized Treatment & Surgery">
                            {isSo ? 'Daweyn & Qalliin Takhasus leh (Treatment & Surgery)' : 'Specialized Treatment & Surgery'}
                          </option>
                          <option value="In-Person Hospital Admission">
                            {isSo ? 'Jiifis & Daaweyn Cisbitaalka (In-Patient Admission)' : 'In-Person Hospital Admission'}
                          </option>
                          <option value="Post-Treatment Follow-Up & Monitoring">
                            {isSo ? 'Dabagal Caafimaad & La-socodka (Follow-Up)' : 'Post-Treatment Follow-Up & Monitoring'}
                          </option>
                          <option value="In-Person Clinic">
                            {isSo ? 'Booqasho Toos ah oo Dhakhtar (In-Person Clinic)' : 'In-Person Clinical Exam'}
                          </option>
                          <option value="Tele-Medicine Video">
                            {isSo ? 'La-talin Muuqaal ah & Turjumaad (Tele-Medicine)' : 'Tele-Medicine Video & Translation'}
                          </option>
                          <option value="International Board Review">
                            {isSo ? 'Dib-u-eegista Guddiga Caafimaadka Caalamiga' : 'International Referral Board Review'}
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Hospital Wing / Room / Tele-Link', 'Qeybta Cisbitaalka / Qolka / Linkiga', 'قسم المستشفى / الغرفة / رابط الفيديو', 'የሆስፒታል ክፍል / ሊንክ')}
                        </label>
                        <div className="relative">
                          <MapPin size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type="text"
                            value={aptForm.roomOrLink}
                            onChange={e => setAptForm({ ...aptForm, roomOrLink: e.target.value })}
                            placeholder="Surgery Suite #3, Oncology Ward 4B, or Tele-Link"
                            className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'} py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Continuum of Care & Treatment Plan */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <ClipboardList size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '3. Continuum of Care & Treatment Plan',
                          '3. Qorshaha Daweynta, Dabagalka & Xusuus-qorka',
                          '3. خطة العلاج والمتابعة والملاحظات السريرية',
                          '3. የህክምና እቅድ፣ ክትትል እና ማስታወሻ'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Treatment & Procedure Scope', 'Qorshaha Daweynta & Qalliinka', 'نطاق العلاج والإجراء', 'የህክምና እቅድ')}
                        </label>
                        <input
                          type="text"
                          value={aptForm.treatmentPlanSummary}
                          onChange={e => setAptForm({ ...aptForm, treatmentPlanSummary: e.target.value })}
                          placeholder={isSo ? 'Tusaale: Coronary angioplasty, biopsy, ama physical therapy' : 'e.g., Diagnostic angiogram, stent placement, post-op rehab'}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Follow-Up & Monitoring Timeline', 'Jadwalka Dabagalka & La-socodka', 'الجدول الزمني للمتابعة', 'የክትትል መርሃ ግብር')}
                        </label>
                        <input
                          type="text"
                          value={aptForm.followUpTimeline}
                          onChange={e => setAptForm({ ...aptForm, followUpTimeline: e.target.value })}
                          placeholder={isSo ? 'Tusaale: 7 maalmood kadib qalliinka' : 'e.g., 7 days post-op, then monthly review'}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {tr('Clinical Coordination Notes (Optional)', 'Faahfaahin Dheeraad ah oo Kooxda Caafimaadka ah', 'ملاحظات التنسيق الطبي (اختياري)', 'የማስተባበሪያ ማስታወሻ (አማራጭ)')}
                      </label>
                      <textarea
                        rows={2}
                        value={aptForm.notes}
                        onChange={e => setAptForm({ ...aptForm, notes: e.target.value })}
                        placeholder={
                          isSo
                            ? 'Tilmaamo gaar ah oo loogu talagalay dhakhtarka, turjubaanka, ama qeybta qaabilaadda...'
                            : 'Special coordination instructions for the attending specialist, interpreter, or hospital desk...'
                        }
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                      />
                    </div>
                  </section>
                </div>

                {/* Sticky Modal Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    {tr('* Required consultation fields', '* Meelaha xiddigta leh waa khasab', '* الحقول المطلوبة', '* የግዴታ መረጃዎች')}
                  </span>
                  <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={closeFormModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {editingAppointment
                        ? tr('Save Changes', 'Keydi Isbeddelka', 'حفظ التغييرات', 'ለውጦችን አስቀምጥ')
                        : tr('Confirm Appointment', 'Xaqiiji & Keydi Ballanta', 'تأكيد وحفظ الموعد', 'ቀጠሮውን አረጋግጥ')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}

      <DeletionAuditModal
        target={deleteAuditTarget}
        onClose={() => setDeleteAuditTarget(null)}
        onSubmitted={submitted => {
          if (viewingAppointment && viewingAppointment.id === submitted.entityId) {
            setViewingAppointment(null);
          }
        }}
      />
    </div>
  );
};
