import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useData, resolveDeviceMacForLog } from '../services/dataService';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { HeaderTabBar } from '../components/HeaderTabBar';
import { SystemUser, AuditLog, RoleDefinition, TabAction, TabActionPermissions, Instructor, MedicalTranslator } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { SYSTEM_PAGES, getInitialsAvatar } from '../constants';
import { 
  ShieldAlert, Trash2, Pencil, Search, Key, ShieldCheck, Lock, Unlock,
  UserPlus, Users, Eye, History, Check,
  ChevronRight, ChevronLeft, Shield, FileSearch, AlertCircle,
  Activity, ListPlus, Terminal,
  Ban, UserCheck, Monitor,
  ShieldCheck as VerifiedIcon, Copy as CloneIcon, Copy,
  Mail, User as UserIcon, Building2, Languages,
  CheckCircle2, XCircle, AlertTriangle, Download, Filter,
  RotateCcw, Calendar, Laptop, Smartphone, Clock, FileDown, PlusCircle,
  ArrowUpDown, ExternalLink, UploadCloud,
  Camera, Upload, EyeOff, Save, Loader2, X, Image as ImageIcon
} from 'lucide-react';

const isInterpreterRole = (role?: string): boolean => /(interpreter|translator)/i.test(role || '');
const getTranslatorDisplayName = (t?: Partial<MedicalTranslator> | null): string =>
  t ? (t.fullName || `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Interpreter') : '';

// Helper to resize and optimize personnel profile pictures for fast database storage
const resizePersonnelPhoto = (file: File, maxDim = 320): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

export const Management = () => {
  const { 
    systemUsers, instructors, translators, auditLogs, roleDefinitions, faculties,
    addSystemUser, updateSystemUser, deleteSystemUser, 
    addRoleDefinition, updateRoleDefinition, deleteRoleDefinition, cloneRoleDefinition,
    currentUser, logAction, t, theme, canAccessTab, canPerformAction
  } = useData();

  const isRTL = theme?.language === 'ar';
  const currentLang = theme?.language || 'en';
  const tr = (en: string, so: string, ar: string, am: string) => {
    if (currentLang === 'so') return so;
    if (currentLang === 'ar') return ar;
    if (currentLang === 'am') return am;
    return en;
  };
  
  const allMgmtTabs = useMemo(() => [
    { id: 'users' as const, label: t('systemUsersTab'), icon: Users, perm: 'System Users' },
    { id: 'roles' as const, label: t('powersRolesTab'), icon: Shield, perm: 'Roles & Powers' },
    { id: 'history' as const, label: t('historyActionsTab'), icon: History, perm: 'History Actions' },
    { id: 'audit' as const, label: t('securityAuditTab'), icon: ShieldAlert, perm: 'Security Audit' }
  ], [t]);

  const accessibleMgmtTabs = useMemo(() => {
    return allMgmtTabs.filter(tab => canAccessTab('management', tab.perm));
  }, [allMgmtTabs, canAccessTab]);

  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'history' | 'audit'>(() => {
    const allowed = allMgmtTabs.filter(tab => canAccessTab('management', tab.perm));
    return allowed[0]?.id || 'users';
  });

  useEffect(() => {
    if (accessibleMgmtTabs.length > 0 && !accessibleMgmtTabs.some(t => t.id === activeTab)) {
      setActiveTab(accessibleMgmtTabs[0].id);
    }
  }, [accessibleMgmtTabs, activeTab]);

  const canWriteUsers = canPerformAction('management', 'System Users', 'write');
  const canUpdateUsers = canPerformAction('management', 'System Users', 'update');
  const canWriteRoles = canPerformAction('management', 'Roles & Powers', 'write');
  const canUpdateRoles = canPerformAction('management', 'Roles & Powers', 'update');

  const [searchTerm, setSearchTerm] = useState('');
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('All');

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const searchPlaceholder = isMobile
    ? (theme?.language === 'so' 
        ? 'Raadi magac ama ID...' 
        : theme?.language === 'ar' 
        ? 'البحث بالاسم أو المعرف...' 
        : theme?.language === 'am' 
        ? 'በስም ወይም መታወቂያ ፈልግ...' 
        : 'Search name or ID...')
    : t('searchUsersPlaceholder');
  
  // System-wide audit table states
  const [auditSearchTerm, setAuditSearchTerm] = useState('');
  const [auditStatusFilter, setAuditStatusFilter] = useState<'All' | 'Success' | 'Warning' | 'Failed' | 'Flagged'>('All');
  const [auditActionFilter, setAuditActionFilter] = useState<string>('All');
  const [auditEntityFilter, setAuditEntityFilter] = useState<string>('All');
  const [auditTimeRange, setAuditTimeRange] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [auditSortDirection, setAuditSortDirection] = useState<'desc' | 'asc'>('desc');
  const [auditPage, setAuditPage] = useState(1);
  const [auditPageSize, setAuditPageSize] = useState(15);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [viewingUser, setViewingUser] = useState<SystemUser | null>(null);
  const [viewingLog, setViewingLog] = useState<AuditLog | null>(null);
  const [editingRole, setEditingRole] = useState<RoleDefinition | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    kind: 'user' | 'role';
    id: string;
    name: string;
    detail: string;
    step: 1 | 2 | 3;
  } | null>(null);

  const [formData, setFormData] = useState<Partial<SystemUser>>({
    username: '', fullName: '', email: '', password: '', role: 'Triage Officer', status: 'Active', assignedFacultyId: '', assignedTranslatorId: '', avatarUrl: ''
  });
  const [selectedHrEmployeeId, setSelectedHrEmployeeId] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPhotoUploading, setIsPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const userAvatarInputRef = useRef<HTMLInputElement | null>(null);

  const sortedHrEmployees = useMemo(() => {
    return [...(instructors || [])].sort((a, b) => {
      const aActive = a.status === 'Active' ? 0 : 1;
      const bActive = b.status === 'Active' ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
    });
  }, [instructors]);

  const sortedTranslators = useMemo(() => {
    return [...(translators || [])].sort((a, b) => {
      const aAvail = a.status === 'Available' ? 0 : 1;
      const bAvail = b.status === 'Available' ? 0 : 1;
      if (aAvail !== bAvail) return aAvail - bAvail;
      return getTranslatorDisplayName(a).localeCompare(getTranslatorDisplayName(b));
    });
  }, [translators]);

  const selectedLinkedTranslator = useMemo(
    () => sortedTranslators.find(trItem => trItem.id === formData.assignedTranslatorId) || null,
    [sortedTranslators, formData.assignedTranslatorId]
  );

  const selectedHrEmployee = useMemo(
    () => sortedHrEmployees.find(emp => emp.id === selectedHrEmployeeId) || null,
    [sortedHrEmployees, selectedHrEmployeeId]
  );

  const isEmployeeAlreadyUser = (emp: Instructor) => {
    const empName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim().toLowerCase();
    const empEmail = (emp.email || '').trim().toLowerCase();
    return systemUsers.some(u =>
      (editingUser ? u.id !== editingUser.id : true) &&
      (
        (empEmail && (u.email || '').trim().toLowerCase() === empEmail) ||
        (empName && (u.fullName || '').trim().toLowerCase() === empName)
      )
    );
  };

  const handleSelectHrEmployee = (empId: string) => {
    setSelectedHrEmployeeId(empId);
    if (!empId) return;
    const emp = sortedHrEmployees.find(item => item.id === empId);
    if (!emp) return;

    const empFullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
    const emailLocal = (emp.email || '').split('@')[0] || '';
    const generatedUsername = (
      emailLocal ||
      `${emp.firstName || ''}.${emp.lastName || ''}`
    )
      .toLowerCase()
      .replace(/\s+/g, '.')
      .replace(/[^a-z0-9._-]/g, '');

    const hay = `${emp.subject || ''} ${emp.faculty || ''} ${emp.program || ''}`.toLowerCase();
    const findRole = (keywords: string[]) =>
      roleDefinitions.find(r => keywords.some(k => r.name.toLowerCase().includes(k)));

    let inferredRole: SystemUser['role'] | undefined;
    if (hay.includes('interpret') || hay.includes('translat') || hay.includes('language')) {
      inferredRole = findRole(['translator', 'interpreter'])?.name as SystemUser['role'] | undefined;
    } else if (hay.includes('doctor') || hay.includes('surgeon') || hay.includes('cardio') || hay.includes('neuro') || hay.includes('medical') || hay.includes('physician')) {
      inferredRole = findRole(['doctor', 'specialist', 'medical officer'])?.name as SystemUser['role'] | undefined;
    } else if (hay.includes('finance') || hay.includes('account')) {
      inferredRole = findRole(['finance'])?.name as SystemUser['role'] | undefined;
    } else if (hay.includes('hr') || hay.includes('human resource')) {
      inferredRole = findRole(['hr'])?.name as SystemUser['role'] | undefined;
    } else if (hay.includes('triage')) {
      inferredRole = findRole(['triage'])?.name as SystemUser['role'] | undefined;
    }

    const matchedFaculty = faculties.find(
      f =>
        emp.faculty &&
        (f.id === emp.faculty || f.name.toLowerCase().includes(emp.faculty.toLowerCase()))
    );

    const empEmailLower = (emp.email || '').trim().toLowerCase();
    const empNameLower = empFullName.toLowerCase();
    const matchedTranslator = sortedTranslators.find(trItem =>
      trItem.hrEmployeeId === emp.id ||
      (empEmailLower && (trItem.email || '').trim().toLowerCase() === empEmailLower) ||
      (empNameLower && getTranslatorDisplayName(trItem).toLowerCase() === empNameLower)
    );

    setPhotoError(null);
    setFormData(prev => {
      const targetRole = inferredRole || prev.role;
      return {
        ...prev,
        fullName: empFullName || prev.fullName,
        email: emp.email || prev.email,
        username: editingUser ? prev.username : (generatedUsername || prev.username),
        avatarUrl: emp.avatarUrl || prev.avatarUrl,
        status: emp.status === 'Active' ? 'Active' : 'Locked',
        role: targetRole,
        assignedFacultyId: matchedFaculty?.id || prev.assignedFacultyId,
        assignedTranslatorId: isInterpreterRole(targetRole)
          ? (matchedTranslator?.id || prev.assignedTranslatorId || '')
          : ''
      };
    });
  };

  const closeUserModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setSelectedHrEmployeeId('');
    setPhotoError(null);
  };

  useEffect(() => {
    if (!isModalOpen && !viewingUser && !pendingDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingDelete) {
          setPendingDelete(null);
        } else if (isModalOpen) {
          closeUserModal();
        } else if (viewingUser) {
          setViewingUser(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, viewingUser, pendingDelete]);

  const processUserPhotoFile = async (file: File) => {
    setPhotoError(null);
    if (!file.type.startsWith('image/')) {
      setPhotoError(
        tr(
          'Please upload a valid image file (PNG, JPG, WEBP, SVG).',
          'Fadlan soo geli fayl sawir sax ah (PNG, JPG, WEBP, SVG).',
          'يرجى رفع ملف صورة صالح (PNG أو JPG أو WEBP أو SVG).',
          'እባክዎ ትክክለኛ የምስል ፋይል ይምረጡ (PNG, JPG, WEBP, SVG)።'
        )
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError(
        tr(
          'Image exceeds 5MB limit. Please choose a smaller photo.',
          'Cabirka sawirku wuxuu ka weyn yahay 5MB. Fadlan dooro mid yar.',
          'يتجاوز حجم الصورة 5 ميجابايت. يرجى اختيار صورة أصغر.',
          'የምስሉ መጠን ከ5MB ይበልጣል። እባክዎ ትንሽ ምስል ይምረጡ።'
        )
      );
      return;
    }
    try {
      setIsPhotoUploading(true);
      if (file.type === 'image/svg+xml') {
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          if (result && result.length < 180000) {
            setFormData(prev => ({ ...prev, avatarUrl: result }));
          } else {
            setPhotoError(tr('SVG file is too large.', 'Faylka SVG aad buu u weyn yahay.', 'ملف SVG كبير جداً.', 'የSVG ፋይሉ በጣም ትልቅ ነው።'));
          }
          setIsPhotoUploading(false);
        };
        reader.onerror = () => {
          setPhotoError(tr('Failed to read image file.', 'Waa la akhrin waayay faylka sawirka.', 'فشل قراءة ملف الصورة.', 'የምስል ፋይሉን ማንበብ አልተቻለም።'));
          setIsPhotoUploading(false);
        };
        reader.readAsDataURL(file);
        return;
      }
      const compressedBase64 = await resizePersonnelPhoto(file, 256);
      setFormData(prev => ({ ...prev, avatarUrl: compressedBase64 }));
      setIsPhotoUploading(false);
    } catch (err) {
      console.error('Error processing personnel photo:', err);
      setPhotoError(
        tr(
          'Failed to process profile photo.',
          'Khalad ayaa dhacay markii sawirka la shaqeynayay.',
          'فشلت معالجة الصورة الشخصية.',
          'የመገለጫ ፎቶውን ማዘጋጀት አልተቻለም።'
        )
      );
      setIsPhotoUploading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processUserPhotoFile(file);
    }
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    setFormData(prev => ({ ...prev, avatarUrl: '' }));
    setPhotoError(null);
  };

  const [roleFormData, setRoleFormData] = useState<Partial<RoleDefinition>>({
    name: '', capabilities: {}
  });

  const getLogStatus = (log: AuditLog): 'Success' | 'Warning' | 'Failed' | 'Flagged' => {
    if (log.status) return log.status;
    if (log.action === 'SECURITY_EVENT') return 'Failed';
    if (log.action === 'ACCOUNT_LOCK') return 'Warning';
    if (log.action === 'DELETE') return 'Flagged';
    if (log.action === 'PERMISSION_CHANGE') return 'Warning';
    return 'Success';
  };

  const formatStatusName = (status: 'Success' | 'Warning' | 'Failed' | 'Flagged') => {
    switch (status) {
      case 'Success': return t('statusSuccess') || 'Success';
      case 'Warning': return t('statusWarning') || 'Warning';
      case 'Failed': return t('statusFailed') || 'Failed';
      case 'Flagged': return t('statusFlagged') || 'Flagged';
    }
  };

  const getStatusBadgeConfig = (status: 'Success' | 'Warning' | 'Failed' | 'Flagged') => {
    switch (status) {
      case 'Success':
        return {
          bg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60',
          dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]',
          icon: CheckCircle2,
          label: formatStatusName('Success')
        };
      case 'Warning':
        return {
          bg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/60',
          dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]',
          icon: AlertTriangle,
          label: formatStatusName('Warning')
        };
      case 'Failed':
        return {
          bg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/60',
          dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]',
          icon: XCircle,
          label: formatStatusName('Failed')
        };
      case 'Flagged':
        return {
          bg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/60',
          dot: 'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]',
          icon: ShieldAlert,
          label: formatStatusName('Flagged')
        };
    }
  };

  const getActionIcon = (action: AuditLog['action']) => {
    switch (action) {
      case 'CREATE': return PlusCircle;
      case 'UPDATE': return Pencil;
      case 'DELETE': return Trash2;
      case 'LOGIN': return Key;
      case 'LOGOUT': return Lock;
      case 'PERMISSION_CHANGE': return Shield;
      case 'SECURITY_EVENT': return AlertTriangle;
      case 'ACCOUNT_LOCK': return Lock;
      default: return Activity;
    }
  };

  const uniqueEntities = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach(l => {
      if (l.entity) set.add(l.entity);
    });
    return Array.from(set).sort();
  }, [auditLogs]);

  const auditMetrics = useMemo(() => {
    const total = auditLogs.length;
    let success = 0;
    let warning = 0;
    let failed = 0;
    let flagged = 0;

    auditLogs.forEach(l => {
      const st = getLogStatus(l);
      if (st === 'Success') success++;
      else if (st === 'Warning') warning++;
      else if (st === 'Failed') failed++;
      else if (st === 'Flagged') flagged++;
    });

    const successRate = total > 0 ? Math.round((success / total) * 100) : 100;
    return { total, success, warning, failed, flagged, successRate };
  }, [auditLogs]);

  const filteredAuditLogs = useMemo(() => {
    let list = [...auditLogs];

    if (auditSearchTerm.trim()) {
      const term = auditSearchTerm.toLowerCase();
      list = list.filter(l => 
        (l.username || '').toLowerCase().includes(term) ||
        (l.details || '').toLowerCase().includes(term) ||
        (l.entity || '').toLowerCase().includes(term) ||
        (l.affectedNode || '').toLowerCase().includes(term) ||
        (l.ipAddress || '').toLowerCase().includes(term) ||
        resolveDeviceMacForLog(l, undefined, currentUser?.id, currentUser?.username).toLowerCase().includes(term) ||
        (l.device || '').toLowerCase().includes(term) ||
        (l.action || '').toLowerCase().includes(term) ||
        (l.id || '').toLowerCase().includes(term)
      );
    }

    if (auditStatusFilter !== 'All') {
      list = list.filter(l => getLogStatus(l) === auditStatusFilter);
    }

    if (auditActionFilter !== 'All') {
      list = list.filter(l => l.action === auditActionFilter);
    }

    if (auditEntityFilter !== 'All') {
      list = list.filter(l => l.entity === auditEntityFilter);
    }

    if (auditTimeRange !== 'all') {
      const now = new Date().getTime();
      list = list.filter(l => {
        const time = new Date(l.timestamp).getTime();
        if (isNaN(time)) return true;
        const diffHours = (now - time) / (1000 * 60 * 60);
        if (auditTimeRange === 'today') return diffHours <= 24;
        if (auditTimeRange === 'week') return diffHours <= 24 * 7;
        if (auditTimeRange === 'month') return diffHours <= 24 * 30;
        return true;
      });
    }

    list.sort((a, b) => {
      const tA = new Date(a.timestamp).getTime();
      const tB = new Date(b.timestamp).getTime();
      if (!isNaN(tA) && !isNaN(tB)) {
        return auditSortDirection === 'desc' ? tB - tA : tA - tB;
      }
      return auditSortDirection === 'desc' 
        ? (b.timestamp || '').localeCompare(a.timestamp || '') 
        : (a.timestamp || '').localeCompare(b.timestamp || '');
    });

    return list;
  }, [auditLogs, auditSearchTerm, auditStatusFilter, auditActionFilter, auditEntityFilter, auditTimeRange, auditSortDirection]);

  const totalAuditPages = Math.max(1, Math.ceil(filteredAuditLogs.length / auditPageSize));
  const paginatedAuditLogs = useMemo(() => {
    const start = (auditPage - 1) * auditPageSize;
    return filteredAuditLogs.slice(start, start + auditPageSize);
  }, [filteredAuditLogs, auditPage, auditPageSize]);

  const handleResetAuditFilters = () => {
    setAuditSearchTerm('');
    setAuditStatusFilter('All');
    setAuditActionFilter('All');
    setAuditEntityFilter('All');
    setAuditTimeRange('all');
    setAuditPage(1);
  };

  const handleCopyId = (id: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(id);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportCsv = () => {
    if (filteredAuditLogs.length === 0) return;
    const headers = ['Timestamp', 'Actor', 'Action', 'Status', 'Entity', 'Subsystem Node', 'Details', 'IP Address', 'MAC Address', 'Device', 'Audit ID'];
    const rows = filteredAuditLogs.map(l => [
      `"${l.timestamp}"`,
      `"${l.username}"`,
      `"${l.action}"`,
      `"${getLogStatus(l)}"`,
      `"${l.entity || ''}"`,
      `"${l.affectedNode || ''}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
      `"${l.ipAddress || ''}"`,
      `"${resolveDeviceMacForLog(l, undefined, currentUser?.id, currentUser?.username)}"`,
      `"${l.device || ''}"`,
      `"${l.id}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `system_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredUsers = systemUsers.filter(u => 
    u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredHistory = useMemo(() => {
    let results = auditLogs;
    if (historySearchTerm) {
      const term = historySearchTerm.toLowerCase();
      results = results.filter(log => 
        log.username.toLowerCase().includes(term) || 
        log.details.toLowerCase().includes(term) ||
        (log.affectedNode || '').toLowerCase().includes(term)
      );
    }
    if (actionFilter !== 'All') {
        results = results.filter(log => log.action === actionFilter);
    }
    return results;
  }, [auditLogs, historySearchTerm, actionFilter]);

  const securityLogs = useMemo(() => {
      return auditLogs.filter(log => 
        log.action === 'SECURITY_EVENT' || 
        log.action === 'PERMISSION_CHANGE' || 
        log.action === 'ACCOUNT_LOCK' ||
        log.action === 'LOGIN'
      );
  }, [auditLogs]);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setSelectedHrEmployeeId('');
    const defaultRole = roleDefinitions[1] || roleDefinitions[0];
    setFormData({ username: '', fullName: '', email: '', password: '', role: defaultRole.name, status: 'Active', assignedFacultyId: '', assignedTranslatorId: '', avatarUrl: '' });
    setShowPassword(false);
    setPhotoError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, user: SystemUser) => {
    e.stopPropagation();
    setEditingUser(user);
    const matchedHr = sortedHrEmployees.find(emp =>
      (user.email && emp.email && emp.email.trim().toLowerCase() === user.email.trim().toLowerCase()) ||
      (`${emp.firstName} ${emp.lastName}`.trim().toLowerCase() === (user.fullName || '').trim().toLowerCase())
    );
    setSelectedHrEmployeeId(matchedHr?.id || '');
    setFormData({
      ...user,
      avatarUrl: user.avatarUrl || '',
      assignedTranslatorId: user.assignedTranslatorId || ''
    });
    setShowPassword(false);
    setPhotoError(null);
    setIsModalOpen(true);
  };

  const toggleUserLock = (e: React.MouseEvent, user: SystemUser) => {
    e.stopPropagation();
    const newStatus = user.status === 'Locked' ? 'Active' : 'Locked';
    updateSystemUser({ ...user, status: newStatus });
    logAction(newStatus === 'Locked' ? 'ACCOUNT_LOCK' : 'UPDATE', 'User', `${newStatus === 'Locked' ? 'Locked' : 'Unlocked'} user: ${user.username}`, 'Management -> Users');
  };

  const handleDeleteUser = (e: React.MouseEvent, user: SystemUser) => {
    e.stopPropagation();
    if (user.id === currentUser?.id) return;
    setPendingDelete({
      kind: 'user',
      id: user.id,
      name: user.fullName || user.username,
      detail: `@${user.username} · ${formatRoleName(user.role)}`,
      step: 1,
    });
  };

  const handleDeleteRole = (role: RoleDefinition) => {
    if (role.isLocked) return;
    const moduleCount = Object.keys(role.capabilities || {}).filter(
      (k) => (role.capabilities[k] || []).length > 0
    ).length;
    setPendingDelete({
      kind: 'role',
      id: role.id,
      name: formatRoleName(role.name),
      detail: `${moduleCount} ${tr('modules configured', 'qaybood oo xiran', 'أقسام مفعلة', 'ክፍሎች ተዋቅረዋል')}`,
      step: 1,
    });
  };

  const executePendingDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'user') {
      deleteSystemUser(pendingDelete.id);
    } else {
      deleteRoleDefinition(pendingDelete.id);
    }
    setPendingDelete(null);
  };

  const handleOpenAddRole = () => {
    setEditingRole(null);
    setRoleFormData({ name: '', capabilities: {}, permissions: {} });
    setIsRoleModalOpen(true);
  };

  const handleOpenEditRole = (role: RoleDefinition) => {
    setEditingRole(role);
    setRoleFormData(JSON.parse(JSON.stringify(role)));
    setIsRoleModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const interpreterRoleActive = isInterpreterRole(formData.role);
    if (interpreterRoleActive && sortedTranslators.length > 0 && !(formData.assignedTranslatorId || '').trim()) {
      return;
    }
    const cleanedPayload: Partial<SystemUser> = {
      ...formData,
      avatarUrl: (formData.avatarUrl || '').trim(),
      username: (formData.username || '').trim(),
      fullName: (formData.fullName || '').trim(),
      email: (formData.email || '').trim(),
      assignedFacultyId: formData.assignedFacultyId || '',
      assignedTranslatorId: interpreterRoleActive ? (formData.assignedTranslatorId || '') : ''
    };
    if (editingUser) {
      updateSystemUser({ ...editingUser, ...cleanedPayload } as SystemUser);
    } else {
      addSystemUser({ ...cleanedPayload, id: crypto.randomUUID() } as SystemUser);
    }
    closeUserModal();
  };

  const handleRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRole) updateRoleDefinition({ ...editingRole, ...roleFormData } as RoleDefinition);
    else addRoleDefinition({ ...roleFormData, id: crypto.randomUUID() } as RoleDefinition);
    setIsRoleModalOpen(false);
  };

  const toggleModuleAccess = (pageId: string, allTabs: string[]) => {
    const current = { ...(roleFormData.capabilities || {}) };
    const currentPerms = { ...(roleFormData.permissions || {}) };
    const hasAccess = (current[pageId]?.length || 0) > 0;
    
    if (hasAccess) {
      current[pageId] = [];
    } else {
      current[pageId] = [...allTabs];
      allTabs.forEach(tabId => {
        const permKey = `${pageId}:${tabId}`;
        if (!currentPerms[permKey]) {
          currentPerms[permKey] = { read: true, write: true, update: true, import: true, export: true };
        }
      });
    }
    setRoleFormData({ ...roleFormData, capabilities: current, permissions: currentPerms });
  };

  const toggleTabCapability = (pageId: string, tabId: string) => {
    const current = { ...(roleFormData.capabilities || {}) };
    const pageTabs = (current[pageId] as string[]) || [];
    const currentPerms = { ...(roleFormData.permissions || {}) };
    
    if (pageTabs.includes(tabId)) {
      current[pageId] = pageTabs.filter(t => t !== tabId);
    } else {
      current[pageId] = [...pageTabs, tabId];
      // When newly enabling a tab, ensure default full permissions exist
      const permKey = `${pageId}:${tabId}`;
      if (!currentPerms[permKey]) {
        currentPerms[permKey] = { read: true, write: true, update: true, import: true, export: true };
      }
    }
    setRoleFormData({ ...roleFormData, capabilities: current, permissions: currentPerms });
  };

  const toggleTabActionPermission = (pageId: string, tabId: string, action: TabAction) => {
    const permKey = `${pageId}:${tabId}`;
    const currentPerms = { ...(roleFormData.permissions || {}) };
    const tabPerm = { ...(currentPerms[permKey] || { read: true, write: true, update: true, import: true, export: true }) };
    tabPerm[action] = !tabPerm[action];
    currentPerms[permKey] = tabPerm;
    setRoleFormData({ ...roleFormData, permissions: currentPerms });
  };

  const setAllTabActions = (pageId: string, tabId: string, state: boolean) => {
    const permKey = `${pageId}:${tabId}`;
    const currentPerms = { ...(roleFormData.permissions || {}) };
    currentPerms[permKey] = {
      read: state,
      write: state,
      update: state,
      import: state,
      export: state,
    };
    setRoleFormData({ ...roleFormData, permissions: currentPerms });
  };

  const getTabPermState = (pageId: string, tabId: string, action: TabAction): boolean => {
    const permKey = `${pageId}:${tabId}`;
    const perm = roleFormData.permissions?.[permKey];
    if (!perm || perm[action] === undefined) return true;
    return Boolean(perm[action]);
  };

  const getActionStyle = (action: AuditLog['action']) => {
    switch (action) {
      case 'CREATE': return 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800';
      case 'UPDATE': return 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800';
      case 'DELETE': return 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800';
      case 'LOGIN': return 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800';
      case 'PERMISSION_CHANGE': return 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800';
      case 'SECURITY_EVENT': return 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800';
      case 'ACCOUNT_LOCK': return 'bg-gray-800 text-white border-gray-600';
      default: return 'bg-gray-50 text-gray-700 border-gray-100 dark:bg-slate-800 dark:text-gray-300';
    }
  };

  const formatActionName = (action: AuditLog['action']) => {
    if (!isRTL) return action;
    switch (action) {
      case 'CREATE': return 'إنشاء (CREATE)';
      case 'UPDATE': return 'تعديل (UPDATE)';
      case 'DELETE': return 'حذف (DELETE)';
      case 'LOGIN': return 'دخول (LOGIN)';
      case 'PERMISSION_CHANGE': return 'صلاحيات (PERM)';
      case 'SECURITY_EVENT': return 'حدث أمني (SECURITY)';
      case 'ACCOUNT_LOCK': return 'قفل حساب (LOCK)';
      default: return action;
    }
  };

  const formatRoleName = (roleName: string) => {
    const lang = theme?.language || 'en';
    const roleMap: Record<string, Record<string, string>> = {
      so: {
        'Admin': 'Maamulaha Sare (Super Admin)',
        'Chief Medical Officer': 'Agaasimaha Caafimaadka (CMO)',
        'Triage Officer': 'Sarkaalka Qaabilaadda Bukaanka',
        'Specialist Doctor': 'Dhakhtar Takhasus Leh',
        'Medical Interpreter': 'Turjubaan Caafimaad',
        'Finance Officer': 'Madaxa Maaliyadda',
        'Registrar': 'Sarkaalka Diiwaanka Bukaanka',
        'Bursar': 'Madaxa Maaliyadda',
        'Faculty Head': 'Madaxa Waaxda Caafimaadka',
        'HR Manager': 'Maamulaha Shaqaalaha (HR)',
      },
      ar: {
        'Admin': 'مسؤول النظام الأعلى (Admin)',
        'Chief Medical Officer': 'المدير الطبي التنفيذي (CMO)',
        'Triage Officer': 'مسؤول الفرز واستقبال المرضى',
        'Specialist Doctor': 'طبيب أخصائي / استشاري',
        'Medical Interpreter': 'مترجم طبي معتمد',
        'Finance Officer': 'المدير المالي',
        'Registrar': 'مسجل السجلات الطبية',
        'Bursar': 'المسؤول المالي',
        'Faculty Head': 'رئيس القسم الطبي',
        'HR Manager': 'مدير الموارد البشرية',
      },
      am: {
        'Admin': 'ዋና የሲስተም አስተዳዳሪ (Admin)',
        'Chief Medical Officer': 'ዋና የህክምና ዳይሬክተር (CMO)',
        'Triage Officer': 'የታካሚ ልየታ ባለሙያ',
        'Specialist Doctor': 'ስፔሻሊስት ሐኪም',
        'Medical Interpreter': 'የህክምና ተርጓሚ',
        'Finance Officer': 'የፋይናንስ ኃላፊ',
        'Registrar': 'የታካሚ መዝገብ ኃላፊ',
        'Bursar': 'የፋይናንስ ኃላፊ',
        'Faculty Head': 'የህክምና ክፍል ኃላፊ',
        'HR Manager': 'የሰው ኃይል ሥራ አስኪያጅ',
      }
    };
    return roleMap[lang]?.[roleName] || roleName;
  };

  const formatStatus = (status: string) => {
    if (status === 'Active') return t('statusActiveBadge');
    if (status === 'Locked') return t('statusLockedBadge');
    if (status === 'Disabled') return t('statusDisabledBadge');
    return status;
  };

  const getLocalizedPageLabel = (pageId: string, defaultLabel: string) => {
    const lang = theme?.language || 'en';
    const pageLabels: Record<string, Record<string, string>> = {
      so: {
        dashboard: 'Guudmar',
        patients: 'Bukaannada',
        appointments: 'Ballamaha',
        'doctors-translators': 'Turjubaannada Caafimaadka',
        hospitals: 'Cisbitaallada & Xarumaha',
        finance: 'Maaliyadda',
        hr: 'Shaqaalaha',
        management: 'Maamulka Nidaamka',
        settings: 'Dejinta'
      },
      ar: {
        dashboard: 'لوحة التحكم',
        patients: 'سجل المرضى',
        appointments: 'المواعيد الطبية',
        'doctors-translators': 'المترجمون الطبيون',
        hospitals: 'المستشفيات والمراكز الطبية',
        finance: 'الإدارة المالية',
        hr: 'شؤون الموظفين',
        management: 'إدارة النظام والوصول',
        settings: 'الإعدادات'
      },
      am: {
        dashboard: 'ዳሽቦርድ',
        patients: 'ታካሚዎች',
        appointments: 'ቀጠሮዎች',
        'doctors-translators': 'የህክምና ተርጓሚዎች',
        hospitals: 'ሆስፒታሎች እና የህክምና ማዕከላት',
        finance: 'ፋይናንስ',
        hr: 'የሰው ኃይል',
        management: 'የሲስተም አስተዳደር',
        settings: 'ቅንብሮች'
      }
    };
    return pageLabels[lang]?.[pageId] || defaultLabel;
  };

  const getLocalizedTabLabel = (pageId: string, tab: string) => {
    const lang = theme?.language || 'en';
    const tabLabels: Record<string, Record<string, Record<string, string>>> = {
      so: {
        dashboard: { 'Summary': 'Guudmarka Xarunta' },
        patients: { 'Registry': 'Diiwaanka Bukaanka', 'New Intake': 'Qaabilaad Cusub', 'Triage & Assignment': 'Kala-soocidda & Xulashada' },
        appointments: { 'Schedule & Queue': 'Jadwalka Ballamaha & Safka', 'Schedule': 'Jadwalka Ballamaha' },
        'doctors-translators': { 'Medical Translators': 'Turjubaannada Caafimaadka', 'Translators': 'Turjubaannada Caafimaadka' },
        hospitals: { 'Hospital Network': 'Shabakadda Cisbitaallada', 'Partner Registration': 'Diiwaan-gelin Cisbitaal Cusub' },
        hr: { 'Dashboard': 'Guudmarka Shaqaalaha', 'Employees': 'Diiwaanka Shaqaalaha', 'Attendance': 'Joogitaanka & Shift-ka', 'Leave Management': 'Maamulka Fasaxyada', 'Recruitment': 'Shaqaaleysiinta', 'Payroll': 'Mushaharka & Gunnooyinka' },
        finance: { 'Money Summary': 'Guudmarka Maaliyadda', 'Current Payments': 'Liiska Lacag-bixinta', 'Closing the Month': 'Xisaab-xirka Bisha', 'Find Trans History': 'Raadi Taariikhda Xisaabta', 'Settings': 'Dejinta Maaliyadda' },
        management: { 'System Users': 'Isticmaalayaasha Nidaamka', 'Roles & Powers': 'Doorka & Awoodaha', 'History Actions': 'Diiwaanka Waxqabadka', 'Security Audit': 'Baaritaanka Amniga' }
      },
      ar: {
        dashboard: { 'Summary': 'ملخص عام' },
        patients: { 'Registry': 'سجل المرضى', 'New Intake': 'تسجيل مريض جديد', 'Triage & Assignment': 'الفرز والتوجيه الطبي' },
        appointments: { 'Schedule & Queue': 'جدول المواعيد وقائمة الانتظار', 'Schedule': 'جدول المواعيد' },
        'doctors-translators': { 'Medical Translators': 'سجل المترجمين الطبيين', 'Translators': 'سجل المترجمين الطبيين' },
        hospitals: { 'Hospital Network': 'شبكة المستشفيات المعتمدة', 'Partner Registration': 'تسجيل مستشفى شريك' },
        hr: { 'Dashboard': 'لوحة المتابعة', 'Employees': 'سجل الموظفين', 'Attendance': 'الحضور والورديات', 'Leave Management': 'إدارة الإجازات', 'Recruitment': 'التوظيف', 'Payroll': 'الرواتب' },
        finance: { 'Money Summary': 'الملخص المالي', 'Current Payments': 'الدفعات والرسوم', 'Closing the Month': 'إقفال الشهر', 'Find Trans History': 'سجل المعاملات', 'Settings': 'إعدادات المالية' },
        management: { 'System Users': 'مستخدمو النظام', 'Roles & Powers': 'الأدوار والصلاحيات', 'History Actions': 'سجل العمليات', 'Security Audit': 'التدقيق الأمني' }
      },
      am: {
        dashboard: { 'Summary': 'አጠቃላይ ማጠቃለያ' },
        patients: { 'Registry': 'የታካሚዎች መዝገብ', 'New Intake': 'አዲስ ታካሚ ምዝገባ', 'Triage & Assignment': 'ልየታ እና ምደባ' },
        appointments: { 'Schedule & Queue': 'የቀጠሮዎች ሰሌዳ እና ተራ', 'Schedule': 'የቀጠሮ ሰሌዳ' },
        'doctors-translators': { 'Medical Translators': 'የህክምና ተርጓሚዎች መዝገብ', 'Translators': 'የህክምና ተርጓሚዎች መዝገብ' },
        hospitals: { 'Hospital Network': 'የሆስፒታሎች ኔትወርክ', 'Partner Registration': 'አዲስ ሆስፒታል ምዝገባ' },
        hr: { 'Dashboard': 'የሰው ኃይል ዳሽቦርድ', 'Employees': 'የሰራተኞች መዝገብ', 'Attendance': 'መገኘት እና ፈረቃ', 'Leave Management': 'የፈቃድ አስተዳደር', 'Recruitment': 'ቅጥር', 'Payroll': 'ደመወዝ' },
        finance: { 'Money Summary': 'የገንዘብ ማጠቃለያ', 'Current Payments': 'የክፍያ ዝርዝር', 'Closing the Month': 'ወርሃዊ ሂሳብ መዝጊያ', 'Find Trans History': 'የክፍያ ታሪክ ፍለጋ', 'Settings': 'የፋይናንስ ቅንብሮች' },
        management: { 'System Users': 'የሲስተም ተጠቃሚዎች', 'Roles & Powers': 'ሚናዎች እና ፈቃዶች', 'History Actions': 'የድርጊት ታሪክ', 'Security Audit': 'የደህንነት ኦዲት' }
      }
    };
    return tabLabels[lang]?.[pageId]?.[tab] || tab;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header Banner with Integrated Tabs */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-900 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
             <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 shrink-0 ring-2 sm:ring-4 ring-indigo-500/10 mt-0.5 sm:mt-0">
                <ShieldAlert size={22} className="sm:w-7 sm:h-7" />
             </div>
             <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{theme?.language === 'so' ? 'Xarunta Amniga & RBAC' : 'Security & Access Control'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/60 border border-slate-200/60 dark:border-slate-600/60">
                    <ShieldCheck size={11} className="text-emerald-500" />
                    <span>Zero Trust RBAC</span>
                  </span>
                </div>
                <h2 className="text-base sm:text-2xl lg:text-3xl font-black text-gray-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
                  {theme?.language === 'so'
                    ? 'Amniga & Maamulka Ogolaanshaha'
                    : isRTL
                    ? 'الأمان وإدارة الصلاحيات'
                    : theme?.language === 'am'
                    ? 'የደህንነት እና የመዳረሻ ቁጥጥር'
                    : 'Security & Access Control'}
                </h2>
                <p className="text-[11px] sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-0.5 max-w-3xl line-clamp-2 sm:line-clamp-none">
                  {t('accessControlSubtitle')}
                </p>
             </div>
          </div>
          <HeaderBannerImage badgeText={theme?.language === 'so' ? 'Amniga & Xeerarka RBAC' : theme?.language === 'ar' ? 'الأمان والصلاحيات RBAC' : theme?.language === 'am' ? 'ደህንነት እና ፈቃዶች' : 'System Security & RBAC'} />
        </div>

        {/* Tabs Navigation Inside Banner */}
        <HeaderTabBar
          tabs={accessibleMgmtTabs.map(tab => ({
            id: tab.id,
            label: tab.label,
            icon: tab.icon,
          }))}
          activeTab={activeTab}
          onChange={(tabId) => {
            setActiveTab(tabId);
            setSearchTerm('');
            setHistorySearchTerm('');
          }}
          primaryColor={theme?.primaryColor}
        />
      </div>

      {/* SYSTEM USERS TAB */}
      {activeTab === 'users' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4">
           <div className="bg-white/95 dark:bg-slate-900/80 p-2.5 sm:p-3.5 lg:p-4 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3 lg:gap-4 transition-all">
              {/* Row 1 on mobile: Search Bar (flex-1) + Registry Count Pill (shrink-0) */}
              <div className="flex flex-row items-center gap-2 sm:gap-3 flex-1 min-w-0 w-full lg:w-auto">
                 <div className="relative flex-1 min-w-0 group">
                     <Search className={`absolute ${isRTL ? 'right-3 sm:right-3.5' : 'left-3 sm:left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors pointer-events-none`} size={16} />
                     <input 
                       type="text" 
                       placeholder={searchPlaceholder} 
                       className={`w-full h-10 sm:h-11 ${isRTL ? 'pr-10 sm:pr-11 pl-9' : 'pl-10 sm:pl-11 pr-9'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:truncate focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none transition-all shadow-xs`}
                       value={searchTerm}
                       onChange={e => setSearchTerm(e.target.value)}
                     />
                     {searchTerm && (
                       <button
                         type="button"
                         onClick={() => setSearchTerm('')}
                         className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer`}
                         title="Clear search"
                       >
                         <X size={14} />
                       </button>
                     )}
                 </div>
                 
                 {/* Count Pill - Compact icon+number on mobile, expanded text on sm+ */}
                 <div className="h-10 sm:h-11 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 bg-slate-50 dark:bg-slate-800/90 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs shrink-0 select-none">
                    <VerifiedIcon size={15} className="text-emerald-500 shrink-0" />
                    <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      <span className="sm:hidden font-mono font-bold text-xs text-slate-700 dark:text-slate-200">{filteredUsers.length}</span>
                      <span className="hidden sm:inline">{t('registryCountBadge', { n: filteredUsers.length })}</span>
                    </span>
                 </div>
              </div>

              {/* Row 2 on mobile: Action Buttons (Equal 2-Column Grid on Mobile, Flex on Tablet/Desktop) */}
              <div className="grid grid-cols-2 sm:flex sm:flex-row items-center gap-2 sm:gap-2.5 lg:gap-3 shrink-0 w-full sm:w-auto">
                 {canWriteRoles && (
                    <Button 
                      variant="secondary" 
                      onClick={handleOpenAddRole} 
                      className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl sm:rounded-2xl text-indigo-600 dark:text-indigo-400 font-bold uppercase text-[10px] sm:text-xs tracking-wider border border-indigo-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700/80 transition-all flex items-center justify-center gap-1.5 shadow-xs active:scale-95 cursor-pointer"
                    >
                       <ListPlus size={15} className="shrink-0" /> 
                       <span className="truncate">{t('defineRolePreset')}</span>
                    </Button>
                 )}
                 {canWriteUsers && (
                    <Button 
                      onClick={handleOpenAdd} 
                      className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl sm:rounded-2xl shadow-sm sm:shadow-md shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase text-[10px] sm:text-xs tracking-wider transition-all active:scale-95 group flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                       <UserPlus size={15} className="group-hover:scale-110 transition-transform shrink-0" /> 
                       <span className="truncate">{t('registerPersonnel')}</span>
                    </Button>
                 )}
              </div>
           </div>

           <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                 <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                    <thead className="bg-gray-50/50 dark:bg-slate-700/30 text-gray-500 font-bold text-[10px] uppercase tracking-[0.2em]">
                       <tr>
                          <th className="px-8 py-6">{t('colIdentityRef')}</th>
                          <th className="px-6 py-6">{t('colSystemId')}</th>
                          <th className="px-6 py-6">{t('colRolePreset')}</th>
                          <th className="px-6 py-6 text-center">{t('colAccountStatus')}</th>
                          <th className={`px-6 py-6 ${isRTL ? 'text-left pl-10' : 'text-right pr-10'}`}>{t('colAdministrative')}</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                       {filteredUsers.map(user => (
                          <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-700/20 group transition-colors cursor-pointer" onClick={() => setViewingUser(user)}>
                             <td className="px-8 py-5">
                                <div className="flex items-center gap-4">
                                   <div className="w-12 h-12 rounded-[1.25rem] bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center font-black text-lg border-2 border-white dark:border-slate-800 shadow-sm shrink-0">
                                      {user.avatarUrl ? <img src={user.avatarUrl} className="w-full h-full object-cover rounded-[1.25rem]" alt="" /> : user.fullName[0]}
                                   </div>
                                   <div>
                                      <p className="font-black text-gray-900 dark:text-white leading-tight">{user.fullName}</p>
                                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{user.email}</p>
                                   </div>
                                </div>
                             </td>
                             <td className="px-6 py-5"><span className="text-[11px] font-mono font-black text-gray-500">@{user.username}</span></td>
                             <td className="px-6 py-5">
                                <div className="flex flex-col gap-1">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-100 dark:bg-slate-700 rounded-lg text-[10px] font-black text-gray-500 uppercase tracking-widest border border-gray-200 dark:border-slate-600 w-fit">
                                       <Shield size={12} className="text-indigo-500" /> {formatRoleName(user.role)}
                                    </span>
                                    {user.assignedFacultyId && (
                                        <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 px-1">
                                            {faculties.find(f => f.id === user.assignedFacultyId)?.name}
                                        </span>
                                    )}
                                    {user.assignedTranslatorId && (() => {
                                      const linkedTr = translators.find(trItem => trItem.id === user.assignedTranslatorId);
                                      return linkedTr ? (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-600 dark:text-teal-400 px-1">
                                          <Languages size={11} className="shrink-0" />
                                          <span>{getTranslatorDisplayName(linkedTr)} ({linkedTr.translatorCode})</span>
                                        </span>
                                      ) : null;
                                    })()}
                                </div>
                             </td>
                             <td className="px-6 py-5 text-center">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                   user.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800' : 
                                   user.status === 'Locked' ? 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:border-amber-800' : 
                                   'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-900/20 dark:border-rose-800'
                                }`}>
                                   {user.status === 'Active' ? <UserCheck size={10} /> : <Ban size={10} />}
                                   {formatStatus(user.status)}
                                </span>
                             </td>
                             <td className={`px-6 py-5 ${isRTL ? 'text-left pl-6' : 'text-right pr-6'}`} onClick={e => e.stopPropagation()}>
                                <div className={`flex ${isRTL ? 'justify-start' : 'justify-end'} gap-1 opacity-0 group-hover:opacity-100 transition-opacity`}>
                                   <button onClick={() => setViewingUser(user)} className="p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-xl transition-all" title={t('viewProfileTooltip')}>
                                      <Eye size={18}/>
                                   </button>
                                   {canUpdateUsers && (
                                      <>
                                         <button onClick={(e) => toggleUserLock(e, user)} className={`p-2.5 rounded-xl transition-all ${user.status === 'Locked' ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-amber-600 bg-amber-50 hover:bg-amber-100'}`} title={user.status === 'Locked' ? t('unlockAccountTooltip') : t('lockAccountTooltip')}>
                                            {user.status === 'Locked' ? <Unlock size={18}/> : <Lock size={18}/>}
                                         </button>
                                         <button onClick={(e) => handleOpenEdit(e, user)} className="p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-xl transition-all" title={t('editUserTooltip')}><Pencil size={18}/></button>
                                         <button onClick={(e) => handleDeleteUser(e, user)} className="p-2.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 rounded-xl transition-all" disabled={user.id === currentUser?.id} title={t('deleteUserTooltip')}><Trash2 size={18}/></button>
                                      </>
                                   )}
                                </div>
                             </td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>
      )}

      {/* ROLES & POWERS TAB */}
      {activeTab === 'roles' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4">
           {canWriteRoles && (
              <div className="bg-gray-50 dark:bg-slate-900/50 p-3 sm:p-4 rounded-2xl sm:rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-inner flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                 <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-white dark:bg-slate-800 rounded-xl sm:rounded-2xl border border-gray-100 dark:border-slate-700 shadow-sm flex items-center gap-2.5">
                    <ShieldCheck size={18} className="text-indigo-600 dark:text-indigo-400" />
                    <span className="text-[10px] font-black uppercase text-gray-500 dark:text-gray-400">
                      {roleDefinitions.length} {theme?.language === 'so' ? 'Xeerarka Nidaamka' : 'Configured System Roles'}
                    </span>
                 </div>
                 <Button onClick={handleOpenAddRole} className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl sm:rounded-2xl shadow-md sm:shadow-lg shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-wider transition-all active:scale-95 group flex items-center gap-2">
                    <ListPlus size={16} /> <span>{t('defineRolePreset')}</span>
                 </Button>
              </div>
           )}
           <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {roleDefinitions.map(role => {
                 const totalPerms = Object.values(role.capabilities).flat().length;
                 const accessibleModules = Object.keys(role.capabilities).filter(k => role.capabilities[k].length > 0).length;
                 return (
                    <div key={role.id} className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden flex flex-col h-full">
                       <div className="flex justify-between items-start mb-6">
                          <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform"><ShieldCheck size={28}/></div>
                          {role.isLocked && <Lock size={16} className="text-gray-400" />}
                       </div>
                       
                       <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
                         {formatRoleName(role.name)}
                       </h3>
                       <div className="flex gap-2 mb-6">
                          <span className="px-3 py-1 bg-gray-50 dark:bg-slate-900 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-500 border border-gray-100 dark:border-slate-700">
                            {t('modulesCountBadge', { n: accessibleModules })}
                          </span>
                          <span className="px-3 py-1 bg-gray-50 dark:bg-slate-900 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-500 border border-gray-100 dark:border-slate-700">
                            {t('actionsCountBadge', { n: totalPerms })}
                          </span>
                       </div>

                       <div className="mt-auto space-y-3">
                          <Button onClick={() => handleOpenEditRole(role)} variant="secondary" className="w-full justify-between h-12 rounded-xl text-xs font-black uppercase tracking-widest border border-gray-100 dark:border-slate-700 flex items-center">
                             <span>{t('configurePowersBtn')}</span> 
                             <ChevronRight size={14} className={isRTL ? 'rotate-180' : ''}/>
                          </Button>
                          {(canWriteRoles || canUpdateRoles) && (
                             <div className="flex gap-2">
                                {canWriteRoles && (
                                   <Button onClick={() => cloneRoleDefinition(role.id)} className="flex-1 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 hover:bg-indigo-100 border-none flex items-center justify-center" title={t('cloneRoleTooltip')}>
                                      <CloneIcon size={16}/>
                                   </Button>
                                )}
                                {!role.isLocked && canUpdateRoles && (
                                   <Button onClick={() => handleDeleteRole(role)} className="flex-1 h-12 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 hover:bg-rose-100 border-none flex items-center justify-center" title={t('deleteRoleTooltip')}>
                                      <Trash2 size={16}/>
                                   </Button>
                                )}
                             </div>
                          )}
                       </div>
                    </div>
                 );
              })}
           </div>
        </div>
      )}

      {/* HISTORY ACTIONS TAB */}
      {activeTab === 'history' && (
         <div className="space-y-6 animate-in slide-in-from-bottom-4">
            <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-inner flex flex-wrap items-center gap-4">
               <div className="relative flex-1 min-w-[300px] group">
                  <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors`} size={20} />
                  <input 
                    type="text" 
                    placeholder={t('searchLogsPlaceholder')} 
                    className={`w-full ${isRTL ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3.5 rounded-2xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm`}
                    value={historySearchTerm}
                    onChange={e => setHistorySearchTerm(e.target.value)}
                  />
               </div>
               <select className={`h-[52px] ${isRTL ? 'pr-4 pl-10' : 'pl-4 pr-10'} rounded-2xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-black uppercase tracking-widest text-gray-500 outline-none cursor-pointer`} value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
                  <option value="All">{t('allActionsFilter')}</option>
                  <option value="CREATE">{t('createsFilter')}</option>
                  <option value="UPDATE">{t('updatesFilter')}</option>
                  <option value="DELETE">{t('deletesFilter')}</option>
                  <option value="LOGIN">{t('loginsFilter')}</option>
               </select>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
               <div className="max-h-[600px] overflow-auto custom-scrollbar">
                  <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                     <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0 z-10 border-b dark:border-slate-700">
                        <tr>
                           <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colTimestamp')}</th>
                           <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colActor')}</th>
                           <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">{t('colActionType')}</th>
                           <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colTargetNode')}</th>
                           <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colDetails')}</th>
                           <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">{t('colStatus')}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                        {filteredHistory.map(log => {
                           const statusConfig = getStatusBadgeConfig(getLogStatus(log));
                           const StatusIcon = statusConfig.icon;
                           return (
                              <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/20 transition-colors cursor-pointer" onClick={() => setViewingLog(log)}>
                                 <td className="px-8 py-4 text-xs font-mono font-bold text-gray-500">{log.timestamp}</td>
                                 <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                       <UserIcon size={14} className="text-indigo-400" />
                                       <span className="text-sm font-bold text-gray-900 dark:text-white">{log.username}</span>
                                    </div>
                                 </td>
                                 <td className="px-6 py-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${getActionStyle(log.action)}`}>
                                       {formatActionName(log.action)}
                                    </span>
                                 </td>
                                 <td className="px-6 py-4 text-xs font-bold text-gray-600 dark:text-gray-300">{log.affectedNode || t('systemRootNode')}</td>
                                 <td className="px-6 py-4 text-xs font-medium text-gray-500 max-w-xs truncate" title={log.details}>{log.details}</td>
                                 <td className="px-6 py-4 text-center">
                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide border ${statusConfig.bg}`}>
                                       <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`}></span>
                                       <StatusIcon size={11} />
                                       <span>{statusConfig.label}</span>
                                    </span>
                                 </td>
                              </tr>
                           );
                        })}
                        {filteredHistory.length === 0 && (
                           <tr><td colSpan={6} className="py-20 text-center opacity-40"><History size={48} className="mx-auto mb-4 text-gray-300"/><p className="text-sm font-black uppercase">{t('noLogsFoundMsg')}</p></td></tr>
                        )}
                     </tbody>
                  </table>
               </div>
            </div>
         </div>
      )}

      {/* SECURITY AUDIT TAB */}
      {activeTab === 'audit' && (
         <div className="space-y-8 animate-in slide-in-from-right-4">
            {/* Top Interactive Metric Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
               {/* Total Logs */}
               <div 
                  onClick={() => { setAuditStatusFilter('All'); setAuditPage(1); }}
                  className={`p-6 rounded-[2rem] border transition-all cursor-pointer ${auditStatusFilter === 'All' ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20' : 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white border-gray-100 dark:border-slate-700 hover:border-indigo-300'}`}
               >
                  <div className="flex items-center justify-between mb-3">
                     <span className={`text-[10px] font-black uppercase tracking-widest ${auditStatusFilter === 'All' ? 'text-indigo-200' : 'text-gray-400'}`}>
                        {t('auditMetricsTotal')}
                     </span>
                     <div className={`p-2.5 rounded-xl ${auditStatusFilter === 'All' ? 'bg-white/10 text-white' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'}`}>
                        <Activity size={18} />
                     </div>
                  </div>
                  <div className="text-3xl font-black">{auditMetrics.total}</div>
                  <p className={`text-xs mt-1 font-medium ${auditStatusFilter === 'All' ? 'text-indigo-100' : 'text-gray-400'}`}>
                     {t('auditLiveMonitoring')}
                  </p>
               </div>

               {/* Success */}
               <div 
                  onClick={() => { setAuditStatusFilter(auditStatusFilter === 'Success' ? 'All' : 'Success'); setAuditPage(1); }}
                  className={`p-6 rounded-[2rem] border transition-all cursor-pointer ${auditStatusFilter === 'Success' ? 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white border-gray-100 dark:border-slate-700 hover:border-emerald-300'}`}
               >
                  <div className="flex items-center justify-between mb-3">
                     <span className={`text-[10px] font-black uppercase tracking-widest ${auditStatusFilter === 'Success' ? 'text-emerald-100' : 'text-gray-400'}`}>
                        {t('auditMetricsSuccess')}
                     </span>
                     <div className={`p-2.5 rounded-xl ${auditStatusFilter === 'Success' ? 'bg-white/10 text-white' : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'}`}>
                        <CheckCircle2 size={18} />
                     </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                     <span className="text-3xl font-black">{auditMetrics.success}</span>
                     <span className={`text-xs font-black px-2 py-0.5 rounded-full ${auditStatusFilter === 'Success' ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'}`}>
                        {auditMetrics.successRate}%
                     </span>
                  </div>
                  <p className={`text-xs mt-1 font-medium ${auditStatusFilter === 'Success' ? 'text-emerald-100' : 'text-gray-400'}`}>
                     Verified valid operations
                  </p>
               </div>

               {/* Warnings */}
               <div 
                  onClick={() => { setAuditStatusFilter(auditStatusFilter === 'Warning' ? 'All' : 'Warning'); setAuditPage(1); }}
                  className={`p-6 rounded-[2rem] border transition-all cursor-pointer ${auditStatusFilter === 'Warning' ? 'bg-amber-600 text-white border-amber-500 shadow-lg shadow-amber-500/20' : 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white border-gray-100 dark:border-slate-700 hover:border-amber-300'}`}
               >
                  <div className="flex items-center justify-between mb-3">
                     <span className={`text-[10px] font-black uppercase tracking-widest ${auditStatusFilter === 'Warning' ? 'text-amber-100' : 'text-gray-400'}`}>
                        {t('auditMetricsWarnings')}
                     </span>
                     <div className={`p-2.5 rounded-xl ${auditStatusFilter === 'Warning' ? 'bg-white/10 text-white' : 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'}`}>
                        <AlertTriangle size={18} />
                     </div>
                  </div>
                  <div className="text-3xl font-black">{auditMetrics.warning}</div>
                  <p className={`text-xs mt-1 font-medium ${auditStatusFilter === 'Warning' ? 'text-amber-100' : 'text-gray-400'}`}>
                     Locks & privilege changes
                  </p>
               </div>

               {/* Flagged / Incidents */}
               <div 
                  onClick={() => { setAuditStatusFilter(auditStatusFilter === 'Flagged' ? 'All' : 'Flagged'); setAuditPage(1); }}
                  className={`p-6 rounded-[2rem] border transition-all cursor-pointer ${auditStatusFilter === 'Flagged' ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-500/20' : 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white border-gray-100 dark:border-slate-700 hover:border-rose-300'}`}
               >
                  <div className="flex items-center justify-between mb-3">
                     <span className={`text-[10px] font-black uppercase tracking-widest ${auditStatusFilter === 'Flagged' ? 'text-rose-100' : 'text-gray-400'}`}>
                        {t('auditMetricsFlagged')}
                     </span>
                     <div className={`p-2.5 rounded-xl ${auditStatusFilter === 'Flagged' ? 'bg-white/10 text-white' : 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'}`}>
                        <ShieldAlert size={18} />
                     </div>
                  </div>
                  <div className="text-3xl font-black">{auditMetrics.flagged + auditMetrics.failed}</div>
                  <p className={`text-xs mt-1 font-medium ${auditStatusFilter === 'Flagged' ? 'text-rose-100' : 'text-gray-400'}`}>
                     High risk & deletes
                  </p>
               </div>
            </div>

            {/* High Priority Critical Strip (if any exist) */}
            {securityLogs.length > 0 && (
               <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-[2rem] border border-indigo-900/50 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                     <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-500/20 border border-rose-500/30 rounded-xl text-rose-400">
                           <AlertCircle size={20} />
                        </div>
                        <div>
                           <h4 className="text-sm font-black tracking-wide flex items-center gap-2">
                              {t('highPriorityEventsHeader')}
                              <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-black">{securityLogs.length}</span>
                           </h4>
                           <p className="text-xs text-slate-400">{t('securityConsoleDesc')}</p>
                        </div>
                     </div>
                     <div className="flex items-center gap-3">
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5">
                           <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                           {t('monitoringActiveBadge')}
                        </span>
                     </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                     {securityLogs.slice(0, 3).map(log => {
                        const statusConfig = getStatusBadgeConfig(getLogStatus(log));
                        const StatusIcon = statusConfig.icon;
                        return (
                           <div 
                              key={log.id} 
                              onClick={() => setViewingLog(log)}
                              className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer flex items-start gap-3 group"
                           >
                              <div className="p-2 rounded-xl bg-slate-800 text-slate-300 group-hover:text-white shrink-0 mt-0.5">
                                 <StatusIcon size={16} />
                              </div>
                              <div className="min-w-0 flex-1">
                                 <div className="flex items-center justify-between gap-2 mb-1">
                                    <span className="text-xs font-bold text-white truncate">@{log.username}</span>
                                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{log.timestamp}</span>
                                 </div>
                                 <p className="text-xs text-slate-300 line-clamp-1">{log.details}</p>
                              </div>
                           </div>
                        );
                     })}
                  </div>
               </div>
            )}

            {/* Main Search & Multi-Filter Control Console */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm space-y-4">
               <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                  {/* Search Input */}
                  <div className="relative flex-1 group">
                     <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors`} size={20} />
                     <input 
                        type="text" 
                        placeholder={t('searchAuditLogsPlaceholder')} 
                        className={`w-full ${isRTL ? 'pr-12 pl-10' : 'pl-12 pr-10'} py-3.5 rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/50 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all`}
                        value={auditSearchTerm}
                        onChange={e => { setAuditSearchTerm(e.target.value); setAuditPage(1); }}
                     />
                     {auditSearchTerm && (
                        <button 
                           onClick={() => setAuditSearchTerm('')}
                           className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200`}
                        >
                           <XCircle size={16} />
                        </button>
                     )}
                  </div>

                  {/* Actions Right */}
                  <div className="flex flex-wrap items-center gap-3">
                     {/* Export CSV */}
                     <button
                        onClick={handleExportCsv}
                        className="px-5 py-3.5 rounded-2xl bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-sm active:scale-95"
                        title={t('exportAuditCsvBtn')}
                     >
                        <FileDown size={16} className="text-indigo-500" />
                        <span>{t('exportAuditCsvBtn')}</span>
                     </button>

                     {/* Reset Filters (conditional) */}
                     {(auditSearchTerm || auditStatusFilter !== 'All' || auditActionFilter !== 'All' || auditEntityFilter !== 'All' || auditTimeRange !== 'all') && (
                        <button
                           onClick={handleResetAuditFilters}
                           className="px-4 py-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all"
                        >
                           <RotateCcw size={14} />
                           <span>{t('clearAuditFilters')}</span>
                        </button>
                     )}
                  </div>
               </div>

               {/* Filter Dropdown Bar */}
               <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-gray-100 dark:border-slate-700/60">
                  {/* Status Filter */}
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1">
                        <Filter size={10} /> {t('auditStatusFilter')}
                     </label>
                     <select 
                        value={auditStatusFilter} 
                        onChange={e => { setAuditStatusFilter(e.target.value as any); setAuditPage(1); }}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-gray-200 outline-none cursor-pointer focus:border-indigo-500"
                     >
                        <option value="All">{t('allStatuses')}</option>
                        <option value="Success">● {t('statusSuccess')}</option>
                        <option value="Warning">● {t('statusWarning')}</option>
                        <option value="Failed">● {t('statusFailed')}</option>
                        <option value="Flagged">● {t('statusFlagged')}</option>
                     </select>
                  </div>

                  {/* Action Category Filter */}
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1">
                        <Activity size={10} /> {t('auditActionFilter')}
                     </label>
                     <select 
                        value={auditActionFilter} 
                        onChange={e => { setAuditActionFilter(e.target.value); setAuditPage(1); }}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-gray-200 outline-none cursor-pointer focus:border-indigo-500"
                     >
                        <option value="All">{t('allActionsFilter')}</option>
                        <option value="CREATE">{t('createsFilter')} (CREATE)</option>
                        <option value="UPDATE">{t('updatesFilter')} (UPDATE)</option>
                        <option value="DELETE">{t('deletesFilter')} (DELETE)</option>
                        <option value="LOGIN">{t('loginsFilter')} (LOGIN)</option>
                        <option value="LOGOUT">LOGOUT</option>
                        <option value="PERMISSION_CHANGE">PERMISSION_CHANGE</option>
                        <option value="SECURITY_EVENT">SECURITY_EVENT</option>
                        <option value="ACCOUNT_LOCK">ACCOUNT_LOCK</option>
                     </select>
                  </div>

                  {/* Module / Entity Filter */}
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1">
                        <Building2 size={10} /> {t('auditEntityFilter')}
                     </label>
                     <select 
                        value={auditEntityFilter} 
                        onChange={e => { setAuditEntityFilter(e.target.value); setAuditPage(1); }}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-gray-200 outline-none cursor-pointer focus:border-indigo-500"
                     >
                        <option value="All">{t('allModules')}</option>
                        {uniqueEntities.map(ent => (
                           <option key={ent} value={ent}>{ent}</option>
                        ))}
                     </select>
                  </div>

                  {/* Time Range Filter */}
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1">
                        <Calendar size={10} /> Time Horizon
                     </label>
                     <select 
                        value={auditTimeRange} 
                        onChange={e => { setAuditTimeRange(e.target.value as any); setAuditPage(1); }}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-gray-200 outline-none cursor-pointer focus:border-indigo-500"
                     >
                        <option value="all">All Time</option>
                        <option value="today">Today (24h)</option>
                        <option value="week">Past 7 Days</option>
                        <option value="month">Past 30 Days</option>
                     </select>
                  </div>

                  {/* Sort Direction Toggle */}
                  <div className="space-y-1">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1">
                        <ArrowUpDown size={10} /> Sorting
                     </label>
                     <button
                        onClick={() => setAuditSortDirection(prev => prev === 'desc' ? 'asc' : 'desc')}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-gray-200 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                     >
                        <span>{auditSortDirection === 'desc' ? 'Newest First' : 'Oldest First'}</span>
                        <ArrowUpDown size={14} className="text-gray-400" />
                     </button>
                  </div>
               </div>
            </div>

            {/* Searchable Audit Log Table Container */}
            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
               {/* Table Header Summary */}
               <div className="px-8 py-5 border-b dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                     <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400">
                        <History size={18} />
                     </div>
                     <div>
                        <h4 className="text-xs font-black uppercase tracking-widest text-gray-800 dark:text-white">
                           {t('auditLiveMonitoring')}
                        </h4>
                        <p className="text-[11px] font-bold text-gray-400">
                           {t('auditShowingCount', { shown: filteredAuditLogs.length, total: auditLogs.length })}
                        </p>
                     </div>
                  </div>

                  {/* Page Size Selector */}
                  <div className="flex items-center gap-2">
                     <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Rows:</span>
                     <select
                        value={auditPageSize}
                        onChange={e => { setAuditPageSize(Number(e.target.value)); setAuditPage(1); }}
                        className="h-8 px-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-gray-300 outline-none"
                     >
                        <option value={10}>10</option>
                        <option value={15}>15</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                     </select>
                  </div>
               </div>

               {/* Table Body */}
               <div className="overflow-x-auto">
                  <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                     <thead className="bg-gray-50/50 dark:bg-slate-900/30 border-b dark:border-slate-700">
                        <tr>
                           <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colTimestamp')}</th>
                           <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colActor')}</th>
                           <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colActionType')}</th>
                           <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colUserAction')}</th>
                           <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">{t('colStatus')}</th>
                           <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colIpDevice')}</th>
                           <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Inspect</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                        {paginatedAuditLogs.map(log => {
                           const status = getLogStatus(log);
                           const statusConfig = getStatusBadgeConfig(status);
                           const StatusIcon = statusConfig.icon;
                           const ActionIcon = getActionIcon(log.action);

                           return (
                              <tr 
                                 key={log.id} 
                                 className="hover:bg-slate-50/80 dark:hover:bg-slate-700/20 transition-colors cursor-pointer group"
                                 onClick={() => setViewingLog(log)}
                              >
                                 {/* Timestamp */}
                                 <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                       <Clock size={13} className="text-gray-400 group-hover:text-indigo-500 transition-colors" />
                                       <span className="text-xs font-mono font-bold text-gray-600 dark:text-gray-300">
                                          {log.timestamp}
                                       </span>
                                    </div>
                                 </td>

                                 {/* Actor */}
                                 <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center gap-2.5">
                                       <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                                          {(log.username || 'U').slice(0, 2).toUpperCase()}
                                       </div>
                                       <div>
                                          <p className="text-sm font-bold text-gray-900 dark:text-white leading-tight">
                                             {log.username}
                                          </p>
                                          <p className="text-[10px] font-mono text-gray-400">
                                             {log.userId === 'SYSTEM_GUEST' || log.userId === 'ANONYMOUS' ? 'System Guest' : log.userId.slice(0, 10)}
                                          </p>
                                       </div>
                                    </div>
                                 </td>

                                 {/* Action Type & Module */}
                                 <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex flex-col items-start gap-1">
                                       <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${getActionStyle(log.action)}`}>
                                          <ActionIcon size={11} />
                                          {formatActionName(log.action)}
                                       </span>
                                       {log.entity && (
                                          <span className="text-[10px] font-bold text-gray-400 px-1">
                                             {log.entity}
                                          </span>
                                       )}
                                    </div>
                                 </td>

                                 {/* User Action Details & Subsystem Node */}
                                 <td className="px-6 py-4 max-w-md">
                                    <p className="text-xs font-bold text-gray-800 dark:text-gray-200 line-clamp-2" title={log.details}>
                                       {log.details}
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-1 text-[10px] font-mono text-indigo-600/70 dark:text-indigo-400/70">
                                       <Terminal size={11} />
                                       <span>{log.affectedNode || t('systemRootNode')}</span>
                                    </div>
                                 </td>

                                 {/* Status Indicator */}
                                 <td className="px-6 py-4 whitespace-nowrap text-center">
                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide border shadow-sm ${statusConfig.bg}`}>
                                       <span className={`w-2 h-2 rounded-full ${statusConfig.dot}`}></span>
                                       <StatusIcon size={13} />
                                       <span>{statusConfig.label}</span>
                                    </span>
                                 </td>

                                 {/* IP & Device */}
                                 <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="space-y-1">
                                       <div className="text-xs font-mono font-bold text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                                          <span className="text-[10px] font-sans font-bold text-gray-400">IP:</span>
                                          <span>{log.ipAddress || '127.0.0.1'}</span>
                                       </div>
                                       <div className="text-[11px] font-mono font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                                          <span className="text-[9px] font-sans font-bold text-gray-400">MAC:</span>
                                          <span>{resolveDeviceMacForLog(log, undefined, currentUser?.id, currentUser?.username)}</span>
                                       </div>
                                       <div className="flex items-center gap-1 text-[10px] text-gray-400">
                                          {log.device?.toLowerCase().includes('mobile') ? <Smartphone size={11} /> : <Laptop size={11} />}
                                          <span>{log.device || 'Desktop'}</span>
                                       </div>
                                    </div>
                                 </td>

                                 {/* Inspect */}
                                 <td className="px-6 py-4 whitespace-nowrap text-center" onClick={e => e.stopPropagation()}>
                                    <button
                                       onClick={() => setViewingLog(log)}
                                       className="p-2 rounded-xl text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all"
                                       title="Inspect Log"
                                    >
                                       <Eye size={16} />
                                    </button>
                                 </td>
                              </tr>
                           );
                        })}

                        {paginatedAuditLogs.length === 0 && (
                           <tr>
                              <td colSpan={7} className="py-20 text-center">
                                 <div className="max-w-sm mx-auto space-y-3">
                                    <div className="p-4 bg-gray-100 dark:bg-slate-700/50 rounded-full w-16 h-16 mx-auto flex items-center justify-center text-gray-400">
                                       <FileSearch size={28} />
                                    </div>
                                    <h5 className="text-sm font-black uppercase text-gray-700 dark:text-gray-200">
                                       {t('noLogsFoundMsg')}
                                    </h5>
                                    <p className="text-xs text-gray-400">
                                       Try adjusting your search criteria, status filters, or time horizon.
                                    </p>
                                    <button
                                       onClick={handleResetAuditFilters}
                                       className="px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs font-black uppercase"
                                    >
                                       {t('clearAuditFilters')}
                                    </button>
                                 </div>
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>

               {/* Pagination Controls */}
               {totalAuditPages > 1 && (
                  <div className="px-8 py-5 border-t dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 flex flex-wrap items-center justify-between gap-4">
                     <div className="text-xs font-bold text-gray-400">
                        Page {auditPage} of {totalAuditPages} ({filteredAuditLogs.length} total entries)
                     </div>
                     <div className="flex items-center gap-1.5">
                        <button
                           disabled={auditPage === 1}
                           onClick={() => setAuditPage(prev => Math.max(1, prev - 1))}
                           className="p-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition-colors"
                        >
                           <ChevronLeft size={16} />
                        </button>

                        {Array.from({ length: Math.min(5, totalAuditPages) }, (_, i) => {
                           let pageNum = i + 1;
                           if (totalAuditPages > 5) {
                              if (auditPage > 3) {
                                 pageNum = auditPage - 2 + i;
                                 if (pageNum > totalAuditPages) pageNum = totalAuditPages - (4 - i);
                              }
                           }
                           return (
                              <button
                                 key={pageNum}
                                 onClick={() => setAuditPage(pageNum)}
                                 className={`w-9 h-9 rounded-xl text-xs font-black transition-all ${auditPage === pageNum ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
                              >
                                 {pageNum}
                              </button>
                           );
                        })}

                        <button
                           disabled={auditPage === totalAuditPages}
                           onClick={() => setAuditPage(prev => Math.min(totalAuditPages, prev + 1))}
                           className="p-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition-colors"
                        >
                           <ChevronRight size={16} />
                        </button>
                     </div>
                  </div>
               )}
            </div>
         </div>
      )}

      {/* USER REGISTRY MODAL (Portaled over Header & Sidebar) */}
      {isModalOpen && typeof document !== 'undefined' && createPortal((() => {
        const displayName = (formData.fullName || '').trim() || tr('New System User', 'Isticmaale Cusub', 'مستخدم جديد', 'አዲስ ተጠቃሚ');
        const previewAvatar = (formData.avatarUrl || '').trim() || getInitialsAvatar(displayName);
        const currentRoleLabel = formatRoleName(formData.role || 'Triage Officer');
        const currentStatusLabel = formatStatus(formData.status || 'Active');

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={closeUserModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="user-registry-modal-title"
              className={`bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden ${isRTL ? 'text-right' : 'text-left'}`}
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Header */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-slate-800 border border-white/15 overflow-hidden shrink-0 shadow-md">
                    <img
                      src={previewAvatar}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span className="font-mono font-semibold text-indigo-300">
                        {editingUser ? `@${editingUser.username}` : (formData.username ? `@${formData.username}` : tr('New Credential', 'Aqoonsi Cusub', 'حساب جديد', 'አዲስ መለያ'))}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[180px]">{currentRoleLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className={
                        (formData.status || 'Active') === 'Active' ? 'text-emerald-300 font-semibold' :
                        formData.status === 'Locked' ? 'text-amber-300 font-semibold' :
                        'text-rose-300 font-semibold'
                      }>
                        {currentStatusLabel}
                      </span>
                    </div>
                    <h3
                      id="user-registry-modal-title"
                      className="text-base sm:text-xl font-bold text-white tracking-tight truncate mt-0.5"
                    >
                      {editingUser ? t('modifyUserModalTitle') : t('registerUserModalTitle')}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {displayName}
                      {formData.email ? ` · ${formData.email}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeUserModal}
                  aria-label={t('closeBtn') || 'Close'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                  {/* HR Employee Quick-Select Dropdown */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          <UserCheck size={15} />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {tr(
                              'Select Employee from HR Registry',
                              'Ka Soo Dooro Shaqaalaha HR-ka',
                              'اختر موظفاً من سجل الموارد البشرية',
                              'ከHR ሰራተኞች መዝገብ ይምረጡ'
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tr(
                              'Choose an HR employee to auto-fill full name, username, email, photo, and suggested role.',
                              'Si fudud uga soo dooro shaqaalaha ku diiwaangashan HR-ka si xogta user-ka si toos ah loogu buuxiyo.',
                              'اختر موظفاً من سجل HR لتعبئة الاسم الكامل واسم المستخدم والبريد والصورة والدور تلقائياً.',
                              'ሙሉ ስም፣ የተጠቃሚ ስም፣ ኢሜይል፣ ፎቶ እና ሚና በራስ-ሰር ለመሙላት የHR ሰራተኛ ይምረጡ።'
                            )}
                          </p>
                        </div>
                      </div>
                      {selectedHrEmployeeId && (
                        <button
                          type="button"
                          onClick={() => setSelectedHrEmployeeId('')}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white underline cursor-pointer"
                        >
                          {tr('Clear selection', 'Ka saar doorashada', 'مسح الاختيار', 'ምርጫን አጽዳ')}
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <select
                        value={selectedHrEmployeeId}
                        onChange={e => handleSelectHrEmployee(e.target.value)}
                        aria-label={tr('Select Employee from HR Registry', 'Ka Soo Dooro Shaqaalaha HR-ka', 'اختر موظفاً من سجل الموارد البشرية', 'ከHR ሰራተኞች ይምረጡ')}
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                      >
                        <option value="">
                          {sortedHrEmployees.length > 0
                            ? tr(
                                '-- Select an HR employee (or enter user details manually below) --',
                                '-- Ka dooro shaqaalaha HR-ka (ama gacanta ku qor hoos) --',
                                '-- اختر موظفاً من HR (أو أدخل البيانات يدوياً أدناه) --',
                                '-- ከHR ሰራተኛ ይምረጡ (ወይም ከታች በእጅ ያስገቡ) --'
                              )
                            : tr(
                                'No employees registered on HR page yet',
                                'Weli shaqaale lagama diiwaangelin bogga HR-ka',
                                'لا يوجد موظفون مسجلون في الموارد البشرية بعد',
                                'በHR ገጽ ላይ የተመዘገበ ሰራተኛ የለም'
                              )}
                        </option>
                        {sortedHrEmployees.map(emp => {
                          const empFullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email;
                          const roleLabel = emp.subject || emp.program || emp.faculty || 'Staff';
                          const alreadyUser = isEmployeeAlreadyUser(emp);
                          const statusTag = emp.status === 'On Leave'
                            ? tr('On Leave', 'Fasax', 'إجازة', 'በፈቃድ')
                            : emp.status === 'Terminated'
                              ? tr('Terminated', 'Ka Tagay', 'منتهي', 'የተቋረጠ')
                              : tr('Active', 'Shaqeeya', 'نشط', 'ንቁ');
                          return (
                            <option key={emp.id} value={emp.id}>
                              {empFullName} — {roleLabel} ({statusTag}){alreadyUser ? ` • [${tr('Has Account', 'Akoon Leh', 'لديه حساب', 'መለያ አለው')}]` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {selectedHrEmployee && (
                      <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={selectedHrEmployee.avatarUrl || getInitialsAvatar(`${selectedHrEmployee.firstName} ${selectedHrEmployee.lastName}`)}
                            alt={`${selectedHrEmployee.firstName} ${selectedHrEmployee.lastName}`}
                            className="w-8 h-8 rounded-lg object-cover border border-indigo-200 dark:border-indigo-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">
                              {selectedHrEmployee.firstName} {selectedHrEmployee.lastName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {selectedHrEmployee.subject || selectedHrEmployee.program} · {selectedHrEmployee.email}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <Check size={13} />
                          <span>{tr('Auto-filled from HR', 'Xogta HR waa la soo buuxiyay', 'تمت التعبئة من HR', 'ከHR ተሞልቷል')}</span>
                        </span>
                      </div>
                    )}
                  </section>

                  {/* Section 1: User Profile Photo & Account Identity */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Camera size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '1. User Profile Photo & Identity',
                          '1. Sawirka Profile-ka & Aqoonsiga Isticmaalaha',
                          '1. الصورة الشخصية وهوية المستخدم',
                          '1. የተጠቃሚ መገለጫ ፎቶ እና ማንነት'
                        )}
                      </h4>
                    </div>

                    {/* Profile Photo Dropzone & URL Uploader */}
                    <div
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) processUserPhotoFile(file);
                      }}
                      className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-4 transition-colors hover:border-indigo-400 dark:hover:border-indigo-600"
                    >
                      <input
                        ref={userAvatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                        onChange={handlePhotoUpload}
                        disabled={isPhotoUploading}
                        className="hidden"
                      />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3.5 shrink-0">
                          <div className="relative w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs shrink-0">
                            <img
                              src={previewAvatar}
                              alt={displayName}
                              className="w-full h-full object-cover"
                            />
                            {isPhotoUploading && (
                              <div className="absolute inset-0 bg-slate-900/70 flex items-center justify-center text-white">
                                <Loader2 size={18} className="animate-spin" />
                              </div>
                            )}
                          </div>
                          <div className="sm:hidden">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {tr('User Profile Photo', 'Sawirka Profile-ka Isticmaalaha', 'الصورة الشخصية للمستخدم', 'የተጠቃሚ መገለጫ ፎቶ')}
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
                                {tr('User Profile Photo', 'Sawirka Profile-ka Isticmaalaha', 'الصورة الشخصية للمستخدم', 'የተጠቃሚ መገለጫ ፎቶ')}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {tr(
                                  'Drag & drop or upload PNG, JPG, WEBP, SVG (max 5MB), or paste an image URL.',
                                  'Soo jiid ama dooro sawirka isticmaalaha (PNG, JPG, WEBP, SVG — ugu badnaan 5MB) ama geli URL.',
                                  'اسحب وأفلت أو ارفع صورة (PNG أو JPG أو WEBP أو SVG بحد أقصى 5 ميجابايت) أو الصق رابطاً.',
                                  'ምስል ይጎትቱ ወይም ይምረጡ (PNG, JPG, WEBP, SVG — ከ5MB ያልበለጠ) ወይም URL ያስገቡ።'
                                )}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isPhotoUploading}
                                onClick={() => userAvatarInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                              >
                                <Upload size={14} />
                                <span>
                                  {formData.avatarUrl
                                    ? tr('Change Photo', 'Beddel Sawirka', 'تغيير الصورة', 'ፎቶ ቀይር')
                                    : tr('Upload Photo', 'Soo Geli Sawir', 'رفع صورة', 'ፎቶ ስቀል')}
                                </span>
                              </button>
                              {formData.avatarUrl && (
                                <button
                                  type="button"
                                  onClick={handleRemovePhoto}
                                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Trash2 size={13} />
                                  <span>{tr('Remove', 'Ka Saar', 'حذف', 'አስወግድ')}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="relative">
                            <ImageIcon size={14} className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                            <input
                              type="text"
                              value={(formData.avatarUrl || '').startsWith('data:') ? '' : (formData.avatarUrl || '')}
                              onChange={e => {
                                setPhotoError(null);
                                setFormData(prev => ({ ...prev, avatarUrl: e.target.value }));
                              }}
                              placeholder={
                                (formData.avatarUrl || '').startsWith('data:')
                                  ? tr('Uploaded photo ready ✓ (paste URL to replace)', 'Sawirka isticmaalaha waa la soo geliyay ✓', 'تم رفع الصورة ✓ (الصق رابطاً للاستبدال)', 'ፎቶው ተሰቅሏል ✓ (ለመተካት URL ያስገቡ)')
                                  : tr('Optional: paste image URL (https://...)', 'Ama halkan ku dheji URL-ka sawirka (https://...)', 'اختياري: الصق رابط الصورة (https://...)', 'አማራጭ፡ የምስል URL ያስገቡ (https://...)')
                              }
                              className={`w-full min-h-[38px] ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                            />
                          </div>

                          {photoError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                              <AlertCircle size={13} className="shrink-0" />
                              <span>{photoError}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('fullNameInputLabel')} *
                        </label>
                        <div className="relative">
                          <UserIcon size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type="text"
                            required
                            value={formData.fullName || ''}
                            onChange={e => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                            placeholder={t('fullNamePlaceholder')}
                            className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'} py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('systemUsernameInputLabel')} *
                        </label>
                        <div className="relative">
                          <span className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 font-mono text-sm font-semibold pointer-events-none`}>@</span>
                          <input
                            type="text"
                            required
                            dir="ltr"
                            value={formData.username || ''}
                            onChange={e => setFormData(prev => ({ ...prev, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') }))}
                            placeholder={t('systemUsernamePlaceholder')}
                            className={`w-full min-h-[42px] ${isRTL ? 'pr-9 pl-3.5 text-right' : 'pl-9 pr-3.5'} py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Authentication & Contact Credentials */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Key size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '2. Authentication & Contact Credentials',
                          '2. Xiriirka & Aqoonsiga Galitaanka (Credentials)',
                          '2. بيانات الاتصال والتحقق الأمني',
                          '2. የመገኛ አድራሻ እና የመግቢያ መረጃ'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('institutionalEmailInputLabel')} *
                        </label>
                        <div className="relative">
                          <Mail size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type="email"
                            required
                            value={formData.email || ''}
                            onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            placeholder={t('institutionalEmailPlaceholder')}
                            className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'} py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {t('secretPassphraseInputLabel')} *
                          </label>
                          <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold">SHA-256</span>
                        </div>
                        <div className="relative">
                          <Key size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={formData.password || ''}
                            onChange={e => setFormData(prev => ({ ...prev, password: e.target.value }))}
                            className={`w-full min-h-[42px] px-10 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer rounded-lg`}
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Role Assignment, Account Status & Jurisdiction */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Shield size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '3. Role Permissions, Status & Jurisdiction',
                          '3. Doorka, Xaaladda & Waaxda Shaqada',
                          '3. الصلاحيات والحالة الوظيفية والنطاق الإداري',
                          '3. ሚና፣ የመለያ ሁኔታ እና የክፍል ኃላፊነት'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('roleAssignmentInputLabel')} *
                        </label>
                        <select
                          value={formData.role || ''}
                          onChange={e => {
                            const nextRole = e.target.value as SystemUser['role'];
                            setFormData(prev => {
                              let autoMatchedTranslatorId = prev.assignedTranslatorId || '';
                              if (isInterpreterRole(nextRole) && !autoMatchedTranslatorId) {
                                const emailLower = (prev.email || '').trim().toLowerCase();
                                const nameLower = (prev.fullName || '').trim().toLowerCase();
                                const match = sortedTranslators.find(trItem =>
                                  (selectedHrEmployeeId && trItem.hrEmployeeId === selectedHrEmployeeId) ||
                                  (emailLower && (trItem.email || '').trim().toLowerCase() === emailLower) ||
                                  (nameLower && getTranslatorDisplayName(trItem).toLowerCase() === nameLower)
                                );
                                if (match) autoMatchedTranslatorId = match.id;
                              }
                              return {
                                ...prev,
                                role: nextRole,
                                assignedFacultyId: '',
                                assignedTranslatorId: isInterpreterRole(nextRole) ? autoMatchedTranslatorId : ''
                              };
                            });
                          }}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {roleDefinitions.map(r => (
                            <option key={r.id || r.name} value={r.name}>
                              {formatRoleName(r.name)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('accountRegistryStatusInputLabel')} *
                        </label>
                        <select
                          value={formData.status || 'Active'}
                          onChange={e => setFormData(prev => ({ ...prev, status: e.target.value as SystemUser['status'] }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Active">{t('statusActiveOperationalOption')}</option>
                          <option value="Locked">{t('statusLockedSuspendedOption')}</option>
                          <option value="Disabled">{t('statusDisabledExpungedOption')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('assignedFacultyJurisdictionHeader')}
                        </label>
                        <select
                          value={formData.assignedFacultyId || ''}
                          onChange={e => setFormData(prev => ({ ...prev, assignedFacultyId: e.target.value }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">{t('selectFacultyOptionPrompt')}</option>
                          {faculties.map(f => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {isInterpreterRole(formData.role) && (
                      <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/30 p-3.5 sm:p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                              <Languages size={15} />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-900 dark:text-white">
                                {tr(
                                  'Assign Registered Interpreter *',
                                  'Dooro Turjubaanka Ku Diiwaangashan *',
                                  'اختر المترجم الطبي المسجل *',
                                  'የተመዘገበ አስተርጓሚ ይምረጡ *'
                                )}
                              </label>
                              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                {tr(
                                  'On the Patients page, this user will ONLY see patients assigned to the selected interpreter.',
                                  'Bogga Bukaannada (Patients), user-kan wuxuu arki karaa KALIYA bukaannada lagu assign gareeyay turjubaanka la doortay.',
                                  'في صفحة المرضى، سيتمكن هذا المستخدم فقط من رؤية المرضى المخصصين للمترجم المحدد.',
                                  'በታካሚዎች ገጽ ላይ ይህ ተጠቃሚ ለተመረጠው አስተርጓሚ የተመደቡ ታካሚዎችን ብቻ ማየት ይችላል።'
                                )}
                              </p>
                            </div>
                          </div>
                        </div>

                        {sortedTranslators.length > 0 ? (
                          <select
                            required={sortedTranslators.length > 0}
                            value={formData.assignedTranslatorId || ''}
                            onChange={e => {
                              const selectedId = e.target.value;
                              const chosenTranslator = sortedTranslators.find(trItem => trItem.id === selectedId);
                              setFormData(prev => ({
                                ...prev,
                                assignedTranslatorId: selectedId,
                                fullName: prev.fullName?.trim() ? prev.fullName : (chosenTranslator ? getTranslatorDisplayName(chosenTranslator) : prev.fullName),
                                email: prev.email?.trim() ? prev.email : (chosenTranslator?.email || prev.email),
                                avatarUrl: prev.avatarUrl?.trim() ? prev.avatarUrl : (chosenTranslator?.avatarUrl || prev.avatarUrl)
                              }));
                            }}
                            aria-label={tr(
                              'Assign Registered Interpreter',
                              'Dooro Turjubaanka Ku Diiwaangashan',
                              'اختر المترجم الطبي المسجل',
                              'የተመዘገበ አስተርጓሚ ይምረጡ'
                            )}
                            className="w-full min-h-[42px] px-3.5 py-2 text-sm font-medium rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                          >
                            <option value="">
                              {tr(
                                '-- Select Registered Interpreter --',
                                '-- Dooro Turjubaanka la rabo --',
                                '-- اختر المترجم المسجل --',
                                '-- የተመዘገበ አስተርጓሚ ይምረጡ --'
                              )}
                            </option>
                            {sortedTranslators.map(trItem => (
                              <option key={trItem.id} value={trItem.id}>
                                {trItem.translatorCode} · {getTranslatorDisplayName(trItem)} ({(trItem.languagePairs || []).join(', ') || 'Multi-language'}) — {trItem.status}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2">
                            <AlertTriangle size={14} className="shrink-0" />
                            <span>
                              {tr(
                                'No interpreters are registered yet. Register an interpreter under Medical Interpreters first.',
                                'Weli turjubaan lagama diiwaangelin qaybta Medical Interpreters.',
                                'لا يوجد مترجمون مسجلون بعد. يرجى تسجيل مترجم أولاً.',
                                'እስካሁን የተመዘገበ አስተርጓሚ የለም። በመጀመሪያ አስተርጓሚ ይመዝግቡ።'
                              )}
                            </span>
                          </div>
                        )}

                        {selectedLinkedTranslator && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-900 border border-teal-200/80 dark:border-teal-800/60 px-3 py-2 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={selectedLinkedTranslator.avatarUrl || getInitialsAvatar(getTranslatorDisplayName(selectedLinkedTranslator))}
                                alt={getTranslatorDisplayName(selectedLinkedTranslator)}
                                className="w-7 h-7 rounded-lg object-cover border border-teal-200 dark:border-teal-800 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white truncate">
                                  {getTranslatorDisplayName(selectedLinkedTranslator)} · <span className="font-mono text-teal-600 dark:text-teal-400">{selectedLinkedTranslator.translatorCode}</span>
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {(selectedLinkedTranslator.languagePairs || []).join(' • ') || 'Certified Interpreter'}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                              <Check size={13} />
                              <span>{tr('Interpreter Linked', 'Turjubaan Waa La Xiray', 'تم ربط المترجم', 'አስተርጓሚው ተገናኝቷል')}</span>
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                      <ShieldCheck size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        {tr(
                          'All credential modifications and privilege assignments are logged in immutable Security Audit records.',
                          'Dhammaan wax-ka-beddelka xogta isticmaalaha waxaa lagu diiwaangeliyaa History Actions si waafaqsan amniga & PHI.',
                          'يتم تسجيل جميع تعديلات بيانات الاعتماد والصلاحيات في سجلات التدقيق الأمني غير القابلة للتعديل.',
                          'ሁሉም የመለያ ማሻሻያዎች እና የፈቃድ ለውጦች በማይለወጥ የደህንነት ኦዲት መዝገብ ውስጥ ይመዘገባሉ።'
                        )}
                      </p>
                    </div>
                  </section>
                </div>

                {/* Sticky Modal Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    {tr('* Required user registry fields', '* Meelaha xiddigta leh waa khasab', '* الحقول المحددة مطلوبة', '* ኮከብ ያላቸው መስኮች አስፈላጊ ናቸው')}
                  </span>
                  <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={closeUserModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {t('abortBtnLabel')}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Save size={15} />
                      <span>{t('commitRegistryBtnLabel')}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}

      {/* USER PROFILE VIEW MODAL (Portaled over Header & Sidebar) */}
      {viewingUser && typeof document !== 'undefined' && createPortal((() => {
        const userAuditLogs = auditLogs.filter(log => log.userId === viewingUser.id || log.username === viewingUser.username);
        const userRoleDef = roleDefinitions.find(r => r.name === viewingUser.role);
        const userFaculty = faculties.find(f => f.id === viewingUser.assignedFacultyId);
        const userTranslator = viewingUser.assignedTranslatorId
          ? translators.find(trItem => trItem.id === viewingUser.assignedTranslatorId)
          : null;
        const avatarSrc = viewingUser.avatarUrl && !viewingUser.avatarUrl.includes('picsum.photos')
          ? viewingUser.avatarUrl
          : getInitialsAvatar(viewingUser.fullName);

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={() => setViewingUser(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="user-view-modal-title"
              className={`bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden ${isRTL ? 'text-right' : 'text-left'}`}
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Header */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-white/15 bg-slate-800 overflow-hidden shrink-0 shadow-md">
                    <img
                      src={avatarSrc}
                      alt={viewingUser.fullName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span className={
                        viewingUser.status === 'Active' ? 'text-emerald-300 font-semibold' :
                        viewingUser.status === 'Locked' ? 'text-amber-300 font-semibold' :
                        'text-rose-300 font-semibold'
                      }>
                        {formatStatus(viewingUser.status)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[180px] text-indigo-300 font-semibold">
                        {formatRoleName(viewingUser.role)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        {userAuditLogs.length} {tr('Logs', 'Diiwaan', 'سجلات', 'መዝገቦች')}
                      </span>
                    </div>
                    <h3
                      id="user-view-modal-title"
                      className="text-base sm:text-xl font-bold text-white tracking-tight truncate mt-0.5 flex items-center gap-2"
                    >
                      <span className="truncate">{viewingUser.fullName}</span>
                      {viewingUser.role === 'Super Admin' && (
                        <VerifiedIcon size={16} className="text-indigo-400 shrink-0" />
                      )}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                      <span dir="ltr" className="font-mono text-slate-300">@{viewingUser.username}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(viewingUser.username);
                          setCopiedId('username');
                          setTimeout(() => setCopiedId(null), 2000);
                        }}
                        className="text-slate-400 hover:text-white p-0.5 rounded transition-colors cursor-pointer"
                        title="Copy username"
                      >
                        {copiedId === 'username' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono text-[11px]">ID: {viewingUser.id.slice(0, 8)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setViewingUser(null)}
                  aria-label={t('closeInspectionBtnLabel') || 'Close'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Dossier Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                {/* 1. Identity, Credentials & Jurisdiction */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <UserIcon size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '1. Account Credentials & Jurisdiction',
                          '1. Aqoonsiga, Xiriirka & Waaxda Shaqada',
                          '1. بيانات الحساب والنطاق الإداري',
                          '1. የመለያ መረጃ እና የስራ ክፍል'
                        )}
                      </h4>
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <ShieldCheck size={14} />
                      <span>{tr('HIPAA Secured', 'Amni Sugan', 'متوافق أمنياً', 'ደህንነቱ የተጠበቀ')}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('emailAddressLabelText')}
                      </span>
                      <div className="flex items-center gap-2 min-w-0">
                        <a
                          href={`mailto:${viewingUser.email}`}
                          className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline truncate"
                        >
                          {viewingUser.email}
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(viewingUser.email);
                            setCopiedId('email');
                            setTimeout(() => setCopiedId(null), 2000);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer shrink-0"
                          title="Copy email"
                        >
                          {copiedId === 'email' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('assignedRoleLabelText')}
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white block truncate">
                        {formatRoleName(viewingUser.role)}
                      </span>
                    </div>

                    {userTranslator && (
                      <div>
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                          {tr('Linked Interpreter', 'Turjubaanka Ku Xiran', 'المترجم المرتبط', 'የተገናኘ አስተርጓሚ')}
                        </span>
                        <span className="text-sm font-bold text-teal-600 dark:text-teal-400 block truncate">
                          {getTranslatorDisplayName(userTranslator)} ({userTranslator.translatorCode})
                        </span>
                      </div>
                    )}

                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('assignedFacultyLabelText')}
                      </span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block truncate">
                        {userFaculty?.name || tr('Central Facilitation', 'Xarunta Guud', 'التنسيق المركزي', 'ዋና ማስተባበሪያ')}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('systemUsernameInputLabel')}
                      </span>
                      <span dir="ltr" className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 block">
                        @{viewingUser.username}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {tr('Status Standing', 'Xaaladda Akoonka', 'حالة الحساب', 'የመለያ ሁኔታ')}
                      </span>
                      <span className={`text-xs font-bold block ${
                        viewingUser.status === 'Active' ? 'text-emerald-600 dark:text-emerald-400' :
                        viewingUser.status === 'Locked' ? 'text-amber-600 dark:text-amber-400' :
                        'text-rose-600 dark:text-rose-400'
                      }`}>
                        {formatStatus(viewingUser.status)}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {tr('Account ID', 'Lambarka Aqoonsiga', 'معرف الحساب', 'የመለያ ቁጥር')}
                      </span>
                      <span dir="ltr" className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate block" title={viewingUser.id}>
                        {viewingUser.id}
                      </span>
                    </div>
                  </div>
                </section>

                {/* 2. Authorized Enterprise Modules */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <VerifiedIcon size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '2. Authorized System Modules',
                          '2. Qeybaha Nidaamka ee u Oggol',
                          '2. وحدات النظام المصرح بها',
                          '2. የተፈቀዱ የሲስተም ክፍሎች'
                        )}
                      </h4>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatRoleName(viewingUser.role)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {SYSTEM_PAGES.map(page => {
                      const hasAccess = viewingUser.role === 'Super Admin' || (Array.isArray(userRoleDef?.capabilities?.[page.id]) && userRoleDef.capabilities[page.id].length > 0);
                      return (
                        <div
                          key={page.id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                            hasAccess
                              ? 'bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700'
                              : 'bg-transparent text-slate-400 dark:text-slate-600 border-dashed border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {hasAccess ? (
                            <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle size={14} className="text-slate-300 dark:text-slate-700 shrink-0" />
                          )}
                          <span className="truncate">{getLocalizedPageLabel(page.id, page.label)}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 3. Recent Audit History */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <History size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {t('recentActivityHeader')}
                      </h4>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
                      {userAuditLogs.length} {tr('Records', 'Diiwaan', 'سجل', 'መዝገቦች')}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[220px] overflow-y-auto custom-scrollbar">
                    {userAuditLogs.slice(0, 8).map(log => (
                      <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug break-words">
                            {log.details}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400">
                            <span dir="ltr" className="font-mono tabular-nums">{log.timestamp}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-600 dark:text-slate-300">{formatActionName(log.action)}</span>
                            {log.affectedNode && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-500 dark:text-slate-400">{log.affectedNode}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <span className={`text-[10px] font-mono font-bold uppercase shrink-0 ${
                          log.action === 'CREATE' ? 'text-emerald-600 dark:text-emerald-400' :
                          log.action === 'DELETE' ? 'text-rose-600 dark:text-rose-400' :
                          log.action === 'ACCOUNT_LOCK' ? 'text-amber-600 dark:text-amber-400' :
                          'text-indigo-600 dark:text-indigo-400'
                        }`}>
                          {log.action}
                        </span>
                      </div>
                    ))}

                    {userAuditLogs.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-400">
                        {t('noRecentActivityMsg')}
                      </p>
                    )}
                  </div>
                </section>
              </div>

              {/* Sticky Footer */}
              <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const newStatus = viewingUser.status === 'Locked' ? 'Active' : 'Locked';
                    updateSystemUser({ ...viewingUser, status: newStatus });
                    logAction(
                      newStatus === 'Locked' ? 'ACCOUNT_LOCK' : 'UPDATE',
                      'User',
                      `${newStatus === 'Locked' ? 'Locked' : 'Unlocked'} user: ${viewingUser.username}`,
                      'Management -> Users'
                    );
                    setViewingUser({ ...viewingUser, status: newStatus });
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer border ${
                    viewingUser.status === 'Locked'
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 border-emerald-200 dark:border-emerald-800/60'
                      : 'text-amber-700 dark:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border-amber-200 dark:border-amber-800/60'
                  }`}
                >
                  {viewingUser.status === 'Locked' ? <Unlock size={14} /> : <Lock size={14} />}
                  <span>{viewingUser.status === 'Locked' ? t('unlockAccountBtnLabel') : t('lockAccountBtnLabel')}</span>
                </button>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setViewingUser(null)}
                    className="flex-1 sm:flex-initial min-h-[40px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {t('closeInspectionBtnLabel')}
                  </button>
                  {canUpdateUsers && (
                    <button
                      type="button"
                      onClick={(e) => {
                        const target = viewingUser;
                        setViewingUser(null);
                        handleOpenEdit(e, target);
                      }}
                      className="flex-1 sm:flex-initial min-h-[40px] px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Pencil size={14} />
                      <span>{t('editUserBtnLabel')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* LOG VIEWING MODAL */}
      <Modal isOpen={!!viewingLog} onClose={() => setViewingLog(null)} title={t('deepAuditLogModalTitle')}>
         {viewingLog && (() => {
            const status = getLogStatus(viewingLog);
            const statusConfig = getStatusBadgeConfig(status);
            const StatusIcon = statusConfig.icon;
            return (
            <div className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300" dir={isRTL ? 'rtl' : 'ltr'}>
               <div className="flex flex-wrap items-center justify-between border-b dark:border-slate-700 pb-4 gap-4">
                  <div className="flex items-center gap-3">
                     <div className={`p-3.5 rounded-2xl ${getActionStyle(viewingLog.action)}`}>
                        <Activity size={24} />
                     </div>
                     <div>
                        <h3 className="text-lg font-black text-gray-900 dark:text-white tracking-tight">{formatActionName(viewingLog.action)}</h3>
                        <p className="text-xs font-mono font-bold text-gray-500">{viewingLog.timestamp}</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-3">
                     <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black tracking-wide border shadow-sm ${statusConfig.bg}`}>
                        <span className={`w-2 h-2 rounded-full ${statusConfig.dot}`}></span>
                        <StatusIcon size={14} />
                        <span>{statusConfig.label}</span>
                     </span>
                     <div className={isRTL ? 'text-left' : 'text-right'}>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('targetEntityLabelText')}</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{viewingLog.entity || 'System'}</p>
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700 space-y-1">
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5"><UserIcon size={12} /> {t('actorProfileLabelText')}</p>
                     <p className="text-sm font-bold text-gray-900 dark:text-white">{viewingLog.username}</p>
                     <p className="text-xs text-gray-500 truncate">{viewingLog.userId}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700 space-y-1.5">
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5"><Monitor size={12} /> {t('deviceNetworkLabelText')}</p>
                     <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 font-semibold">IP Address:</span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">{viewingLog.ipAddress || '127.0.0.1'}</span>
                     </div>
                     <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 font-semibold">{t('deviceMacLabelText')}:</span>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                           {resolveDeviceMacForLog(viewingLog, undefined, currentUser?.id, currentUser?.username)}
                        </span>
                     </div>
                     <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 font-semibold">Hardware:</span>
                        <span className="text-gray-600 dark:text-gray-300 truncate max-w-[150px]">{viewingLog.device || 'Unknown Device'}</span>
                     </div>
                  </div>
               </div>

               <div className="bg-indigo-50 dark:bg-indigo-900/10 p-5 rounded-2xl border border-indigo-100 dark:border-indigo-800/30">
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-1.5"><FileSearch size={12} /> {t('cryptographicEventDetailsHeader')}</p>
                  <p className="text-sm font-medium text-indigo-900 dark:text-indigo-100 leading-relaxed">
                     {viewingLog.details}
                  </p>
                  <div className="mt-4 pt-4 border-t border-indigo-200 dark:border-indigo-800/50 flex flex-wrap items-center justify-between gap-2">
                     <p className="text-xs font-mono text-indigo-600/70 dark:text-indigo-400/70 truncate flex items-center gap-2">
                        <Terminal size={12} /> {t('systemNodeLabelText', { node: viewingLog.affectedNode || t('systemRootNode') })}
                     </p>
                     <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-indigo-600/50 dark:text-indigo-400/50 truncate">
                           {t('refIdLabelText', { id: viewingLog.id })}
                        </span>
                        <button
                           onClick={() => handleCopyId(viewingLog.id)}
                           className="p-1 rounded hover:bg-indigo-100 dark:hover:bg-indigo-800/40 text-indigo-600 dark:text-indigo-400 transition-colors"
                           title="Copy Ref ID"
                        >
                           {copiedId === viewingLog.id ? <Check size={12} className="text-emerald-500" /> : <CloneIcon size={12} />}
                        </button>
                     </div>
                  </div>
               </div>

               <div className={`pt-6 border-t dark:border-slate-700 flex ${isRTL ? 'justify-start' : 'justify-end'}`}>
                  <Button variant="secondary" onClick={() => setViewingLog(null)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-500">{t('closeInspectionBtnLabel')}</Button>
               </div>
            </div>
            );
         })()}
      </Modal>

      {/* ROLE EDITING MODAL */}
      <Modal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} title={editingRole ? t('configureRoleModalTitle') : t('defineNewRoleModalTitle')}>
         <form onSubmit={handleRoleSubmit} className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300" dir={isRTL ? 'rtl' : 'ltr'}>
            <Input 
               label={t('roleDesignationInputLabel')} 
               required 
               value={roleFormData.name || ''} 
               onChange={e => setRoleFormData({...roleFormData, name: e.target.value})} 
               placeholder={t('roleDesignationPlaceholder')} 
               disabled={editingRole?.isLocked}
            />

            <div className="space-y-4">
               <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-3">
                     <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('systemCapabilitiesHeader')}</label>
                     <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded text-[9px] font-black uppercase tracking-widest">
                        {t('modulesCountBadge', { n: Object.keys(roleFormData.capabilities || {}).filter(k => (roleFormData.capabilities?.[k] || []).length > 0).length })} • {t('actionsCountBadge', { n: Object.values(roleFormData.capabilities || {}).flat().length })}
                     </span>
                  </div>
                  <div className="flex gap-2">
                     <button 
                        type="button" 
                        onClick={() => {
                           const allCaps: Record<string, string[]> = {};
                           const allPerms: Record<string, TabActionPermissions> = {};
                           SYSTEM_PAGES.forEach(p => {
                              allCaps[p.id] = [...p.tabs];
                              p.tabs.forEach(t => {
                                 allPerms[`${p.id}:${t}`] = { read: true, write: true, update: true, import: true, export: true };
                              });
                           });
                           setRoleFormData({...roleFormData, capabilities: allCaps, permissions: allPerms});
                        }}
                        className="text-[9px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded transition-colors"
                     >
                        {t('grantAllBtnLabel')}
                     </button>
                     <button 
                        type="button" 
                        onClick={() => setRoleFormData({...roleFormData, capabilities: {}, permissions: {}})}
                        className="text-[9px] font-black uppercase tracking-widest text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded transition-colors"
                     >
                        {t('revokeAllBtnLabel')}
                     </button>
                  </div>
               </div>
               <div className="max-h-[400px] overflow-y-auto custom-scrollbar space-y-4 pr-2">
                  {SYSTEM_PAGES.map(page => {
                     const isPageEnabled = (roleFormData.capabilities?.[page.id] || []).length > 0;
                     
                     return (
                        <div key={page.id} className={`group p-4 rounded-2xl border transition-all ${isPageEnabled ? 'bg-indigo-50/50 dark:bg-indigo-900/10 border-indigo-200 dark:border-indigo-800' : 'bg-gray-50 dark:bg-slate-800/50 border-gray-100 dark:border-slate-700'}`}>
                           <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                 <h4 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
                                    {getLocalizedPageLabel(page.id, page.label)}
                                 </h4>
                                 {isPageEnabled && (
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                       <button 
                                          type="button" 
                                          onClick={() => {
                                             const newCaps = { ...roleFormData.capabilities };
                                             const newPerms = { ...(roleFormData.permissions || {}) };
                                             newCaps[page.id] = [...page.tabs];
                                             page.tabs.forEach(tab => {
                                                const permKey = `${page.id}:${tab}`;
                                                if (!newPerms[permKey]) {
                                                   newPerms[permKey] = { read: true, write: true, update: true, import: true, export: true };
                                                }
                                             });
                                             setRoleFormData({ ...roleFormData, capabilities: newCaps, permissions: newPerms });
                                          }}
                                          className="text-[8px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-1.5 py-0.5 rounded transition-colors"
                                       >
                                          {t('allBtnLabel')}
                                       </button>
                                       <button 
                                          type="button" 
                                          onClick={() => {
                                             const newCaps = { ...roleFormData.capabilities };
                                             newCaps[page.id] = [];
                                             setRoleFormData({ ...roleFormData, capabilities: newCaps });
                                          }}
                                          className="text-[8px] font-black uppercase tracking-widest text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-1.5 py-0.5 rounded transition-colors"
                                       >
                                          {t('noneBtnLabel')}
                                       </button>
                                    </div>
                                 )}
                              </div>
                              <button
                                 type="button"
                                 onClick={() => toggleModuleAccess(page.id, page.tabs)}
                                 className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${isPageEnabled ? 'bg-indigo-500' : 'bg-gray-300 dark:bg-slate-600'}`}
                              >
                                 <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${isPageEnabled ? (isRTL ? 'right-5' : 'left-5') : (isRTL ? 'right-1' : 'left-1')}`}></div>
                              </button>
                           </div>
                           
                           {isPageEnabled && (
                              <div className={`${isRTL ? 'pr-4 sm:pr-6 border-r-2' : 'pl-4 sm:pl-6 border-l-2'} space-y-3 border-indigo-100 dark:border-indigo-800/50 mt-4`}>
                                 {page.tabs.map(tab => {
                                    const isTabEnabled = roleFormData.capabilities?.[page.id]?.includes(tab);
                                    const readEnabled = getTabPermState(page.id, tab, 'read');
                                    const writeEnabled = getTabPermState(page.id, tab, 'write');
                                    const updateEnabled = getTabPermState(page.id, tab, 'update');
                                    const importEnabled = getTabPermState(page.id, tab, 'import');
                                    const exportEnabled = getTabPermState(page.id, tab, 'export');

                                    return (
                                       <div key={tab} className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-700/80 shadow-2xs space-y-2.5 transition-all">
                                          <div className="flex items-center justify-between">
                                             <label className="flex items-center gap-3 cursor-pointer group/tab select-none">
                                                <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${isTabEnabled ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs' : 'border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-transparent group-hover/tab:border-indigo-400'}`}>
                                                   <Check size={12} strokeWidth={3} />
                                                </div>
                                                <span className={`text-xs font-black tracking-tight ${isTabEnabled ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500'}`}>
                                                  {getLocalizedTabLabel(page.id, tab)}
                                                </span>
                                                <input 
                                                   type="checkbox" 
                                                   className="hidden"
                                                   checked={isTabEnabled || false}
                                                   onChange={() => toggleTabCapability(page.id, tab)}
                                                />
                                             </label>

                                             {isTabEnabled && (
                                                <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-gray-400">
                                                   <button
                                                      type="button"
                                                      onClick={() => setAllTabActions(page.id, tab, true)}
                                                      className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:underline px-1 py-0.5"
                                                   >
                                                      {t('grantAllBtnLabel') || 'All'}
                                                   </button>
                                                   <span>•</span>
                                                   <button
                                                      type="button"
                                                      onClick={() => setAllTabActions(page.id, tab, false)}
                                                      className="text-rose-500 hover:text-rose-600 hover:underline px-1 py-0.5"
                                                    >
                                                      {t('noneBtnLabel') || 'None'}
                                                   </button>
                                                </div>
                                             )}
                                          </div>

                                          {/* Granular Action Controls: Read, Write, Update, Import, Export */}
                                          {isTabEnabled && (
                                             <div className="pt-2 border-t border-gray-100 dark:border-slate-800/80">
                                                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1.5 flex items-center justify-between">
                                                   <span>{isRTL ? 'الصلاحيات والعمليات' : 'Tab Operations & Powers:'}</span>
                                                   <span className="text-[8px] font-normal lowercase text-gray-400">({[readEnabled && 'read', writeEnabled && 'write', updateEnabled && 'update', importEnabled && 'import', exportEnabled && 'export'].filter(Boolean).length}/5 active)</span>
                                                </p>
                                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                                                   {/* Read */}
                                                   <button
                                                      type="button"
                                                      onClick={() => toggleTabActionPermission(page.id, tab, 'read')}
                                                      className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                                                         readEnabled
                                                           ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                                                           : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700 text-gray-400 opacity-60'
                                                      }`}
                                                      title="Read / View permission"
                                                   >
                                                      <Eye size={12} />
                                                      <span>{isRTL ? 'قراءة' : 'Read'}</span>
                                                   </button>

                                                   {/* Write (Create) */}
                                                   <button
                                                      type="button"
                                                      onClick={() => toggleTabActionPermission(page.id, tab, 'write')}
                                                      className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                                                         writeEnabled
                                                           ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 shadow-2xs'
                                                           : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700 text-gray-400 opacity-60'
                                                      }`}
                                                      title="Write / Create new records"
                                                   >
                                                      <PlusCircle size={12} />
                                                      <span>{isRTL ? 'إضافة' : 'Write'}</span>
                                                   </button>

                                                   {/* Update (Edit & Delete) */}
                                                   <button
                                                      type="button"
                                                      onClick={() => toggleTabActionPermission(page.id, tab, 'update')}
                                                      className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                                                         updateEnabled
                                                           ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 shadow-2xs'
                                                           : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700 text-gray-400 opacity-60'
                                                      }`}
                                                      title="Update / Edit & Delete records"
                                                   >
                                                      <Pencil size={12} />
                                                      <span>{isRTL ? 'تعديل/حذف' : 'Update'}</span>
                                                   </button>

                                                   {/* Bulk Import */}
                                                   <button
                                                      type="button"
                                                      onClick={() => toggleTabActionPermission(page.id, tab, 'import')}
                                                      className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                                                         importEnabled
                                                           ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 shadow-2xs'
                                                           : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700 text-gray-400 opacity-60'
                                                      }`}
                                                      title="Bulk Import / Data Synchronization"
                                                   >
                                                      <UploadCloud size={12} />
                                                      <span>{isRTL ? 'استيراد' : 'Import'}</span>
                                                   </button>

                                                   {/* Export */}
                                                   <button
                                                      type="button"
                                                      onClick={() => toggleTabActionPermission(page.id, tab, 'export')}
                                                      className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                                                         exportEnabled
                                                           ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 shadow-2xs'
                                                           : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700 text-gray-400 opacity-60'
                                                      }`}
                                                      title="Export records to CSV/PDF"
                                                   >
                                                      <Download size={12} />
                                                      <span>{isRTL ? 'تصدير' : 'Export'}</span>
                                                   </button>
                                                </div>
                                             </div>
                                          )}
                                       </div>
                                    );
                                 })}
                              </div>
                           )}
                        </div>
                     );
                  })}
               </div>
            </div>

            <div className={`pt-8 border-t dark:border-slate-700 flex ${isRTL ? 'flex-row-reverse' : ''} justify-end gap-3`}>
               <Button type="button" variant="ghost" onClick={() => setIsRoleModalOpen(false)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400">{t('abortBtnLabel')}</Button>
               <Button type="submit" className="h-12 px-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/20 transition-all active:scale-95">{t('saveConfigurationBtnLabel')}</Button>
            </div>
         </form>
      </Modal>

      {/* 3-Step (1 -> 2 -> 3) Delete Confirmation Message Box */}
      {pendingDelete &&
        createPortal(
          <div
            onClick={() => setPendingDelete(null)}
            className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="mgmt-delete-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            >
              {/* Compact Header */}
              <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    {pendingDelete.step === 3 ? <Trash2 size={18} /> : <AlertTriangle size={18} />}
                  </div>
                  <div className="min-w-0">
                    <h3 id="mgmt-delete-title" className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {pendingDelete.kind === 'user'
                        ? tr('Confirm User Deletion', 'Xaqiiji Tirtirista Isticmaalaha', 'تأكيد حذف المستخدم', 'ተጠቃሚን መሰረዝ ያረጋግጡ')
                        : tr('Confirm Role Deletion', 'Xaqiiji Tirtirista Xeerka', 'تأكيد حذف الدور', 'ሚናን መሰረዝ ያረጋግጡ')}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {tr(
                        `Step ${pendingDelete.step} of 3`,
                        `Tallaabada ${pendingDelete.step} ee 3`,
                        `الخطوة ${pendingDelete.step} من 3`,
                        `ደረጃ ${pendingDelete.step} ከ 3`
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  aria-label="Close confirmation dialog"
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              {/* 1 - 2 - 3 Step Progress Strip */}
              <div className="px-5 pb-3">
                <div className="flex items-center gap-2">
                  {([1, 2, 3] as const).map((stepNum, idx) => {
                    const isDone = pendingDelete.step > stepNum;
                    const isCurrent = pendingDelete.step === stepNum;
                    return (
                      <React.Fragment key={stepNum}>
                        <div
                          className={`w-7 h-7 rounded-full text-xs font-extrabold tabular-nums flex items-center justify-center border transition-colors shrink-0 ${
                            isCurrent
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'
                          }`}
                        >
                          {isDone ? <Check size={13} strokeWidth={3} /> : stepNum}
                        </div>
                        {idx < 2 && (
                          <div
                            className={`h-0.5 flex-1 rounded-full transition-colors ${
                              pendingDelete.step > stepNum
                                ? 'bg-emerald-500'
                                : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Step Body Content */}
              <div className="px-5 pb-4 space-y-2.5">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{pendingDelete.name}</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {pendingDelete.detail}
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pendingDelete.step === 1 &&
                    (pendingDelete.kind === 'user'
                      ? tr(
                          'Step 1: Review the selected account. Press Next to continue the deletion check.',
                          'Tallaabada 1: Hubi xogta isticmaalaha aad dooratay. Riix Next si aad u sii wado tirtirista.',
                          'الخطوة 1: راجع حساب المستخدم المحدد. اضغط التالي للمتابعة.',
                          'ደረጃ 1፡ የተመረጠውን መለያ ይገምግሙ። ለመቀጠል ቀጣይን ይጫኑ።'
                        )
                      : tr(
                          'Step 1: Review the selected role preset. Press Next to continue the deletion check.',
                          'Tallaabada 1: Hubi xeerka (role) aad dooratay. Riix Next si aad u sii wado tirtirista.',
                          'الخطوة 1: راجع الدور المحدد. اضغط التالي للمتابعة.',
                          'ደረጃ 1፡ የተመረጠውን ሚና ይገምግሙ። ለመቀጠል ቀጣይን ይጫኑ።'
                        ))}
                  {pendingDelete.step === 2 &&
                    (pendingDelete.kind === 'user'
                      ? tr(
                          'Step 2: Deleting this user will immediately revoke their login access and session.',
                          'Tallaabada 2: Tirtirista isticmaalahan waxay joojin doontaa gelitaankiisa nidaamka. Riix Next si aad u xaqiijiso.',
                          'الخطوة 2: حذف هذا المستخدم سيلغي صلاحية دخوله للنظام فورًا. اضغط التالي للتأكيد.',
                          'ደረጃ 2፡ ይህን ተጠቃሚ መሰረዝ የመግቢያ ፍቃዱን ወዲያውኑ ያቋርጣል። ለማረጋገጥ ቀጣይን ይጫኑ።'
                        )
                      : tr(
                          'Step 2: Any user linked to this role will lose these configured permissions. Press Next to continue.',
                          'Tallaabada 2: Isticmaalayaasha xeerkan ku xiran way waayi doonaan awoodahaan. Riix Next si aad u sii wado.',
                          'الخطوة 2: سيفقد المستخدمون المرتبطون بهذا الدور صلاحياته. اضغط التالي للمتابعة.',
                          'ደረጃ 2፡ ከዚህ ሚና ጋር የተገናኙ ተጠቃሚዎች ፈቃዳቸውን ያጣሉ። ለመቀጠል ቀጣይን ይጫኑ።'
                        ))}
                  {pendingDelete.step === 3 &&
                    tr(
                      'Step 3 (Final): This action cannot be undone. Click Delete now to permanently remove it.',
                      'Tallaabada 3 (Ugu dambeyn): Tallaabadan dib loogama noqon karo. Guji Delete si aad u tirtirto.',
                      'الخطوة 3 (النهائية): لا يمكن التراجع عن هذا الإجراء. اضغط حذف الآن للإزالة نهائيًا.',
                      'ደረጃ 3 (የመጨረሻ)፡ ይህ ድርጊት አይመለስም። በቋሚነት ለማጥፋት አሁን ሰርዝን ይጫኑ።'
                    )}
                </p>
              </div>

              {/* Footer Action Buttons */}
              <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                </button>

                <div className="flex items-center gap-2">
                  {pendingDelete.step > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete((prev) =>
                          prev ? { ...prev, step: (prev.step - 1) as 1 | 2 | 3 } : null
                        )
                      }
                      className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      {tr('Back', 'Dib u noqo', 'السابق', 'ተመለስ')}
                    </button>
                  )}

                  {pendingDelete.step < 3 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete((prev) =>
                          prev ? { ...prev, step: (prev.step + 1) as 1 | 2 | 3 } : null
                        )
                      }
                      className="h-9 px-4 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:opacity-90 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>{tr('Next', 'Xiga (Next)', 'التالي', 'ቀጣይ')}</span>
                      <ChevronRight size={14} className={isRTL ? 'rotate-180' : ''} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={executePendingDelete}
                      className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
                    >
                      <Trash2 size={13} />
                      <span>{tr('Delete', 'Tirtir (Delete)', 'حذف نهائي', 'ሰርዝ')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
