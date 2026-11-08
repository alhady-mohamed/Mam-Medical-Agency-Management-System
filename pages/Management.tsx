import React, { useState, useMemo, useEffect } from 'react';
import { useData, resolveDeviceMacForLog } from '../services/dataService';
import { SystemUser, AuditLog, RoleDefinition, TabAction, TabActionPermissions } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { SYSTEM_PAGES } from '../constants';
import { 
  ShieldAlert, Trash2, Pencil, Search, Key, ShieldCheck, Lock, Unlock,
  UserPlus, Users, Eye, History, Check,
  ChevronRight, ChevronLeft, Shield, FileSearch, AlertCircle,
  Activity, ListPlus, Terminal,
  Ban, UserCheck, Monitor,
  ShieldCheck as VerifiedIcon, Copy as CloneIcon,
  Mail, User as UserIcon, Building2,
  CheckCircle2, XCircle, AlertTriangle, Download, Filter,
  RotateCcw, Calendar, Laptop, Smartphone, Clock, FileDown, PlusCircle,
  ArrowUpDown, ExternalLink, UploadCloud
} from 'lucide-react';

export const Management = () => {
  const { 
    systemUsers, auditLogs, roleDefinitions, faculties,
    addSystemUser, updateSystemUser, deleteSystemUser, 
    addRoleDefinition, updateRoleDefinition, deleteRoleDefinition, cloneRoleDefinition,
    currentUser, logAction, t, theme, canAccessTab, canPerformAction
  } = useData();

  const isRTL = theme?.language === 'ar';
  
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

  const [formData, setFormData] = useState<Partial<SystemUser>>({
    username: '', fullName: '', email: '', password: '', role: 'Triage Officer', status: 'Active', assignedFacultyId: ''
  });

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
    const defaultRole = roleDefinitions[1] || roleDefinitions[0];
    setFormData({ username: '', fullName: '', email: '', password: '', role: defaultRole.name, status: 'Active', assignedFacultyId: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, user: SystemUser) => {
    e.stopPropagation();
    setEditingUser(user);
    setFormData(user);
    setIsModalOpen(true);
  };

  const toggleUserLock = (e: React.MouseEvent, user: SystemUser) => {
    e.stopPropagation();
    const newStatus = user.status === 'Locked' ? 'Active' : 'Locked';
    updateSystemUser({ ...user, status: newStatus });
    logAction(newStatus === 'Locked' ? 'ACCOUNT_LOCK' : 'UPDATE', 'User', `${newStatus === 'Locked' ? 'Locked' : 'Unlocked'} user: ${user.username}`, 'Management -> Users');
  };

  const handleDeleteUser = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (id === currentUser?.id) return;
    deleteSystemUser(id);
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
    if (editingUser) updateSystemUser({ ...editingUser, ...formData } as SystemUser);
    else addSystemUser({ ...formData, id: crypto.randomUUID() } as SystemUser);
    setIsModalOpen(false);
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
        'doctors-translators': 'Dhakhaatiirta & Turjubaannada',
        diagnostics: 'Jawaabaha Baadhitaanada Bukaanka',
        finance: 'Maaliyadda',
        hr: 'Shaqaalaha',
        management: 'Maamulka Nidaamka',
        settings: 'Dejinta'
      },
      ar: {
        dashboard: 'لوحة التحكم',
        patients: 'سجل المرضى',
        appointments: 'المواعيد الطبية',
        'doctors-translators': 'الأطباء والمترجمون',
        diagnostics: 'نتائج الفحوصات والمختبر',
        finance: 'الإدارة المالية',
        hr: 'شؤون الموظفين',
        management: 'إدارة النظام والوصول',
        settings: 'الإعدادات'
      },
      am: {
        dashboard: 'ዳሽቦርድ',
        patients: 'ታካሚዎች',
        appointments: 'ቀጠሮዎች',
        'doctors-translators': 'ሐኪሞች እና ተርጓሚዎች',
        diagnostics: 'የላብራቶሪ ምርመራ ውጤቶች',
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
        appointments: { 'Schedule': 'Jadwalka Ballamaha', 'SOAP Consultations': 'La-talinta SOAP & ICD-10', 'E-Prescriptions': 'Warqadaha Daawada (E-Rx)' },
        'doctors-translators': { 'Doctors': 'Dhakhaatiirta Takhasuska', 'Translators': 'Turjubaannada Caafimaadka', 'Translation Workspace': 'Goobta Turjumaadda Warbixinaha' },
        diagnostics: { 'Lab Results': 'Jawaabaha Shaybaarka', 'Radiology & Imaging': 'Raajada & Sawirrada (CT/MRI)', 'Critical Alerts': 'Jawaabaha Degdegga Ah' },
        hr: { 'Dashboard': 'Guudmarka Shaqaalaha', 'Employees': 'Diiwaanka Shaqaalaha', 'Leave Management': 'Maamulka Fasaxyada', 'Recruitment': 'Shaqaaleysiinta', 'Payroll': 'Mushaharka & Gunnooyinka' },
        finance: { 'Money Summary': 'Guudmarka Maaliyadda', 'Current Payments': 'Liiska Lacag-bixinta', 'Closing the Month': 'Xisaab-xirka Bisha', 'Find Trans History': 'Raadi Taariikhda Xisaabta', 'Settings': 'Dejinta Maaliyadda' },
        management: { 'System Users': 'Isticmaalayaasha Nidaamka', 'Roles & Powers': 'Doorka & Awoodaha', 'History Actions': 'Diiwaanka Waxqabadka', 'Security Audit': 'Baaritaanka Amniga' }
      },
      ar: {
        dashboard: { 'Summary': 'ملخص عام' },
        patients: { 'Registry': 'سجل المرضى', 'New Intake': 'تسجيل مريض جديد', 'Triage & Assignment': 'الفرز والتوجيه الطبي' },
        appointments: { 'Schedule': 'جدول المواعيد', 'SOAP Consultations': 'الاستشارات الطبية (SOAP)', 'E-Prescriptions': 'الوصفات الطبية الإلكترونية' },
        'doctors-translators': { 'Doctors': 'سجل الأطباء المختصين', 'Translators': 'سجل المترجمين الطبيين', 'Translation Workspace': 'مساحة الترجمة الطبية' },
        diagnostics: { 'Lab Results': 'نتائج المختبر', 'Radiology & Imaging': 'الأشعة والتصوير الطبي', 'Critical Alerts': 'الحالات والتنبيهات الحرجة' },
        hr: { 'Dashboard': 'لوحة المتابعة', 'Employees': 'سجل الموظفين', 'Leave Management': 'إدارة الإجازات', 'Recruitment': 'التوظيف', 'Payroll': 'الرواتب' },
        finance: { 'Money Summary': 'الملخص المالي', 'Current Payments': 'الدفعات والرسوم', 'Closing the Month': 'إقفال الشهر', 'Find Trans History': 'سجل المعاملات', 'Settings': 'إعدادات المالية' },
        management: { 'System Users': 'مستخدمو النظام', 'Roles & Powers': 'الأدوار والصلاحيات', 'History Actions': 'سجل العمليات', 'Security Audit': 'التدقيق الأمني' }
      },
      am: {
        dashboard: { 'Summary': 'አጠቃላይ ማጠቃለያ' },
        patients: { 'Registry': 'የታካሚዎች መዝገብ', 'New Intake': 'አዲስ ታካሚ ምዝገባ', 'Triage & Assignment': 'ልየታ እና ምደባ' },
        appointments: { 'Schedule': 'የቀጠሮ ሰሌዳ', 'SOAP Consultations': 'የ SOAP ምክክር', 'E-Prescriptions': 'የመድኃኒት ማዘዣ (E-Rx)' },
        'doctors-translators': { 'Doctors': 'ስፔሻሊስት ሐኪሞች', 'Translators': 'የህክምና ተርጓሚዎች', 'Translation Workspace': 'የህክምና ሰነድ ትርጉም ክፍል' },
        diagnostics: { 'Lab Results': 'የላብራቶሪ ውጤቶች', 'Radiology & Imaging': 'ራዲዮሎጂ እና ምስል', 'Critical Alerts': 'አስቸኳይ ማስጠንቀቂያዎች' },
        hr: { 'Dashboard': 'የሰው ኃይል ዳሽቦርድ', 'Employees': 'የሰራተኞች መዝገብ', 'Leave Management': 'የፈቃድ አስተዳደር', 'Recruitment': 'ቅጥር', 'Payroll': 'ደመወዝ' },
        finance: { 'Money Summary': 'የገንዘብ ማጠቃለያ', 'Current Payments': 'የክፍያ ዝርዝር', 'Closing the Month': 'ወርሃዊ ሂሳብ መዝጊያ', 'Find Trans History': 'የክፍያ ታሪክ ፍለጋ', 'Settings': 'የፋይናንስ ቅንብሮች' },
        management: { 'System Users': 'የሲስተም ተጠቃሚዎች', 'Roles & Powers': 'ሚናዎች እና ፈቃዶች', 'History Actions': 'የድርጊት ታሪክ', 'Security Audit': 'የደህንነት ኦዲት' }
      }
    };
    return tabLabels[lang]?.[pageId]?.[tab] || tab;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col xl:flex-row justify-between items-center gap-8 relative overflow-hidden">
        <div className="flex items-center gap-6 relative z-10">
           <div className="p-4 bg-indigo-600 text-white rounded-[1.5rem] shadow-xl shadow-indigo-600/20">
              <ShieldAlert size={36} />
           </div>
           <div>
              <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                {t('accessControlCenter')}
              </h2>
              <p className="text-sm text-gray-500 font-medium">
                {t('accessControlSubtitle')}
              </p>
           </div>
        </div>
        <div className="flex flex-wrap gap-3 relative z-10">
           {canWriteRoles && (
              <Button variant="secondary" onClick={handleOpenAddRole} className="h-14 px-8 rounded-2xl text-indigo-600 font-black uppercase text-[10px] tracking-widest border-indigo-100 hover:bg-indigo-50 transition-all flex items-center gap-2">
                 <ListPlus size={18} /> {t('defineRolePreset')}
              </Button>
           )}
           {canWriteUsers && (
              <Button onClick={handleOpenAdd} className="h-14 px-10 rounded-2xl shadow-2xl shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-[0.2em] transition-all active:scale-95 group flex items-center gap-3">
                 <UserPlus size={20} className="group-hover:scale-110 transition-transform" /> {t('registerPersonnel')}
              </Button>
           )}
        </div>
        <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-5 pointer-events-none transition-transform group-hover:scale-110`}>
          <Shield size={200} />
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-gray-100 dark:bg-slate-900/50 rounded-[1.5rem] w-fit border border-gray-200 dark:border-slate-800">
          {accessibleMgmtTabs.map(tab => (
            <button 
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setSearchTerm(''); setHistorySearchTerm(''); }} 
                className={`flex items-center gap-2 px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-md border border-slate-100 dark:border-slate-700' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
      </div>

      {/* SYSTEM USERS TAB */}
      {activeTab === 'users' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4">
           <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-inner flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[300px] group">
                  <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors`} size={20} />
                  <input 
                    type="text" 
                    placeholder={t('searchUsersPlaceholder')} 
                    className={`w-full ${isRTL ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3.5 rounded-2xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm`}
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
              </div>
              <div className="px-6 py-3.5 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 shadow-sm flex items-center gap-3">
                 <VerifiedIcon size={18} className="text-emerald-500" />
                 <span className="text-[10px] font-black uppercase text-gray-500">
                   {t('registryCountBadge', { n: filteredUsers.length })}
                 </span>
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
                                         <button onClick={(e) => handleDeleteUser(e, user.id)} className="p-2.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 rounded-xl transition-all" disabled={user.id === currentUser?.id} title={t('deleteUserTooltip')}><Trash2 size={18}/></button>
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
                                   <Button onClick={() => deleteRoleDefinition(role.id)} className="flex-1 h-12 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 hover:bg-rose-100 border-none flex items-center justify-center" title={t('deleteRoleTooltip')}>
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

      {/* USER PROVISIONING MODAL */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingUser ? t('modifyUserModalTitle') : t('registerUserModalTitle')}>
         <form onSubmit={handleSubmit} className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <Input label={t('fullNameInputLabel')} required value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} placeholder={t('fullNamePlaceholder')} />
               <Input label={t('systemUsernameInputLabel')} required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} placeholder={t('systemUsernamePlaceholder')} />
            </div>
            <Input label={t('institutionalEmailInputLabel')} type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder={t('institutionalEmailPlaceholder')} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('secretPassphraseInputLabel')}</label>
                  <div className="relative group">
                     <Key className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors`} size={18} />
                     <input 
                        type="password"
                        required
                        value={formData.password}
                        onChange={e => setFormData({...formData, password: e.target.value})}
                        className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3 rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none`}
                     />
                  </div>
               </div>
               <Select label={t('roleAssignmentInputLabel')} value={formData.role} onChange={e => setFormData({...formData, role: e.target.value, assignedFacultyId: ''})} options={roleDefinitions.map(r => ({value: r.name, label: formatRoleName(r.name)}))} />
            </div>
            
            {/* Faculty Head Assignment Logic */}
            {formData.role === 'Faculty Head' && (
                <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800 space-y-2 animate-in slide-in-from-top-2">
                    <label className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                        <Shield size={14} /> {t('assignedFacultyJurisdictionHeader')}
                    </label>
                    <Select 
                        value={formData.assignedFacultyId || ''} 
                        onChange={e => setFormData({...formData, assignedFacultyId: e.target.value})} 
                        options={[{value: '', label: t('selectFacultyOptionPrompt')}, ...faculties.map(f => ({value: f.id, label: f.name}))]} 
                        className="mb-0 bg-white"
                    />
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 italic px-1">{t('facultyRestrictionNotice')}</p>
                </div>
            )}

            <Select 
              label={t('accountRegistryStatusInputLabel')} 
              value={formData.status} 
              onChange={e => setFormData({...formData, status: e.target.value as any})} 
              options={[
                {value: 'Active', label: t('statusActiveOperationalOption')}, 
                {value: 'Locked', label: t('statusLockedSuspendedOption')}, 
                {value: 'Disabled', label: t('statusDisabledExpungedOption')}
              ]} 
            />
            
            <div className={`pt-8 border-t dark:border-slate-700 flex ${isRTL ? 'flex-row-reverse' : ''} justify-end gap-3`}>
               <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400">{t('abortBtnLabel')}</Button>
               <Button type="submit" className="h-12 px-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/20 transition-all active:scale-95">{t('commitRegistryBtnLabel')}</Button>
            </div>
         </form>
      </Modal>

      {/* USER PROFILE VIEW MODAL */}
      <Modal isOpen={!!viewingUser} onClose={() => setViewingUser(null)} title={t('userProfileDetailsModalTitle')}>
         {viewingUser && (
            <div className="space-y-8 p-2 animate-in fade-in zoom-in-95 duration-300" dir={isRTL ? 'rtl' : 'ltr'}>
               <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-[1.5rem] bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 flex items-center justify-center text-2xl font-black shadow-inner border border-indigo-100 dark:border-indigo-800 shrink-0">
                     {viewingUser.fullName.charAt(0)}
                  </div>
                  <div>
                     <h3 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">{viewingUser.fullName}</h3>
                     <p className="text-sm font-bold text-gray-500">@{viewingUser.username}</p>
                     <div className="flex gap-2 mt-2">
                        <span className="px-2 py-1 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 rounded text-[10px] font-black uppercase tracking-widest border border-gray-200 dark:border-slate-700">
                           {formatRoleName(viewingUser.role)}
                        </span>
                        <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest border ${
                           viewingUser.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                           viewingUser.status === 'Locked' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                           'bg-rose-50 text-rose-600 border-rose-200'
                        }`}>
                           {formatStatus(viewingUser.status)}
                        </span>
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700">
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1.5"><Mail size={12} /> {t('emailAddressLabelText')}</p>
                     <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{viewingUser.email}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700">
                     <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1.5"><Shield size={12} /> {t('assignedRoleLabelText')}</p>
                     <p className="text-sm font-bold text-gray-900 dark:text-white">{formatRoleName(viewingUser.role)}</p>
                  </div>
                  {viewingUser.assignedFacultyId && (
                     <div className="bg-indigo-50 dark:bg-indigo-900/10 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-800/30 md:col-span-2">
                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1 flex items-center gap-1.5"><Building2 size={12} /> {t('assignedFacultyLabelText')}</p>
                        <p className="text-sm font-bold text-indigo-900 dark:text-indigo-100">
                           {faculties.find(f => f.id === viewingUser.assignedFacultyId)?.name || t('unknownFacultyText')}
                        </p>
                     </div>
                  )}
               </div>

               <div>
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2 border-b dark:border-slate-700 pb-2">
                     <History size={14} /> {t('recentActivityHeader')}
                  </h4>
                  <div className="space-y-3 max-h-[200px] overflow-y-auto custom-scrollbar pr-2">
                     {auditLogs.filter(log => log.userId === viewingUser.id).slice(0, 5).map(log => (
                        <div key={log.id} className="flex gap-3 items-start">
                           <div className="w-2 h-2 rounded-full bg-indigo-400 mt-1.5 shrink-0"></div>
                           <div>
                              <p className="text-xs font-bold text-gray-900 dark:text-white">{log.details}</p>
                              <p className="text-[10px] font-medium text-gray-500">{log.timestamp} • {formatActionName(log.action)}</p>
                           </div>
                        </div>
                     ))}
                     {auditLogs.filter(log => log.userId === viewingUser.id).length === 0 && (
                        <p className="text-xs text-gray-500 italic text-center py-4">{t('noRecentActivityMsg')}</p>
                     )}
                  </div>
               </div>

               <div className={`pt-6 border-t dark:border-slate-700 flex justify-between gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <Button 
                     variant="secondary" 
                     onClick={() => {
                        const newStatus = viewingUser.status === 'Locked' ? 'Active' : 'Locked';
                        updateSystemUser({ ...viewingUser, status: newStatus });
                        logAction(newStatus === 'Locked' ? 'ACCOUNT_LOCK' : 'UPDATE', 'User', `${newStatus === 'Locked' ? 'Locked' : 'Unlocked'} user: ${viewingUser.username}`, 'Management -> Users');
                        setViewingUser({ ...viewingUser, status: newStatus });
                     }} 
                     className={`rounded-xl px-6 h-10 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${
                        viewingUser.status === 'Locked' ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-amber-600 bg-amber-50 hover:bg-amber-100'
                     }`}
                  >
                     {viewingUser.status === 'Locked' ? <Unlock size={14} /> : <Lock size={14} />}
                     {viewingUser.status === 'Locked' ? t('unlockAccountBtnLabel') : t('lockAccountBtnLabel')}
                  </Button>
                  <div className="flex gap-3">
                     <Button variant="secondary" onClick={() => setViewingUser(null)} className="rounded-xl px-8 h-10 text-[10px] font-black uppercase">{t('closeInspectionBtnLabel')}</Button>
                     <Button onClick={(e) => { setViewingUser(null); handleOpenEdit(e as any, viewingUser); }} className="rounded-xl px-8 h-10 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                        <Pencil size={14} /> {t('editUserBtnLabel')}
                     </Button>
                  </div>
               </div>
            </div>
         )}
      </Modal>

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
    </div>
  );
};
