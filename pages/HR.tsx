import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '../services/dataService';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { HeaderTabBar } from '../components/HeaderTabBar';
import { Instructor, EmployeeDocument, EmployeeDocumentCategory, LeaveRequest, JobVacancy, Transaction, StaffAttendanceRecord } from '../types';
import { getInitialsAvatar } from '../constants';
import { Button, Input, Modal, Select } from '../components/ui';
import { DeletionAuditModal, DeletionAuditTarget } from '../components/DeletionAuditModal';
import { 
  Users, Briefcase, DollarSign, Search, 
  UserPlus, FileText, CheckCircle2, XCircle, Clock, Plus, Trash2, 
  Pencil, Filter, Download, ChevronDown, UserCheck, ShieldCheck, 
  Receipt, CreditCard, Printer, ArrowUpRight, ArrowRight, LayoutGrid, List, Wallet, X, TableProperties, FileSpreadsheet, Database, FileDown, 
  Zap, FileBadge, Upload, Camera, Calendar, CalendarDays, Eye, 
  Activity, Check, AlertCircle, Hourglass, MapPin,
  TrendingUp, Layers, PieChart as PieChartIcon, Play, Square, Timer,
  Image as ImageIcon, Mail, Phone, Paperclip, ShieldAlert, FileCheck2, Award
} from 'lucide-react';
import { 
  Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

type HRTab = 'Dashboard' | 'Employees' | 'Attendance' | 'Leave Management' | 'Recruitment' | 'Payroll';

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const HR = () => {
  const { 
    instructors, systemUsers, doctors, translators, leaveRequests, jobVacancies, staffAttendance, activeUserShift,
    canAccessTab, canPerformAction,
    addLeaveRequest, updateLeaveRequest,
    addJobVacancy, updateJobVacancy,
    addStaffAttendance, updateStaffAttendance, deleteStaffAttendance,
    startUserShift, endUserShift,
    addTransaction, addInstructor, updateInstructor, transactions, deletionRequests,
    logAction, theme, t, userProfile, currentUser, addNotification, financeSettings
  } = useData();
  const currSym = financeSettings?.currencySymbol || '$';
  const currCode = financeSettings?.currencyCode || 'USD';

  const isRTL = theme?.language === 'ar';
  const currentLang = theme?.language || 'en';
  const tr = (en: string, so: string, ar: string, am: string) => {
    if (currentLang === 'so') return so;
    if (currentLang === 'ar') return ar;
    if (currentLang === 'am') return am;
    return en;
  };

  const allHRTabs = useMemo<HRTab[]>(() => ['Dashboard', 'Employees', 'Attendance', 'Leave Management', 'Recruitment', 'Payroll'], []);
  const allowedHRTabs = useMemo(() => allHRTabs.filter(tab => canAccessTab('hr', tab)), [allHRTabs, canAccessTab]);
  const [activeTab, setActiveTab] = useState<HRTab>(() => allowedHRTabs[0] || 'Dashboard');

  useEffect(() => {
    if (allowedHRTabs.length > 0 && !allowedHRTabs.includes(activeTab)) {
      setActiveTab(allowedHRTabs[0]);
    }
  }, [allowedHRTabs, activeTab]);

  const canWriteCurrent = canPerformAction('hr', activeTab, 'write');
  const canUpdateCurrent = canPerformAction('hr', activeTab, 'update');
  const canExportCurrent = canPerformAction('hr', activeTab, 'export');
  const canImportCurrent = canPerformAction('hr', activeTab, 'import');

  const [searchTerm, setSearchTerm] = useState('');
  
  // Registered Employee Selector Dropdown State
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('All');
  const [isEmployeeDropdownOpen, setIsEmployeeDropdownOpen] = useState(false);
  const [employeeDropdownSearch, setEmployeeDropdownSearch] = useState('');

  // Status Indicator Mapping
  const getStatusLabel = (status: string) => {
    if (currentLang === 'ar') {
      switch (status) {
        case 'Active': return 'نشط';
        case 'On Leave': return 'في إجازة';
        case 'Terminated': return 'منتهية خدمته';
        case 'Suspended': return 'موقوف مؤقتاً';
        case 'Approved': return 'معتمد';
        case 'Rejected': return 'مرفوض';
        case 'Pending': return 'قيد الانتظار';
        case 'Open': return 'شاغرة';
        case 'Closed': return 'مغلقة';
        case 'Draft': return 'مسودة';
        case 'Settled': return 'مدفوع / خالص';
        default: return status;
      }
    }
    if (currentLang === 'so') {
      switch (status) {
        case 'Active': return 'Shaqeynaya';
        case 'On Leave': return 'Fasax Ku Maqan';
        case 'Terminated': return 'Shaqada Ka Tagay';
        case 'Suspended': return 'La Hakiyay';
        case 'Approved': return 'La Aqbalay';
        case 'Rejected': return 'La Diiday';
        case 'Pending': return 'La Sugayo';
        case 'Open': return 'Furan';
        case 'Closed': return 'Xiran';
        case 'Draft': return 'Qabyo';
        case 'Settled': return 'La Bixiyay';
        default: return status;
      }
    }
    if (currentLang === 'am') {
      switch (status) {
        case 'Active': return 'ንቁ';
        case 'On Leave': return 'በፈቃድ ላይ';
        case 'Terminated': return 'አገልግሎቱ ያበቃ';
        case 'Suspended': return 'የታገደ';
        case 'Approved': return 'የፀደቀ';
        case 'Rejected': return 'ውድቅ የተደረገ';
        case 'Pending': return 'በመጠባበቅ ላይ';
        case 'Open': return 'ክፍት';
        case 'Closed': return 'የተዘጋ';
        case 'Draft': return 'ረቂቅ';
        case 'Settled': return 'የተከፈለ';
        default: return status;
      }
    }
    return status;
  };

  const getAttendanceStatusLabel = (status: StaffAttendanceRecord['status']) => {
    switch (status) {
      case 'On Shift': return tr('On Shift', 'Shift Ku Jira', 'في الوردية', 'በፈረቃ ላይ');
      case 'Completed': return tr('Completed', 'Dhammeeyay', 'مكتملة', 'ተጠናቋል');
      case 'Present': return tr('Present', 'Jooga', 'حاضر', 'ተገኝቷል');
      case 'Late': return tr('Late', 'Daahay', 'متأخر', 'ዘግይቷል');
      case 'Absent': return tr('Absent', 'Maqan', 'غائب', 'ቀሪ');
      case 'On Leave': return tr('On Leave', 'Fasax Ku Maqan', 'في إجازة', 'በፈቃድ ላይ');
      default: return status;
    }
  };

  const formatAttendanceTime = (val?: string) => {
    if (!val) return '—';
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return val;
  };

  const formatAttendanceDuration = (rec: StaffAttendanceRecord) => {
    let mins = rec.totalMinutes;
    if (mins === undefined && rec.checkInTime && rec.checkOutTime) {
      const start = new Date(rec.checkInTime).getTime();
      const end = new Date(rec.checkOutTime).getTime();
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
        mins = Math.round((end - start) / 60000);
      }
    }
    if (mins === undefined) {
      return rec.status === 'On Shift' ? tr('In Progress', 'Wuu Socdaa', 'جارية', 'በሂደት ላይ') : '—';
    }
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return hrs > 0 ? `${hrs}h ${rem}m` : `${rem}m`;
  };

  // Leave Type Localization
  const getLeaveTypeLabel = (type: string) => {
    if (currentLang === 'ar') {
      switch (type) {
        case 'Annual': return 'سنوية';
        case 'Sick': return 'مرضية';
        case 'Casual': return 'عارضة';
        case 'Maternity': return 'أمومة ورعاية';
        case 'Study': return 'دراسية وبحثية';
        case 'Unpaid': return 'بدون راتب';
        default: return type;
      }
    }
    if (currentLang === 'so') {
      switch (type) {
        case 'Annual': return 'Sannadle';
        case 'Sick': return 'Xanuun';
        case 'Casual': return 'Caadi';
        case 'Maternity': return 'Umul';
        case 'Study': return 'Waxbarasho';
        case 'Unpaid': return 'Mushaar La\'aan';
        default: return type;
      }
    }
    if (currentLang === 'am') {
      switch (type) {
        case 'Annual': return 'ዓመታዊ';
        case 'Sick': return 'ሕመም';
        case 'Casual': return 'ድንገተኛ';
        case 'Maternity': return 'የወሊድ';
        case 'Study': return 'የትምህርት';
        case 'Unpaid': return 'ያለደመወዝ';
        default: return type;
      }
    }
    return type;
  };

  // Employment Type Localization
  const getJobTypeLabel = (type: string) => {
    if (currentLang === 'ar') {
      switch (type) {
        case 'Full-time': return 'دوام كامل';
        case 'Part-time': return 'دوام جزئي';
        case 'Contract': return 'عقد محدد';
        default: return type;
      }
    }
    if (currentLang === 'so') {
      switch (type) {
        case 'Full-time': return 'Waqti Buuxa';
        case 'Part-time': return 'Waqti Dhiman';
        case 'Contract': return 'Qandaraas';
        default: return type;
      }
    }
    if (currentLang === 'am') {
      switch (type) {
        case 'Full-time': return 'ሙሉ ጊዜ';
        case 'Part-time': return 'የትርፍ ጊዜ';
        case 'Contract': return 'ውል';
        default: return type;
      }
    }
    return type;
  };

  // Tab Label Helper
  const getTabLabel = (tab: HRTab) => {
    switch (tab) {
      case 'Dashboard': return t('tabHRDashboard');
      case 'Employees': return t('tabEmployees');
      case 'Attendance': return t('tabAttendance');
      case 'Leave Management': return t('tabLeaveManagement');
      case 'Recruitment': return t('tabRecruitment');
      case 'Payroll': return t('tabPayroll');
      default: return tab;
    }
  };

  const STAFF_TITLE_OPTIONS = ['Dr.', 'Prof.', 'Mr.', 'Mrs.', 'Ms.', 'Eng.', 'Nurse'];

  const getEmployeeDisplayName = (emp?: { title?: string; firstName?: string; middleName?: string; lastName?: string } | null) => {
    if (!emp) return '';
    const cleanTitle = (emp.title || '').trim();
    const cleanFirst = (emp.firstName || '').trim();
    const cleanMiddle = (emp.middleName || '').trim();
    const cleanLast = (emp.lastName || '').trim();
    return [cleanTitle, cleanFirst, cleanMiddle, cleanLast].filter(Boolean).join(' ');
  };
  
  // Employee Filter State
  const [filterStatus, setFilterStatus] = useState('All');
  const [employeeViewMode, setEmployeeViewMode] = useState<'table' | 'grid'>('table');

  // Import/Export State
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<'input' | 'preview'>('input');
  const [importText, setImportText] = useState('');
  const [parsedImportData, setParsedImportData] = useState<{valid: boolean, data: any, message?: string}[]>([]);

  // Staff Modal
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [viewingStaff, setViewingStaff] = useState<Instructor | null>(null);
  const [deleteAuditTarget, setDeleteAuditTarget] = useState<DeletionAuditTarget | null>(null);

  const pendingHrDeleteIds = useMemo(() => {
    const sets = {
      Instructor: new Set<string>(),
      StaffAttendance: new Set<string>(),
      LeaveRequest: new Set<string>(),
      JobVacancy: new Set<string>(),
      Finance: new Set<string>()
    };
    (deletionRequests || []).forEach(req => {
      if (req.status === 'Pending' && req.entityType in sets) {
        sets[req.entityType as keyof typeof sets].add(req.entityId);
      }
    });
    return sets;
  }, [deletionRequests]);

  const openEmployeeDeletionAudit = (inst: Instructor) => {
    setDeleteAuditTarget({
      entityType: 'Instructor',
      entityId: inst.id,
      entityName: getEmployeeDisplayName(inst),
      subtitle: `${inst.subject || 'Clinical Staff'} · ${inst.email || inst.phone || inst.id.slice(0, 8)}`
    });
  };

  const openAttendanceDeletionAudit = (rec: StaffAttendanceRecord) => {
    setDeleteAuditTarget({
      entityType: 'StaffAttendance',
      entityId: rec.id,
      entityName: `${rec.staffName} — ${rec.date}`,
      subtitle: `${rec.shiftName || 'Shift'} · ${rec.status}`
    });
  };

  const openLeaveDeletionAudit = (leave: LeaveRequest) => {
    const emp = instructors.find(i => i.id === leave.employeeId);
    const empName = emp ? getEmployeeDisplayName(emp) : leave.employeeId;
    setDeleteAuditTarget({
      entityType: 'LeaveRequest',
      entityId: leave.id,
      entityName: `${empName} — ${getLeaveTypeLabel(leave.type)}`,
      subtitle: `${leave.startDate} → ${leave.endDate} (${leave.days}d) · ${leave.status}`
    });
  };

  const openVacancyDeletionAudit = (job: JobVacancy) => {
    setDeleteAuditTarget({
      entityType: 'JobVacancy',
      entityId: job.id,
      entityName: job.title,
      subtitle: `${getJobTypeLabel(job.type)} · ${job.location || 'Main Hospital'} · ${job.status}`
    });
  };

  const openPayrollDeletionAudit = (p: Transaction, empLabel?: string) => {
    setDeleteAuditTarget({
      entityType: 'Finance',
      entityId: p.id,
      entityName: `${empLabel || p.relatedName || p.description || p.id.slice(0, 8)} (${currSym}${p.amount.toLocaleString()})`,
      subtitle: `${p.date} · ${p.description || 'Payroll Disbursement'} · #${p.id.slice(0, 8)}`
    });
  };
  const [previewingStaffDoc, setPreviewingStaffDoc] = useState<EmployeeDocument | null>(null);
  const [staffAvatarUploadError, setStaffAvatarUploadError] = useState<string | null>(null);
  const [staffDocUploadError, setStaffDocUploadError] = useState<string | null>(null);
  const [staffDocDraftTitle, setStaffDocDraftTitle] = useState('');
  const [staffDocDraftCategory, setStaffDocDraftCategory] = useState<EmployeeDocumentCategory>('Medical / Practice License');
  const [staffDocDraftNumber, setStaffDocDraftNumber] = useState('');
  const [staffDocDraftExpiry, setStaffDocDraftExpiry] = useState('');
  const staffAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const staffDocInputRef = useRef<HTMLInputElement | null>(null);
  const [staffFormData, setStaffFormData] = useState<Partial<Instructor>>({
    title: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    faculty: '',
    subject: '',
    salary: 0,
    status: 'Active',
    phone: '',
    program: '',
    joinDate: new Date().toISOString().split('T')[0],
    avatarUrl: '',
    nationalIdOrPassport: '',
    licenseNumber: '',
    issuingAuthority: '',
    licenseIssueDate: '',
    licenseExpiryDate: '',
    workAuthorizationStatus: 'Pending Verification',
    contractType: 'Full-Time Permanent',
    complianceNotes: '',
    documents: []
  });

  // Leave Modal & Filtering
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [leaveFormData, setLeaveFormData] = useState<Partial<LeaveRequest>>({
    employeeId: '', type: 'Annual', startDate: '', endDate: '', reason: '', status: 'Pending'
  });
  const [editingLeaveId, setEditingLeaveId] = useState<string | null>(null);
  const [leaveSearchQuery, setLeaveSearchQuery] = useState('');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState<string>('All');
  const [viewingLeaveDetail, setViewingLeaveDetail] = useState<LeaveRequest | null>(null);

  // Vacancy Modal
  const [isVacancyModalOpen, setIsVacancyModalOpen] = useState(false);
  const [vacancyFormData, setVacancyFormData] = useState<Partial<JobVacancy>>({
    title: '', department: '', type: 'Full-time', location: 'Main Hospital / Tele-Consult', status: 'Open', postedDate: new Date().toISOString().split('T')[0], closingDate: '', description: ''
  });
  const [editingVacancyId, setEditingVacancyId] = useState<string | null>(null);
  const [vacancySearchQuery, setVacancySearchQuery] = useState('');
  const [vacancyStatusFilter, setVacancyStatusFilter] = useState<'All' | 'Open' | 'Closed' | 'Draft'>('All');
  const [vacancyTypeFilter, setVacancyTypeFilter] = useState('All');
  const [viewingVacancyDetail, setViewingVacancyDetail] = useState<JobVacancy | null>(null);

  // Attendance State
  const [overviewAttendanceFilter, setOverviewAttendanceFilter] = useState<'All' | 'On Shift' | 'Today' | 'Alerts'>('All');
  const [attendanceSearchQuery, setAttendanceSearchQuery] = useState('');
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<'All' | StaffAttendanceRecord['status']>('All');
  const [attendanceDateFilter, setAttendanceDateFilter] = useState<string>('');
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [editingAttendanceId, setEditingAttendanceId] = useState<string | null>(null);
  const [attendanceFormData, setAttendanceFormData] = useState<{
    staffId: string;
    date: string;
    shiftName: string;
    checkInHHMM: string;
    checkOutHHMM: string;
    status: StaffAttendanceRecord['status'];
    notes: string;
  }>({
    staffId: '',
    date: new Date().toISOString().split('T')[0],
    shiftName: 'Morning Clinical Shift',
    checkInHHMM: '08:00',
    checkOutHHMM: '',
    status: 'Present',
    notes: ''
  });

  // Payroll Management State
  const [isPayrollModalOpen, setIsPayrollModalOpen] = useState(false);
  const [payrollSearchQuery, setPayrollSearchQuery] = useState('');
  const [payrollSort, setPayrollSort] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [viewingPayrollDetail, setViewingPayrollDetail] = useState<Transaction | null>(null);
  const payrollMonth = new Date().toLocaleString(isRTL ? 'ar-EG' : currentLang === 'so' ? 'so-SO' : 'en-US', { month: 'long', year: 'numeric' });

  // --- Derived Data ---
  const activeEmployees = instructors.filter(i => i.status === 'Active');
  const payrollHistory = transactions.filter(t => t.type === 'Payroll');

  const filteredPayrollHistory = useMemo(() => {
    let list = transactions.filter(t => t.type === 'Payroll');
    
    if (payrollSearchQuery.trim()) {
      const q = payrollSearchQuery.toLowerCase().trim();
      list = list.filter(p => {
        const name = (p.relatedName || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();
        const date = (p.date || '').toLowerCase();
        const amt = String(p.amount || '');
        const emp = instructors.find(i => i.id === p.personId);
        const role = emp ? (emp.subject || '').toLowerCase() : '';
        return name.includes(q) || desc.includes(q) || date.includes(q) || amt.includes(q) || role.includes(q);
      });
    }

    list.sort((a, b) => {
      if (payrollSort === 'newest') return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (payrollSort === 'oldest') return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (payrollSort === 'highest') return (b.amount || 0) - (a.amount || 0);
      if (payrollSort === 'lowest') return (a.amount || 0) - (b.amount || 0);
      return 0;
    });

    return list;
  }, [transactions, payrollSearchQuery, payrollSort, instructors]);

  const filteredInstructors = useMemo(() => {
    return instructors.filter(i => {
      const matchesSelected = selectedEmployeeId === 'All' || i.id === selectedEmployeeId;
      const term = searchTerm.toLowerCase().trim();
      const name = [i.title, i.firstName, i.middleName, i.lastName].filter(Boolean).join(' ').toLowerCase();
      const email = (i.email || '').toLowerCase();
      const subject = (i.subject || '').toLowerCase();
      const phone = (i.phone || '').toLowerCase();

      const matchesSearch = !term || name.includes(term) || email.includes(term) || subject.includes(term) || phone.includes(term);
      const matchesStatus = filterStatus === 'All' || i.status === filterStatus;

      return matchesSelected && matchesSearch && matchesStatus;
    });
  }, [instructors, selectedEmployeeId, searchTerm, filterStatus]);

  const stats = useMemo(() => {
    const totalStaff = instructors.length;
    const activeCount = activeEmployees.length;
    const onLeave = leaveRequests.filter(l => l.status === 'Approved' && new Date(l.endDate) >= new Date()).length;
    const openJobs = jobVacancies.filter(j => j.status === 'Open').length;
    const totalSalary = activeEmployees.reduce((sum, i) => sum + (i.salary || 0), 0);
    return { totalStaff, activeCount, onLeave, openJobs, totalSalary };
  }, [instructors, leaveRequests, jobVacancies, activeEmployees]);

  const payrollStats = useMemo(() => {
    const totalCommitted = stats.totalSalary;
    const totalDisbursedAllTime = payrollHistory.reduce((sum, p) => sum + (p.amount || 0), 0);
    const avgSalary = activeEmployees.length > 0 ? Math.round(totalCommitted / activeEmployees.length) : 0;
    const currentMonthPrefix = new Date().toISOString().slice(0, 7);
    const disbursedThisMonth = payrollHistory
      .filter(p => p.date && p.date.startsWith(currentMonthPrefix))
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    return { totalCommitted, totalDisbursedAllTime, avgSalary, disbursedThisMonth };
  }, [stats.totalSalary, payrollHistory, activeEmployees]);

  const leaveDistribution = useMemo(() => {
    const map: Record<string, { name: string; value: number; days: number; approved: number }> = {};
    const total = leaveRequests.length || 1;
    leaveRequests.forEach(l => { 
      const translated = getLeaveTypeLabel(l.type);
      if (!map[translated]) map[translated] = { name: translated, value: 0, days: 0, approved: 0 };
      map[translated].value += 1;
      map[translated].days += Number(l.days || 0);
      if (l.status === 'Approved') map[translated].approved += 1;
    });
    return Object.values(map)
      .map(item => ({
        ...item,
        sharePct: leaveRequests.length > 0 ? Math.round((item.value / total) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.value - a.value);
  }, [leaveRequests, currentLang]);

  const filteredLeaveRequests = useMemo(() => {
    return leaveRequests.filter(leave => {
      const emp = instructors.find(i => i.id === leave.employeeId);
      const empName = emp ? `${emp.firstName} ${emp.lastName}`.toLowerCase() : '';
      const empRole = emp ? (emp.subject || '').toLowerCase() : '';
      const reason = (leave.reason || '').toLowerCase();
      const q = leaveSearchQuery.toLowerCase().trim();

      const matchesSearch = !q || empName.includes(q) || empRole.includes(q) || reason.includes(q) || leave.type.toLowerCase().includes(q);
      const matchesStatus = leaveStatusFilter === 'All' || leave.status === leaveStatusFilter;
      const matchesType = leaveTypeFilter === 'All' || leave.type === leaveTypeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [leaveRequests, instructors, leaveSearchQuery, leaveStatusFilter, leaveTypeFilter]);

  const filteredJobVacancies = useMemo(() => {
    return jobVacancies.filter(job => {
      const q = vacancySearchQuery.toLowerCase().trim();
      const title = (job.title || '').toLowerCase();
      const loc = (job.location || '').toLowerCase();
      const desc = (job.description || '').toLowerCase();

      const matchesSearch = !q || title.includes(q) || loc.includes(q) || desc.includes(q);
      const matchesStatus = vacancyStatusFilter === 'All' || job.status === vacancyStatusFilter;
      const matchesType = vacancyTypeFilter === 'All' || job.type === vacancyTypeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [jobVacancies, vacancySearchQuery, vacancyStatusFilter, vacancyTypeFilter]);

  const vacancyStats = useMemo(() => {
    const total = jobVacancies.length;
    const open = jobVacancies.filter(j => j.status === 'Open').length;
    const closed = jobVacancies.filter(j => j.status === 'Closed').length;
    const draft = jobVacancies.filter(j => j.status === 'Draft').length;
    const totalApplicants = jobVacancies.reduce((acc, j) => acc + (j.applicantsCount || 0), 0);
    return { total, open, closed, draft, totalApplicants };
  }, [jobVacancies]);

  const leaveStats = useMemo(() => {
    const total = leaveRequests.length;
    const pending = leaveRequests.filter(l => l.status === 'Pending').length;
    const approved = leaveRequests.filter(l => l.status === 'Approved').length;
    const rejected = leaveRequests.filter(l => l.status === 'Rejected').length;
    const totalDaysTaken = leaveRequests.filter(l => l.status === 'Approved').reduce((acc, l) => acc + (l.days || 0), 0);
    return { total, pending, approved, rejected, totalDaysTaken };
  }, [leaveRequests]);

  const filteredStaffAttendance = useMemo(() => {
    const q = attendanceSearchQuery.toLowerCase().trim();
    return [...staffAttendance]
      .filter(rec => {
        const matchesSearch =
          !q ||
          (rec.staffName || '').toLowerCase().includes(q) ||
          (rec.staffRole || '').toLowerCase().includes(q) ||
          (rec.shiftName || '').toLowerCase().includes(q) ||
          (rec.notes || '').toLowerCase().includes(q);
        const matchesStatus = attendanceStatusFilter === 'All' || rec.status === attendanceStatusFilter;
        const matchesDate = !attendanceDateFilter || rec.date === attendanceDateFilter;
        return matchesSearch && matchesStatus && matchesDate;
      })
      .sort((a, b) => new Date(b.checkInTime || b.date).getTime() - new Date(a.checkInTime || a.date).getTime());
  }, [staffAttendance, attendanceSearchQuery, attendanceStatusFilter, attendanceDateFilter]);

  const [isCleanUnregisteredModalOpen, setIsCleanUnregisteredModalOpen] = useState(false);

  const isRegisteredAttendanceRecord = useCallback((rec: StaffAttendanceRecord): boolean => {
    const idSet = new Set<string>();
    const nameSet = new Set<string>();

    (instructors || []).forEach(emp => {
      if (emp.id) idSet.add(emp.id);
      const full = `${emp.firstName || ''} ${emp.lastName || ''}`.trim().toLowerCase();
      const disp = getEmployeeDisplayName(emp).trim().toLowerCase();
      if (full) nameSet.add(full);
      if (disp) nameSet.add(disp);
    });
    (systemUsers || []).forEach(u => {
      if (u.id) idSet.add(u.id);
      const full = (u.fullName || '').trim().toLowerCase();
      if (full) nameSet.add(full);
    });
    (doctors || []).forEach(d => {
      if (d.id) idSet.add(d.id);
      const full = `${d.firstName || ''} ${d.lastName || ''}`.trim().toLowerCase();
      if (full) nameSet.add(full);
    });
    (translators || []).forEach(trItem => {
      if (trItem.id) idSet.add(trItem.id);
      const full = `${trItem.firstName || ''} ${trItem.lastName || ''}`.trim().toLowerCase();
      if (full) nameSet.add(full);
    });

    if (rec.staffId && idSet.has(rec.staffId)) return true;
    if (rec.userId && idSet.has(rec.userId)) return true;
    const recName = (rec.staffName || '').trim().toLowerCase();
    return Boolean(recName && nameSet.has(recName));
  }, [instructors, systemUsers, doctors, translators]);

  const unregisteredAttendanceRecords = useMemo(
    () => (staffAttendance || []).filter(rec => !isRegisteredAttendanceRecord(rec)),
    [staffAttendance, isRegisteredAttendanceRecord]
  );

  const handleConfirmCleanUnregistered = () => {
    unregisteredAttendanceRecords.forEach(rec => {
      deleteStaffAttendance(rec.id);
    });
    setIsCleanUnregisteredModalOpen(false);
  };

  const attendanceStats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const totalLogs = staffAttendance.length;
    const onShift = staffAttendance.filter(r => r.status === 'On Shift').length;
    const completedOrPresentToday = staffAttendance.filter(
      r => r.date === today && (r.status === 'Present' || r.status === 'Completed')
    ).length;
    const lateOrAbsent = staffAttendance.filter(r => r.status === 'Late' || r.status === 'Absent').length;
    return { totalLogs, onShift, completedOrPresentToday, lateOrAbsent };
  }, [staffAttendance]);

  // --- Handlers ---
  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const start = new Date(leaveFormData.startDate!);
    const end = new Date(leaveFormData.endDate!);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;
    
    const data = { ...leaveFormData, days, appliedOn: new Date().toISOString().split('T')[0] } as LeaveRequest;
    
    if (editingLeaveId) updateLeaveRequest({ ...data, id: editingLeaveId });
    else addLeaveRequest({ ...data, id: crypto.randomUUID() });
    
    setIsLeaveModalOpen(false);
  };

  const handleVacancySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...vacancyFormData } as JobVacancy;
    if (editingVacancyId) updateJobVacancy({ ...data, id: editingVacancyId });
    else addJobVacancy({ ...data, id: crypto.randomUUID(), applicantsCount: 0 });
    setIsVacancyModalOpen(false);
  };

  const STAFF_DOCUMENT_CATEGORIES: EmployeeDocumentCategory[] = [
    'National ID / Passport',
    'Medical / Practice License',
    'Academic Degree & Fellowship',
    'Interpreter Certification (CMI)',
    'Employment Contract',
    'Police / Security Clearance',
    'Work Permit & Visa',
    'CV / Resume',
    'Other Legal Document'
  ];

  const getDocumentCategoryLabel = (cat: EmployeeDocumentCategory | string) => {
    switch (cat) {
      case 'National ID / Passport':
        return tr('National ID / Passport', 'Aqoonsi Qaran / Baasaboor', 'الهوية الوطنية / جواز السفر', 'ብሔራዊ መታወቂያ / ፓስፖርት');
      case 'Medical / Practice License':
        return tr('Medical / Practice License', 'Ruqsadda Caafimaadka / Shaqada', 'ترخيص المزاولة الطبية', 'የህክምና / የስራ ፈቃድ');
      case 'Academic Degree & Fellowship':
        return tr('Academic Degree & Fellowship', 'Shahaado Jaamacadeed / Takhasus', 'الشهادة العلمية والزمالة', 'የትምህርት ማስረጃ እና ስፔሻሊቲ');
      case 'Interpreter Certification (CMI)':
        return tr('Interpreter Certification (CMI)', 'Shahaadada Turjumaanka (CMI)', 'شهادة المترجم الطبي المعتمد', 'የህክምና አስተርጓሚ ማረጋገጫ (CMI)');
      case 'Employment Contract':
        return tr('Employment Contract', 'Heshiiska Shaqada', 'عقد التوظيف الرسمي', 'የስራ ውል');
      case 'Police / Security Clearance':
        return tr('Police / Security Clearance', 'Caddeynta Dambi La’aanta', 'شهادة حسن السيرة والسلوك', 'የፖሊስ / የጸጥታ ማረጋገጫ');
      case 'Work Permit & Visa':
        return tr('Work Permit & Visa', 'Ogolaanshaha Shaqada & Fiisaha', 'تصريح العمل والإقامة', 'የስራ ፈቃድ እና ቪዛ');
      case 'CV / Resume':
        return tr('CV / Resume', 'Taariikh Nololeedka (CV)', 'السيرة الذاتية', 'ሲቪ / የስራ ልምድ');
      default:
        return tr('Other Legal Document', 'Dukumiinti Sharci oo Kale', 'وثيقة قانونية أخرى', 'ሌላ ህጋዊ ሰነድ');
    }
  };

  const getWorkAuthMeta = (status?: Instructor['workAuthorizationStatus']) => {
    switch (status) {
      case 'Verified':
        return {
          label: tr('Verified & Compliant', 'La Xaqiijiyay', 'موثق ومستوفٍ للشروط', 'ተረጋግጧል'),
          badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
          headerBadgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
        };
      case 'Expired':
        return {
          label: tr('Expired / Renewal Due', 'Dhacay (Dib-u-cusboonaysiin)', 'منتهي الصلاحية', 'ጊዜው አልፏል'),
          badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
          headerBadgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/30'
        };
      case 'Exempt':
        return {
          label: tr('Exempt / Internal', 'Ka Dhaafan', 'معفى / داخلي', 'ነጻ / የውስጥ'),
          badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
          headerBadgeClass: 'bg-slate-500/20 text-slate-200 border-slate-400/30'
        };
      default:
        return {
          label: tr('Pending Verification', 'Sugaya Xaqiijin', 'قيد المراجعة القانونية', 'ማረጋገጫ በመጠባበቅ ላይ'),
          badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
          headerBadgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/30'
        };
    }
  };

  const getContractTypeLabel = (ct?: Instructor['contractType']) => {
    switch (ct) {
      case 'Specialist Consultant':
        return tr('Specialist Consultant', 'La-taliye Takhasus Leh', 'استشاري متخصص', 'ስፔሻሊስት አማካሪ');
      case 'Fixed-Term Contract':
        return tr('Fixed-Term Contract', 'Qandaraas Xilli Cayiman', 'عقد محدد المدة', 'የተወሰነ ጊዜ ውል');
      case 'Part-Time / On-Call':
        return tr('Part-Time / On-Call', 'Waqti Dhiman / Heegan', 'دوام جزئي / عند الطلب', 'የትርፍ ሰዓት / በጥሪ');
      default:
        return tr('Full-Time Permanent', 'Joogto ah (Full-Time)', 'دوام كامل دائم', 'ሙሉ ጊዜ ቋሚ');
    }
  };

  const formatDocBytes = (bytes: number) => {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const resetStaffDocDraft = () => {
    setStaffDocDraftTitle('');
    setStaffDocDraftCategory('Medical / Practice License');
    setStaffDocDraftNumber('');
    setStaffDocDraftExpiry('');
    setStaffDocUploadError(null);
  };

  const closeStaffModal = () => {
    setIsStaffModalOpen(false);
    setEditingStaffId(null);
    setStaffAvatarUploadError(null);
    resetStaffDocDraft();
  };

  useEffect(() => {
    if (!isStaffModalOpen && !viewingStaff && !previewingStaffDoc) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewingStaffDoc) {
          setPreviewingStaffDoc(null);
        } else if (isStaffModalOpen) {
          closeStaffModal();
        } else if (viewingStaff) {
          setViewingStaff(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isStaffModalOpen, viewingStaff, previewingStaffDoc]);

  const processStaffAvatarFile = (file: File) => {
    setStaffAvatarUploadError(null);
    if (!file.type.startsWith('image/')) {
      setStaffAvatarUploadError(
        tr(
          'Please select a valid image file (PNG, JPG, SVG, or WEBP).',
          'Fadlan dooro fayl sawir ah (PNG, JPG, SVG, WEBP).',
          'يرجى اختيار ملف صورة صالح (PNG أو JPG أو SVG أو WEBP).',
          'እባክዎ ትክክለኛ የምስል ፋይል ይምረጡ (PNG, JPG, SVG, WEBP)።'
        )
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStaffAvatarUploadError(
        tr(
          'Image exceeds 5MB limit. Please choose a smaller photo.',
          'Cabirka sawirku wuxuu ka weyn yahay 5MB. Fadlan dooro mid yar.',
          'يتجاوز حجم الصورة 5 ميجابايت. يرجى اختيار صورة أصغر.',
          'የምስሉ መጠን ከ5MB ይበልጣል። እባክዎ ትንሽ ምስል ይምረጡ።'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type === 'image/svg+xml' && result.length < 180000) {
        setStaffFormData(prev => ({ ...prev, avatarUrl: result }));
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
          setStaffFormData(prev => ({ ...prev, avatarUrl: result }));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        setStaffFormData(prev => ({ ...prev, avatarUrl: canvas.toDataURL('image/jpeg', 0.88) }));
      };
      img.onerror = () => {
        setStaffFormData(prev => ({ ...prev, avatarUrl: result }));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleStaffAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processStaffAvatarFile(file);
    e.target.value = '';
  };

  const processStaffDocumentFiles = (fileList: FileList | File[]) => {
    setStaffDocUploadError(null);
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const allowedExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.doc', '.docx', '.txt'];
    const maxBytes = 3 * 1024 * 1024;

    files.forEach(file => {
      const lowerName = file.name.toLowerCase();
      const isAllowed =
        file.type === 'application/pdf' ||
        file.type.startsWith('image/') ||
        file.type.includes('word') ||
        file.type === 'text/plain' ||
        allowedExtensions.some(ext => lowerName.endsWith(ext));

      if (!isAllowed) {
        setStaffDocUploadError(
          tr(
            `Unsupported file type: "${file.name}". Use PDF, JPG, PNG, WEBP, DOC, or DOCX.`,
            `Nooca faylka lama taageero: "${file.name}". Isticmaal PDF, JPG, PNG, WEBP, ama DOC/DOCX.`,
            `نوع الملف غير مدعوم: "${file.name}". استخدم PDF أو JPG أو PNG أو DOC.`,
            `የማይደገፍ የፋይል አይነት: "${file.name}"። PDF, JPG, PNG, ወይም DOC ይጠቀሙ።`
          )
        );
        return;
      }

      if (file.size > maxBytes) {
        setStaffDocUploadError(
          tr(
            `"${file.name}" exceeds the 3MB document size limit.`,
            `Faylka "${file.name}" wuxuu ka weyn yahay xadka 3MB.`,
            `حجم الملف "${file.name}" يتجاوز الحد المسموح به (3 ميجابايت).`,
            `"${file.name}" ከ3MB የፋይል መጠን ገደብ በላይ ነው።`
          )
        );
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        const cleanFileTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        const newDoc: EmployeeDocument = {
          id: crypto.randomUUID(),
          title: staffDocDraftTitle.trim() || cleanFileTitle || file.name,
          category: staffDocDraftCategory,
          documentNumber: staffDocDraftNumber.trim() || undefined,
          expiryDate: staffDocDraftExpiry || undefined,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
          dataUrl,
          uploadedAt: new Date().toISOString().split('T')[0],
          verified: staffFormData.workAuthorizationStatus === 'Verified'
        };
        setStaffFormData(prev => ({
          ...prev,
          documents: [...(prev.documents || []), newDoc]
        }));
      };
      reader.readAsDataURL(file);
    });

    setStaffDocDraftTitle('');
    setStaffDocDraftNumber('');
    setStaffDocDraftExpiry('');
  };

  const handleStaffDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processStaffDocumentFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleRemoveStaffDocument = (docId: string) => {
    setStaffFormData(prev => ({
      ...prev,
      documents: (prev.documents || []).filter(d => d.id !== docId)
    }));
  };

  const handleToggleStaffDocumentVerified = (docId: string) => {
    setStaffFormData(prev => ({
      ...prev,
      documents: (prev.documents || []).map(d => d.id === docId ? { ...d, verified: !d.verified } : d)
    }));
  };

  const handleDownloadStaffDocument = (docItem: EmployeeDocument) => {
    if (!docItem.dataUrl) return;
    const link = document.createElement('a');
    link.href = docItem.dataUrl;
    link.download = docItem.fileName || `${docItem.title || 'document'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenAddStaff = () => {
    setEditingStaffId(null);
    setStaffAvatarUploadError(null);
    resetStaffDocDraft();
    setStaffFormData({
      title: '',
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      faculty: '',
      subject: '',
      salary: 0,
      status: 'Active',
      phone: '',
      program: '',
      joinDate: new Date().toISOString().split('T')[0],
      avatarUrl: '',
      nationalIdOrPassport: '',
      licenseNumber: '',
      issuingAuthority: '',
      licenseIssueDate: '',
      licenseExpiryDate: '',
      workAuthorizationStatus: 'Pending Verification',
      contractType: 'Full-Time Permanent',
      complianceNotes: '',
      documents: []
    });
    setIsStaffModalOpen(true);
  };

  const handleOpenEditStaff = (inst: Instructor) => {
    setEditingStaffId(inst.id);
    setStaffAvatarUploadError(null);
    resetStaffDocDraft();
    setStaffFormData({
      ...inst,
      title: inst.title || '',
      middleName: inst.middleName || '',
      joinDate: inst.joinDate || new Date().toISOString().split('T')[0],
      avatarUrl: inst.avatarUrl || '',
      nationalIdOrPassport: inst.nationalIdOrPassport || '',
      licenseNumber: inst.licenseNumber || '',
      issuingAuthority: inst.issuingAuthority || '',
      licenseIssueDate: inst.licenseIssueDate || '',
      licenseExpiryDate: inst.licenseExpiryDate || '',
      workAuthorizationStatus: inst.workAuthorizationStatus || 'Pending Verification',
      contractType: inst.contractType || 'Full-Time Permanent',
      complianceNotes: inst.complianceNotes || '',
      documents: inst.documents || []
    });
    setIsStaffModalOpen(true);
  };

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedAvatarUrl = (staffFormData.avatarUrl || '').trim();
    const cleanedDocs = staffFormData.documents || [];
    const payload: Partial<Instructor> = {
      ...staffFormData,
      title: (staffFormData.title || '').trim(),
      firstName: (staffFormData.firstName || '').trim(),
      middleName: (staffFormData.middleName || '').trim(),
      lastName: (staffFormData.lastName || '').trim(),
      avatarUrl: cleanedAvatarUrl,
      joinDate: staffFormData.joinDate || new Date().toISOString().split('T')[0],
      salary: Number(staffFormData.salary) || 0,
      program: (staffFormData.program || '').trim(),
      phone: (staffFormData.phone || '').trim(),
      nationalIdOrPassport: (staffFormData.nationalIdOrPassport || '').trim(),
      licenseNumber: (staffFormData.licenseNumber || '').trim(),
      issuingAuthority: (staffFormData.issuingAuthority || '').trim(),
      licenseIssueDate: staffFormData.licenseIssueDate || '',
      licenseExpiryDate: staffFormData.licenseExpiryDate || '',
      workAuthorizationStatus: staffFormData.workAuthorizationStatus || 'Pending Verification',
      contractType: staffFormData.contractType || 'Full-Time Permanent',
      complianceNotes: (staffFormData.complianceNotes || '').trim(),
      documents: cleanedDocs
    };

    if (editingStaffId) {
      const original = instructors.find(i => i.id === editingStaffId);
      const photoAdded = !original?.avatarUrl && !!cleanedAvatarUrl;
      const photoReplaced = !!original?.avatarUrl && !!cleanedAvatarUrl && original.avatarUrl !== cleanedAvatarUrl;
      const photoRemoved = !!original?.avatarUrl && !cleanedAvatarUrl;
      const originalDocsCount = original?.documents?.length || 0;
      const docsChanged =
        originalDocsCount !== cleanedDocs.length ||
        original?.licenseNumber !== payload.licenseNumber ||
        original?.workAuthorizationStatus !== payload.workAuthorizationStatus ||
        original?.nationalIdOrPassport !== payload.nationalIdOrPassport;

      updateInstructor({ ...payload, id: editingStaffId } as Instructor);
      if (photoAdded) {
        logAction('UPDATE', 'Staff Photo', `Uploaded photo for employee dossier: ${payload.firstName} ${payload.lastName}`, 'HR -> Personnel Media');
      } else if (photoReplaced) {
        logAction('UPDATE', 'Staff Photo', `Updated photo for employee dossier: ${payload.firstName} ${payload.lastName}`, 'HR -> Personnel Media');
      } else if (photoRemoved) {
        logAction('DELETE', 'Staff Photo', `Removed photo for employee dossier: ${payload.firstName} ${payload.lastName}`, 'HR -> Personnel Media');
      }
      if (docsChanged) {
        logAction(
          'UPDATE',
          'Staff Credentials & Documents',
          `Updated legal credentials (${payload.workAuthorizationStatus}) & ${cleanedDocs.length} document(s) for ${payload.firstName} ${payload.lastName}`,
          'HR -> Legal & Compliance'
        );
      }
    } else {
      const newStaff = { ...payload, id: crypto.randomUUID() } as Instructor;
      addInstructor(newStaff);
      if (newStaff.avatarUrl) {
        logAction('CREATE', 'Staff Photo', `Uploaded initial photo for new employee: ${newStaff.firstName} ${newStaff.lastName}`, 'HR -> Personnel Media');
      }
      if ((newStaff.documents && newStaff.documents.length > 0) || newStaff.licenseNumber || newStaff.nationalIdOrPassport) {
        logAction(
          'CREATE',
          'Staff Credentials & Documents',
          `Registered legal credentials & ${newStaff.documents?.length || 0} document(s) for ${newStaff.firstName} ${newStaff.lastName}`,
          'HR -> Legal & Compliance'
        );
      }
    }
    setIsStaffModalOpen(false);
    setEditingStaffId(null);
    setStaffAvatarUploadError(null);
    resetStaffDocDraft();
    setStaffFormData({
      title: '',
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      faculty: '',
      subject: '',
      salary: 0,
      status: 'Active',
      phone: '',
      program: '',
      joinDate: new Date().toISOString().split('T')[0],
      avatarUrl: '',
      nationalIdOrPassport: '',
      licenseNumber: '',
      issuingAuthority: '',
      licenseIssueDate: '',
      licenseExpiryDate: '',
      workAuthorizationStatus: 'Pending Verification',
      contractType: 'Full-Time Permanent',
      complianceNotes: '',
      documents: []
    });
  };

  const toHHMM = (isoOrTime?: string) => {
    if (!isoOrTime) return '';
    if (/^\d{2}:\d{2}$/.test(isoOrTime)) return isoOrTime;
    const d = new Date(isoOrTime);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const handleOpenAddAttendance = () => {
    setEditingAttendanceId(null);
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setAttendanceFormData({
      staffId: instructors[0]?.id || 'current-user',
      date: now.toISOString().split('T')[0],
      shiftName: 'Morning Clinical Shift',
      checkInHHMM: hhmm,
      checkOutHHMM: '',
      status: 'On Shift',
      notes: ''
    });
    setIsAttendanceModalOpen(true);
  };

  const handleOpenEditAttendance = (rec: StaffAttendanceRecord) => {
    setEditingAttendanceId(rec.id);
    setAttendanceFormData({
      staffId: rec.staffId,
      date: rec.date,
      shiftName: rec.shiftName || 'Morning Clinical Shift',
      checkInHHMM: toHHMM(rec.checkInTime) || '08:00',
      checkOutHHMM: toHHMM(rec.checkOutTime),
      status: rec.status,
      notes: rec.notes || ''
    });
    setIsAttendanceModalOpen(true);
  };

  const handleAttendanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const existing = editingAttendanceId ? staffAttendance.find(r => r.id === editingAttendanceId) : undefined;
    const matchedStaff = instructors.find(i => i.id === attendanceFormData.staffId);
    const isSelf = attendanceFormData.staffId === 'current-user';
    const staffName = matchedStaff
      ? getEmployeeDisplayName(matchedStaff)
      : isSelf
      ? userProfile.name
      : existing?.staffName || 'Staff Member';
    const department = matchedStaff?.faculty || existing?.department || '';
    const staffRole = matchedStaff?.subject || (isSelf ? (currentUser?.role || userProfile.role) : existing?.staffRole || 'Staff');

    const dateStr = attendanceFormData.date || new Date().toISOString().split('T')[0];
    const checkInIso = new Date(`${dateStr}T${attendanceFormData.checkInHHMM || '08:00'}:00`).toISOString();
    const checkOutIso = attendanceFormData.checkOutHHMM
      ? new Date(`${dateStr}T${attendanceFormData.checkOutHHMM}:00`).toISOString()
      : undefined;

    let totalMinutes: number | undefined = existing?.totalMinutes;
    if (checkOutIso) {
      const startMs = new Date(checkInIso).getTime();
      const endMs = new Date(checkOutIso).getTime();
      if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs) {
        totalMinutes = Math.round((endMs - startMs) / 60000);
      }
    } else {
      totalMinutes = undefined;
    }

    const record: StaffAttendanceRecord = {
      id: editingAttendanceId || `att-${Date.now()}`,
      staffId: isSelf ? (currentUser?.id || 'current-user') : attendanceFormData.staffId,
      userId: isSelf ? currentUser?.id : existing?.userId,
      staffName,
      staffRole,
      department,
      date: dateStr,
      shiftName: attendanceFormData.shiftName,
      checkInTime: checkInIso,
      checkOutTime: checkOutIso,
      totalMinutes,
      status: attendanceFormData.status,
      notes: attendanceFormData.notes,
      source: existing?.source || 'HR Manual Log'
    };

    if (editingAttendanceId) {
      updateStaffAttendance(record);
    } else {
      addStaffAttendance(record);
    }
    setIsAttendanceModalOpen(false);
    setEditingAttendanceId(null);
  };

  const handleQuickEndStaffShift = (rec: StaffAttendanceRecord) => {
    const now = new Date();
    const startMs = new Date(rec.checkInTime).getTime();
    const totalMinutes = Number.isFinite(startMs)
      ? Math.max(1, Math.round((now.getTime() - startMs) / 60000))
      : undefined;
    updateStaffAttendance({
      ...rec,
      checkOutTime: now.toISOString(),
      totalMinutes,
      status: 'Completed'
    });
  };

  const runPayroll = () => {
    const date = new Date().toISOString().split('T')[0];
    const preferredGateway =
      financeSettings?.paymentIntegrations?.find(g => g.status === 'Active' && g.providerName === 'Bank Transfer')?.providerName ||
      financeSettings?.paymentIntegrations?.find(g => g.status === 'Active')?.providerName ||
      'Bank Transfer';
    activeEmployees.forEach(emp => {
      addTransaction({
        id: crypto.randomUUID(),
        date,
        type: 'Payroll',
        category: 'Salary',
        amount: emp.salary || 0,
        description: isRTL ? `مسير رواتب ${payrollMonth}` : `Salary for ${payrollMonth}`,
        personId: emp.id,
        relatedName: `${emp.firstName} ${emp.lastName}`,
        status: 'Settled',
        paymentMethod: preferredGateway
      } as Transaction);
    });
    setIsPayrollModalOpen(false);
  };

  // --- Import Engine ---
  const downloadTemplate = () => {
    let headers = '';
    let filename = '';
    
    if (activeTab === 'Employees') {
        headers = 'FirstName,LastName,Email,Role,Salary,Status';
        filename = 'staff_template.csv';
    } else if (activeTab === 'Leave Management') {
        headers = 'EmployeeEmail,Type,StartDate,EndDate,Reason,Status';
        filename = 'leave_template.csv';
    } else if (activeTab === 'Recruitment') {
        headers = 'Title,Type,Location,Status,ClosingDate';
        filename = 'vacancy_template.csv';
    } else if (activeTab === 'Payroll') {
        headers = 'Date,EmployeeEmail,Amount,Description,Status';
        filename = 'payroll_history_template.csv';
    }

    const blob = new Blob([headers], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => setImportText(event.target?.result as string);
    reader.readAsText(file);
  };

  const parseImportData = () => {
    if (!importText.trim()) return;
    const lines = importText.split(/\r\n|\n/);
    const results = lines.map(line => {
       if (!line.trim() || line.toLowerCase().startsWith('firstname') || line.toLowerCase().startsWith('title') || line.toLowerCase().startsWith('employee') || line.toLowerCase().startsWith('date')) return null;
       const parts = line.split(/[,\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
       
       if (activeTab === 'Employees') {
          if (parts.length < 3) return { valid: false, data: null, message: isRTL ? 'تنسيق غير صالح' : 'Invalid format' };
          const [f, l, e, sub, sal, stat] = parts;
          return { valid: true, data: { firstName: f, lastName: l, email: e, faculty: '', subject: sub, salary: parseFloat(sal)||0, status: stat||'Active' } };
       } else if (activeTab === 'Leave Management') {
          const [email, type, start, end, reason, status] = parts;
          const emp = instructors.find(i => i.email.toLowerCase() === email.toLowerCase());
          if (!emp) return { valid: false, data: null, message: isRTL ? `البريد ${email} غير موجود` : `Email ${email} not found` };
          const days = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 3600 * 24)) + 1;
          return { valid: true, data: { employeeId: emp.id, type, startDate: start, endDate: end, days, reason, status: status||'Pending', appliedOn: new Date().toISOString().split('T')[0] } };
       } else if (activeTab === 'Recruitment') {
          const [title, type, loc, stat, close] = parts;
          return { valid: true, data: { title, department: '', type, location: loc, status: stat||'Open', closingDate: close, postedDate: new Date().toISOString().split('T')[0], applicantsCount: 0 } };
       } else if (activeTab === 'Payroll') {
          const [date, email, amount, desc, status] = parts;
          const emp = instructors.find(i => i.email.toLowerCase() === email.toLowerCase());
          return { valid: true, data: { date, amount: parseFloat(amount), description: desc, status: status||'Settled', type: 'Payroll', category: 'Salary', personId: emp?.id, relatedName: emp ? `${emp.firstName} ${emp.lastName}` : email } };
       }
       return null;
    }).filter(Boolean) as any[];
    
    setParsedImportData(results);
    setImportStep('preview');
  };

  const confirmImport = () => {
    parsedImportData.filter(p => p.valid).forEach(p => {
       const id = crypto.randomUUID();
       if (activeTab === 'Employees') addInstructor({ ...p.data, id });
       else if (activeTab === 'Leave Management') addLeaveRequest({ ...p.data, id });
       else if (activeTab === 'Recruitment') addJobVacancy({ ...p.data, id });
       else if (activeTab === 'Payroll') addTransaction({ ...p.data, id });
    });
    setIsImportModalOpen(false);
    setImportText('');
    setParsedImportData([]);
    setImportStep('input');
  };

  // --- Export Engine ---
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: any[][] = [];
    
    if (activeTab === 'Employees') {
        headers = ['Title', 'First Name', 'Middle Name', 'Last Name', 'Email', 'Role / Position', 'Salary', 'Status'];
        rows = instructors.map(i => [i.title || '', i.firstName, i.middleName || '', i.lastName, i.email, i.subject, i.salary, i.status]);
    } else if (activeTab === 'Attendance') {
        headers = ['Staff Name', 'Role', 'Date', 'Shift', 'Check-In', 'Check-Out', 'Duration', 'Status', 'Notes'];
        rows = filteredStaffAttendance.map(a => [
          a.staffName,
          a.staffRole || '',
          a.date,
          a.shiftName || '',
          formatAttendanceTime(a.checkInTime),
          formatAttendanceTime(a.checkOutTime),
          formatAttendanceDuration(a),
          a.status,
          a.notes || ''
        ]);
    } else if (activeTab === 'Leave Management') {
        headers = ['Employee', 'Type', 'Start', 'End', 'Days', 'Status'];
        rows = leaveRequests.map(l => {
            const emp = instructors.find(i => i.id === l.employeeId);
            return [emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown', l.type, l.startDate, l.endDate, l.days, l.status];
        });
    } else if (activeTab === 'Recruitment') {
        headers = ['Title', 'Type', 'Location', 'Status', 'Applicants'];
        rows = jobVacancies.map(j => [j.title, j.type, j.location, j.status, j.applicantsCount]);
    } else if (activeTab === 'Payroll') {
        headers = ['Date', 'Person', 'Description', 'Amount', 'Status'];
        rows = payrollHistory.map(p => [p.date, p.relatedName, p.description, p.amount, p.status]);
    }

    const csvContent = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTab}_Export.csv`;
    a.click();
    setIsExportMenuOpen(false);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF('landscape');
    const primary = [79, 70, 229] as [number, number, number];
    doc.setFillColor(primary[0], primary[1], primary[2]);
    doc.rect(0, 0, 297, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22); doc.text(`HR Report: ${getTabLabel(activeTab)}`, 14, 25);
    doc.setFontSize(10); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 35);
    doc.setTextColor(0, 0, 0);

    let head: any[] = [];
    let body: any[] = [];

    if (activeTab === 'Employees') {
        head = [[t('firstNameLabel') + ' & ' + t('lastNameLabel'), t('institutionalEmailLabel'), t('rolePositionLabel'), t('monthlySalaryLabel'), t('statusLabel')]];
        body = instructors.map(i => [getEmployeeDisplayName(i), i.email, i.subject, `${currSym}${i.salary}`, getStatusLabel(i.status)]);
    } else if (activeTab === 'Attendance') {
        head = [[tr('Staff Member', 'Shaqaalaha', 'الموظف', 'ሰራተኛ'), tr('Role', 'Xilka', 'الدور الوظيفي', 'የስራ ድርሻ'), t('colDate'), tr('Shift', 'Shift-ka', 'الوردية', 'ፈረቃ'), tr('Check-In', 'Soo-gelitaan', 'الحضور', 'መግቢያ'), tr('Check-Out', 'Bixitaan', 'الانصراف', 'መውጫ'), tr('Duration', 'Muddada', 'المدة', 'ቆይታ'), t('statusLabel')]];
        body = filteredStaffAttendance.map(a => [
          a.staffName,
          a.staffRole || '—',
          a.date,
          a.shiftName || '—',
          formatAttendanceTime(a.checkInTime),
          formatAttendanceTime(a.checkOutTime),
          formatAttendanceDuration(a),
          getAttendanceStatusLabel(a.status)
        ]);
    } else if (activeTab === 'Leave Management') {
        head = [[t('colEmployee'), t('colType'), t('colDuration'), t('reasonLabel'), t('colStatus')]];
        body = leaveRequests.map(l => {
            const emp = instructors.find(i => i.id === l.employeeId);
            return [emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown', getLeaveTypeLabel(l.type), `${l.startDate} to ${l.endDate}`, l.reason, getStatusLabel(l.status)];
        });
    } else if (activeTab === 'Recruitment') {
        head = [[t('jobTitleLabel'), t('employmentTypeLabel'), tr('Location', 'Goobta', 'الموقع', 'ቦታ'), t('statusLabel'), t('applicantsCountLabel').replace(': {n}', '')]];
        body = jobVacancies.map(j => [j.title, getJobTypeLabel(j.type), j.location || 'Main Hospital', getStatusLabel(j.status), j.applicantsCount]);
    } else if (activeTab === 'Payroll') {
        head = [[t('colDate'), t('colBeneficiary'), t('colDescription'), t('colAmount'), t('statusLabel')]];
        body = payrollHistory.map(p => [p.date, p.relatedName, p.description, `${currSym}${p.amount}`, getStatusLabel(p.status)]);
    }

    autoTable(doc, { startY: 50, head, body, theme: 'grid', headStyles: { fillColor: primary } });
    doc.save(`${activeTab}_Report.pdf`);
    setIsExportMenuOpen(false);
  };

  if (allowedHRTabs.length === 0) return <div className="p-10 text-center text-gray-400 font-bold">{isRTL ? 'غير مصرح بالدخول' : 'Access Restricted'}</div>;

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-8 pb-20 animate-in fade-in duration-500 ${isRTL ? 'text-right' : 'text-left'}`}>
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col gap-3.5 sm:gap-5 relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 w-full relative z-10">
           <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
             <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 shrink-0 ring-2 sm:ring-4 ring-indigo-500/10 mt-0.5 sm:mt-0">
                <Briefcase size={22} className="sm:w-7 sm:h-7" />
             </div>
             <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{theme?.language === 'so' ? 'Shaqaalaha Caafimaadka' : 'Clinical & Administrative HR'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/60 border border-slate-200/60 dark:border-slate-600/60">
                    <ShieldCheck size={11} className="text-emerald-500" />
                    <span>Staff Compliance</span>
                  </span>
                </div>
                <h2 className="text-base sm:text-2xl lg:text-3xl font-black text-gray-900 dark:text-white tracking-tight leading-snug sm:leading-tight">{t('hrManagement')}</h2>
                <p className="text-[11px] sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-0.5 max-w-3xl line-clamp-2 sm:line-clamp-none">{t('hrSubtitle')}</p>
             </div>
           </div>
           <HeaderBannerImage badgeText={theme?.language === 'so' ? 'Shaqaalaha Caafimaadka' : theme?.language === 'ar' ? 'الموارد البشرية الطبية' : theme?.language === 'am' ? 'የህክምና የሰው ኃይል' : 'Medical Staff & HR'} />
        </div>
        
        <HeaderTabBar
          tabs={allowedHRTabs.map((tab) => {
            const iconMap: Record<HRTab, React.ElementType> = {
              Dashboard: Activity,
              Employees: Users,
              Attendance: Clock,
              'Leave Management': CalendarDays,
              Recruitment: Briefcase,
              Payroll: Wallet,
            };
            return {
              id: tab,
              label: getTabLabel(tab),
              icon: iconMap[tab],
            };
          })}
          activeTab={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setSearchTerm('');
          }}
          primaryColor={theme?.primaryColor}
        />
      </div>

      {/* DASHBOARD TAB */}
      {activeTab === 'Dashboard' && (() => {
         const pendingLeaves = leaveRequests.filter(l => l.status === 'Pending');
         const openJobsList = jobVacancies.filter(j => j.status === 'Open');

         return (
            <div className="space-y-6 sm:space-y-8 animate-in slide-in-from-bottom-4">
               
               {/* 1. Executive Operations Header Banner */}
               <div className="bg-gradient-to-br from-slate-900 via-indigo-950/95 to-slate-900 p-5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl text-white shadow-lg shadow-slate-950/20 relative overflow-hidden border border-indigo-500/20 dark:border-slate-700/80">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent" />
                  <div className={`pointer-events-none absolute -top-24 ${isRTL ? '-left-16' : '-right-16'} w-72 h-72 rounded-full bg-indigo-500/15 blur-3xl`} />
                  <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5 sm:gap-6">
                     <div className="space-y-2.5 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                           <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-400/25 text-[11px] font-bold text-indigo-200 tracking-wide whitespace-nowrap">
                              <Activity size={13} className="text-indigo-300 shrink-0" />
                              <span>{theme?.language === 'so' ? 'Hogaanka Kormeerka Shaqaalaha' : isRTL ? 'مركز القيادة والعمليات البشرية' : 'Workforce Command Center'}</span>
                           </span>
                           <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/25 text-[11px] font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                              <span>{stats.activeCount} {theme?.language === 'so' ? 'Shaqaale Firfircoon' : isRTL ? 'نشط' : 'Active Personnel'}</span>
                           </span>
                        </div>
                        <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
                           {theme?.language === 'so' ? 'Kormeerka & Maamulka Guud ee HR' : isRTL ? 'لوحة تحكم الموارد البشرية والكوادر الطبية' : 'Healthcare HR & Operations Overview'}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed font-normal max-w-xl">
                           {theme?.language === 'so' 
                              ? 'Dulmar buuxa oo ku saabsan dhammaan shaqaalaha rugta caafimaadka, codsiyada fasaxyada sugaya, jagooyinka shaqaaleysiinta, iyo mushaharka.'
                              : isRTL 
                              ? 'نظرة عامة متكاملة على الكوادر الطبية والمترجمين، وطلبات الإجازات المعلقة، والوظائف الشاغرة ومسير الرواتب.'
                              : 'Real-time overview of medical personnel, interpreters, pending leave approvals, active recruitment, and payroll status.'}
                        </p>
                     </div>

                     {/* Fast Action Buttons */}
                     <div className="grid grid-cols-1 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-2.5 shrink-0 w-full xl:w-auto">
                        {canWriteCurrent && (
                           <button
                              type="button"
                              onClick={handleOpenAddStaff}
                              className="h-10 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs tracking-wide transition-all active:scale-95 flex items-center justify-center gap-2 shadow-sm shadow-indigo-950/40 cursor-pointer whitespace-nowrap"
                           >
                              <UserPlus size={15} className="shrink-0" />
                              <span>{t('addStaffBtn') || 'Add Staff'}</span>
                           </button>
                        )}
                        <button
                           type="button"
                           onClick={() => {
                              setEditingLeaveId(null);
                              setLeaveFormData({ employeeId: '', type: 'Annual', startDate: '', endDate: '', reason: '', status: 'Pending' });
                              setIsLeaveModalOpen(true);
                           }}
                           className="h-10 px-4 bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 rounded-xl font-bold text-xs tracking-wide transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap backdrop-blur-xs"
                        >
                           <Clock size={14} className="text-amber-300 shrink-0" />
                           <span>{theme?.language === 'so' ? 'Codsi Fasax' : isRTL ? 'طلب إجازة' : 'Request Leave'}</span>
                        </button>
                        <button
                           type="button"
                           onClick={() => {
                              setEditingVacancyId(null);
                              setVacancyFormData({ title: '', department: '', type: 'Full-time', location: 'Main Hospital / Tele-Consult', status: 'Open', postedDate: new Date().toISOString().split('T')[0], closingDate: '', description: '' });
                              setIsVacancyModalOpen(true);
                           }}
                           className="h-10 px-4 bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 rounded-xl font-bold text-xs tracking-wide transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap backdrop-blur-xs"
                        >
                           <Briefcase size={14} className="text-emerald-300 shrink-0" />
                           <span>{theme?.language === 'so' ? 'Daabac Boos' : isRTL ? 'إعلان وظيفة' : 'Post Job'}</span>
                        </button>
                     </div>
                  </div>
               </div>

               {/* 2. Interactive KPI Overview Cards (4 cards, 2 col mobile, 4 col desktop) */}
               <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
                  {/* Card 1: Total Staff */}
                  <div 
                     onClick={() => setActiveTab('Employees')}
                     className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden group select-none"
                  >
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                           {t('totalStaff')}
                        </span>
                        <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                           <Users size={18} />
                        </div>
                     </div>
                     <div className="text-2xl sm:text-3xl font-black font-mono text-blue-600 dark:text-blue-400">
                        {stats.totalStaff}
                     </div>
                     <div className="flex items-center justify-between mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5 truncate">
                           <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                           <span>{stats.activeCount} {theme?.language === 'so' ? 'firfircoon' : 'active'}</span>
                        </span>
                        <ArrowUpRight size={13} className="text-slate-400 group-hover:text-blue-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                     </div>
                  </div>

                  {/* Card 2: On Leave */}
                  <div 
                     onClick={() => setActiveTab('Leave Management')}
                     className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500 shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden group select-none"
                  >
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                           {t('onLeave')}
                        </span>
                        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                           <Clock size={18} />
                        </div>
                     </div>
                     <div className="text-2xl sm:text-3xl font-black font-mono text-amber-600 dark:text-amber-400">
                        {stats.onLeave}
                     </div>
                     <div className="flex items-center justify-between mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5 truncate">
                           <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                           <span>{pendingLeaves.length} {theme?.language === 'so' ? 'sugaya' : 'pending'}</span>
                        </span>
                        <ArrowUpRight size={13} className="text-slate-400 group-hover:text-amber-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                     </div>
                  </div>

                  {/* Card 3: Open Positions */}
                  <div 
                     onClick={() => setActiveTab('Recruitment')}
                     className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden group select-none"
                  >
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                           {t('openPositions')}
                        </span>
                        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform relative">
                           <Briefcase size={18} />
                           {stats.openJobs > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />}
                        </div>
                     </div>
                     <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                        {stats.openJobs}
                     </div>
                     <div className="flex items-center justify-between mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5 truncate">
                           <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                           <span>{theme?.language === 'so' ? 'Jagooyin furan' : 'Hiring active'}</span>
                        </span>
                        <ArrowUpRight size={13} className="text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                     </div>
                  </div>

                  {/* Card 4: Monthly Payroll */}
                  <div 
                     onClick={() => setActiveTab('Payroll')}
                     className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden group select-none"
                  >
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                           {t('monthlyPayroll')}
                        </span>
                        <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                           <DollarSign size={18} />
                        </div>
                     </div>
                     <div className="text-2xl sm:text-3xl font-black font-mono text-indigo-600 dark:text-indigo-400">
                        <span dir="ltr">{currSym}{stats.totalSalary.toLocaleString()}</span>
                     </div>
                     <div className="flex items-center justify-between mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5 truncate">
                           <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                           <span>{theme?.language === 'so' ? 'Taariikhda 28-ka' : 'Cycle 28th'}</span>
                        </span>
                        <ArrowUpRight size={13} className="text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                     </div>
                  </div>
               </div>

               {/* 3. Operational Queues & Live Action Widgets Grid */}
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                  
                  {/* Widget 1: Pending Leave Approvals Queue */}
                  <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs flex flex-col justify-between">
                     <div>
                        <div className="flex items-center justify-between mb-4">
                           <div className="flex items-center gap-2.5">
                              <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                                 <Clock size={16} />
                              </div>
                              <div>
                                 <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                                    {theme?.language === 'so' ? 'Codsiyada Fasaxa ee Sugaya Ansixinta' : isRTL ? 'طلبات الإجازة بانتظار الاعتماد' : 'Pending Leave Approvals'}
                                 </h4>
                                 <p className="text-[11px] text-slate-400">
                                    {pendingLeaves.length} {theme?.language === 'so' ? 'codsi oo u baahan go\'aan maamul' : isRTL ? 'طلبات تتطلب اتخاذ إجراء' : 'actionable requests awaiting clearance'}
                                 </p>
                              </div>
                           </div>
                           <button 
                              type="button"
                              onClick={() => setActiveTab('Leave Management')}
                              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex items-center gap-1 shrink-0"
                           >
                              <span>{theme?.language === 'so' ? 'Eeg Dhammaan' : 'View All'}</span>
                              <ChevronDown size={12} className={isRTL ? 'rotate-90' : '-rotate-90'} />
                           </button>
                        </div>

                        {pendingLeaves.length > 0 ? (
                           <div className="space-y-2.5">
                              {pendingLeaves.slice(0, 3).map(leave => {
                                 const emp = instructors.find(i => i.id === leave.employeeId);
                                 return (
                                    <div 
                                       key={leave.id} 
                                       className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-amber-200 dark:hover:border-amber-800/40 transition-colors"
                                    >
                                       <div className="flex items-center gap-2.5 min-w-0">
                                          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border border-indigo-100 dark:border-indigo-800/60">
                                             {emp?.avatarUrl ? <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover" /> : <span>{emp?.firstName[0] || 'S'}</span>}
                                          </div>
                                          <div className="min-w-0">
                                             <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                {emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown Staff'}
                                             </p>
                                             <p className="text-[10px] text-slate-400 truncate">
                                                {getLeaveTypeLabel(leave.type)} • {leave.days} {theme?.language === 'so' ? 'maalmood' : 'days'} ({leave.startDate})
                                             </p>
                                          </div>
                                       </div>

                                       {/* Fast Action in Queue */}
                                       {canUpdateCurrent && (
                                          <div className="flex items-center gap-1.5 shrink-0">
                                             <button
                                                type="button"
                                                onClick={() => updateLeaveRequest({ ...leave, status: 'Approved' })}
                                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 transition-colors cursor-pointer"
                                                title={theme?.language === 'so' ? 'Aqbal' : 'Approve'}
                                             >
                                                <CheckCircle2 size={16} />
                                             </button>
                                             <button
                                                type="button"
                                                onClick={() => updateLeaveRequest({ ...leave, status: 'Rejected' })}
                                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                                                title={theme?.language === 'so' ? 'Diid' : 'Reject'}
                                             >
                                                <XCircle size={16} />
                                             </button>
                                          </div>
                                       )}
                                    </div>
                                 );
                              })}
                           </div>
                        ) : (
                           <div className="py-8 text-center bg-slate-50/60 dark:bg-slate-900/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                              <CheckCircle2 size={28} className="mx-auto mb-2 text-emerald-500 opacity-80" />
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                 {theme?.language === 'so' ? 'Dhammaan codsiyada fasaxa waa la xalliyay!' : isRTL ? 'كافة طلبات الإجازات معتمدة ولا توجد طلبات معلقة' : 'All leave requests are cleared!'}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                 {theme?.language === 'so' ? 'Ma jiraan codsiyo sugaya ansixin xilligan.' : 'No personnel leaves awaiting clearance.'}
                              </p>
                           </div>
                        )}
                     </div>

                     <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                        <span>{theme?.language === 'so' ? 'Wadarta Codsiyada Taariikheed:' : 'Total Historical Leaves:'} <strong>{leaveRequests.length}</strong></span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">{leaveRequests.filter(l => l.status === 'Approved').length} {theme?.language === 'so' ? 'la ansixiyay' : 'cleared'}</span>
                     </div>
                  </div>

                  {/* Widget 2: Active Open Vacancies */}
                  <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-6 shadow-xs flex flex-col justify-between">
                     <div>
                        <div className="flex items-center justify-between mb-4">
                           <div className="flex items-center gap-2.5">
                              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                                 <Briefcase size={16} />
                              </div>
                              <div>
                                 <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                                    {theme?.language === 'so' ? 'Boosaska Shaqo ee Firfircoon' : isRTL ? 'الوظائف الشاغرة المفتوحة' : 'Active Recruitment Vacancies'}
                                 </h4>
                                 <p className="text-[11px] text-slate-400">
                                    {openJobsList.length} {theme?.language === 'so' ? 'jago oo furan hadda' : isRTL ? 'شواغر وظيفية تستقبل الطلبات' : 'open job postings accepting applicants'}
                                 </p>
                              </div>
                           </div>
                           <button 
                              type="button"
                              onClick={() => setActiveTab('Recruitment')}
                              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex items-center gap-1 shrink-0"
                           >
                              <span>{theme?.language === 'so' ? 'Eeg Dhammaan' : 'View All'}</span>
                              <ChevronDown size={12} className={isRTL ? 'rotate-90' : '-rotate-90'} />
                           </button>
                        </div>

                        {openJobsList.length > 0 ? (
                           <div className="space-y-2.5">
                              {openJobsList.slice(0, 3).map(job => (
                                 <div 
                                    key={job.id}
                                    onClick={() => setActiveTab('Recruitment')}
                                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-800 transition-colors cursor-pointer group"
                                 >
                                    <div className="min-w-0">
                                       <div className="flex items-center gap-2 mb-0.5">
                                          <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                                             {job.title}
                                          </p>
                                          <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 shrink-0">
                                             {getJobTypeLabel(job.type)}
                                          </span>
                                       </div>
                                       <p className="text-[10px] text-slate-400 truncate">
                                          {job.location || tr('Main Hospital / Tele-Consult', 'Cisbitaalka Guud', 'المستشفى الرئيسي', 'ዋና ሆስፒታል')} • {theme?.language === 'so' ? 'Xiritaanka:' : 'Closing:'} {job.closingDate || 'Until filled'}
                                       </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                       <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
                                          <Users size={12} />
                                          <span>{job.applicantsCount}</span>
                                       </span>
                                    </div>
                                 </div>
                              ))}
                           </div>
                        ) : (
                           <div className="py-8 text-center bg-slate-50/60 dark:bg-slate-900/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                              <Briefcase size={28} className="mx-auto mb-2 text-slate-400 opacity-60" />
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                 {theme?.language === 'so' ? 'Ma jiraan jagooyin furan xilligan' : 'No active vacancies right now'}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                 {theme?.language === 'so' ? 'Guji "+ Daabac Boos" si aad jago cusub ugu darto.' : 'Click "+ Post Job" to publish a new opening.'}
                              </p>
                           </div>
                        )}
                     </div>

                     <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                        <span>{theme?.language === 'so' ? 'Wadarta Codsadayaasha Guud:' : 'Total Candidates Applied:'} <strong>{jobVacancies.reduce((acc, j) => acc + (j.applicantsCount || 0), 0)}</strong></span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">{jobVacancies.length} {theme?.language === 'so' ? 'jago guud' : 'total postings'}</span>
                     </div>
                  </div>

               </div>

               {/* 4. Attendance Overview & Leave Analytics Section */}
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                  {/* Staff Attendance & Live Shift Roster Overview */}
                  {(() => {
                     const todayStr = new Date().toISOString().split('T')[0];
                     const overviewAttendanceRecords = [...staffAttendance]
                        .filter(rec => {
                           if (overviewAttendanceFilter === 'On Shift') return rec.status === 'On Shift';
                           if (overviewAttendanceFilter === 'Today') return rec.date === todayStr;
                           if (overviewAttendanceFilter === 'Alerts') return rec.status === 'Late' || rec.status === 'Absent';
                           return true;
                        })
                        .sort((a, b) => new Date(b.checkInTime || b.date).getTime() - new Date(a.checkInTime || a.date).getTime());

                     const getAttendanceBadgeTokens = (status: StaffAttendanceRecord['status']) => {
                        switch (status) {
                           case 'On Shift':
                              return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60';
                           case 'Completed':
                           case 'Present':
                              return 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/60';
                           case 'Late':
                              return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60';
                           case 'Absent':
                              return 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60';
                           default:
                              return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';
                        }
                     };

                     return (
                        <div className="bg-white dark:bg-slate-800/95 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4">
                           <div className="space-y-4">
                              {/* Header */}
                              <div className="flex items-start justify-between gap-3">
                                 <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 tracking-wide mb-0.5">
                                       {tr('Workforce Attendance', 'Diiwaanka Joogitaanka Shaqaalaha', 'متابعة الحضور والانصراف', 'የሰራተኞች ክትትል')}
                                    </p>
                                    <h3 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                                       {tr('Attendance & Live Shift Roster', 'Joogitaanka & Shift-yada Shaqaalaha', 'الحضور والورديات المباشرة', 'የክትትል እና የፈረቃ ሁኔታ')}
                                    </h3>
                                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                       {tr(
                                          'Active staff on duty, today check-ins, and shift logs',
                                          'Shaqaalaha shaqada ku jira, soo-gelitaanka maanta, iyo diiwaanka shift-yada',
                                          'الموظفون في الخدمة حالياً وسجلات الحضور اليومي',
                                          'አሁን በስራ ላይ ያሉ ሰራተኞች እና የዛሬ መዝገቦች'
                                       )}
                                    </p>
                                 </div>
                                 <div className="flex items-center gap-2 shrink-0">
                                    {allowedHRTabs.includes('Attendance') && (
                                       <button
                                          type="button"
                                          onClick={() => setActiveTab('Attendance')}
                                          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                                       >
                                          <span>{tr('View All', 'Eeg Dhammaan', 'عرض الكل', 'ሁሉንም ይመልከቱ')}</span>
                                          <ChevronDown size={12} className={isRTL ? 'rotate-90' : '-rotate-90'} />
                                       </button>
                                    )}
                                    <div className="p-2.5 sm:p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 shrink-0">
                                       <Timer size={20} />
                                    </div>
                                 </div>
                              </div>

                              {/* Executive Summary Strip */}
                              <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60">
                                 <div className="flex flex-wrap items-center gap-4 min-w-0">
                                    <div>
                                       <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                          {tr('On Shift', 'Hadda Shaqaynaya', 'على رأس العمل', 'በፈረቃ ላይ')}
                                       </span>
                                       <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                          {attendanceStats.onShift}
                                       </span>
                                    </div>
                                    <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                                    <div>
                                       <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                          {tr('Today Verified', 'Maanta Sax ah', 'مكتمل اليوم', 'ዛሬ የተረጋገጠ')}
                                       </span>
                                       <span className="text-sm sm:text-base font-black text-blue-600 dark:text-blue-400 tabular-nums">
                                          {attendanceStats.completedOrPresentToday}
                                       </span>
                                    </div>
                                    <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                                    <div>
                                       <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                          {tr('Late / Absent', 'Daahay / Maqan', 'تأخر / غياب', 'መዘግየት / መቅረት')}
                                       </span>
                                       <span className="text-sm sm:text-base font-black text-amber-600 dark:text-amber-400 tabular-nums">
                                          {attendanceStats.lateOrAbsent}
                                       </span>
                                    </div>
                                 </div>

                                 <div className="flex items-center gap-2 shrink-0">
                                    {activeUserShift ? (
                                       <button
                                          type="button"
                                          onClick={() => {
                                             endUserShift();
                                             addNotification({
                                                title: tr('Shift Ended', 'Shift-ka waa la dhammeeyay', 'تم إنهاء الوردية', 'ፈረቃ ተጠናቋል'),
                                                message: `${userProfile.name} clocked out.`,
                                                type: 'info'
                                             });
                                          }}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                                       >
                                          <Square size={10} className="fill-current" />
                                          <span>{tr('End Shift', 'Dhammee Shift', 'إنهاء الوردية', 'ፈረቃ ጨርስ')}</span>
                                       </button>
                                    ) : (
                                       <button
                                          type="button"
                                          onClick={() => {
                                             startUserShift();
                                             addNotification({
                                                title: tr('Shift Started', 'Shift-ka waa la bilaabay', 'تم بدء الوردية', 'ፈረቃ ተጀምሯል'),
                                                message: `${userProfile.name} clocked in.`,
                                                type: 'success'
                                             });
                                          }}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                                       >
                                          <Play size={10} className="fill-current" />
                                          <span>{tr('Start Shift', 'Bilow Shift', 'بدء الوردية', 'ፈረቃ ጀምር')}</span>
                                       </button>
                                    )}
                                 </div>
                              </div>

                              {/* Interactive Segmented Filter + Quick Log Shift */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                 <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 overflow-x-auto">
                                    {([
                                       { id: 'All', label: tr('All', 'Dhammaan', 'الكل', 'ሁሉም') },
                                       { id: 'On Shift', label: tr('On Shift', 'Shaqada Ku Jira', 'على رأس العمل', 'በስራ ላይ') },
                                       { id: 'Today', label: tr('Today', 'Maanta', 'اليوم', 'ዛሬ') },
                                       { id: 'Alerts', label: tr('Late / Absent', 'Daahay / Maqan', 'تأخر / غياب', 'መዘግየት') }
                                    ] as const).map(tabOpt => (
                                       <button
                                          key={tabOpt.id}
                                          type="button"
                                          onClick={() => setOverviewAttendanceFilter(tabOpt.id)}
                                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                             overviewAttendanceFilter === tabOpt.id
                                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                          }`}
                                       >
                                          {tabOpt.label}
                                       </button>
                                    ))}
                                 </div>

                                 {canWriteCurrent && (
                                    <button
                                       type="button"
                                       onClick={handleOpenAddAttendance}
                                       className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                       <Plus size={12} />
                                       <span>{tr('Log Attendance', 'Diiwaangeli Joogitaan', 'تسجيل حضور', 'ክትትል መዝግብ')}</span>
                                    </button>
                                 )}
                              </div>

                              {/* Attendance Feed */}
                              {overviewAttendanceRecords.length > 0 ? (
                                 <div className="space-y-2.5">
                                    {overviewAttendanceRecords.slice(0, 4).map(rec => {
                                       const initials = (rec.staffName || 'S')
                                          .split(' ')
                                          .filter(Boolean)
                                          .slice(0, 2)
                                          .map(part => part[0])
                                          .join('')
                                          .toUpperCase();
                                       return (
                                          <div
                                             key={rec.id}
                                             onClick={() => {
                                                if (canUpdateCurrent) {
                                                   handleOpenEditAttendance(rec);
                                                } else if (allowedHRTabs.includes('Attendance')) {
                                                   setActiveTab('Attendance');
                                                }
                                             }}
                                             className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
                                          >
                                             <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0 border border-indigo-100 dark:border-indigo-800/60">
                                                   {initials}
                                                </div>
                                                <div className="min-w-0">
                                                   <div className="flex items-center gap-2 min-w-0">
                                                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                         {rec.staffName}
                                                      </p>
                                                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${getAttendanceBadgeTokens(rec.status)}`}>
                                                         {getAttendanceStatusLabel(rec.status)}
                                                      </span>
                                                   </div>
                                                   <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                      {rec.staffRole || tr('Clinical Staff', 'Shaqaale Caafimaad', 'كادر طبي', 'የህክምና ሰራተኛ')}
                                                      <span aria-hidden="true"> · </span>
                                                      <span>{rec.shiftName || 'Clinical Shift'}</span>
                                                   </p>
                                                </div>
                                             </div>

                                             <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                                                <div className={isRTL ? 'text-left' : 'text-right'}>
                                                   <div className="text-[11px] font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums" dir="ltr">
                                                      {formatAttendanceTime(rec.checkInTime)}
                                                      {rec.checkOutTime ? ` – ${formatAttendanceTime(rec.checkOutTime)}` : ''}
                                                   </div>
                                                   <div className="text-[10px] font-mono text-slate-400 tabular-nums" dir="ltr">
                                                      {rec.date} · {formatAttendanceDuration(rec)}
                                                   </div>
                                                </div>

                                                {rec.status === 'On Shift' && canUpdateCurrent && (
                                                   <button
                                                      type="button"
                                                      onClick={() => handleQuickEndStaffShift(rec)}
                                                      className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                                                   >
                                                      {tr('Check Out', 'Bax', 'انصراف', 'ውጣ')}
                                                   </button>
                                                )}
                                             </div>
                                          </div>
                                       );
                                    })}
                                 </div>
                              ) : (
                                 <div className="py-8 px-4 text-center bg-slate-50/60 dark:bg-slate-900/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                                    <UserCheck size={28} className="mx-auto mb-2 text-slate-400 opacity-60" />
                                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                       {tr('No matching attendance logs found', 'Ma jiraan diiwaan joogitaan oo ku habboon', 'لا توجد سجلات حضور مطابقة حالياً', 'ተዛማጅ የክትትል መዝገብ አልተገኘም')}
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5 mb-3">
                                       {tr('Start a shift or record staff attendance to monitor duty coverage.', 'Bilow shift ama diiwaangeli joogitaanka shaqaalaha.', 'ابدأ وردية أو سجل الحضور لمتابعة المناوبات.', 'ፈረቃ ይጀምሩ ወይም የሰራተኞችን ክትትል ይመዝግቡ።')}
                                    </p>
                                    {canWriteCurrent && (
                                       <button
                                          type="button"
                                          onClick={handleOpenAddAttendance}
                                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer"
                                       >
                                          <Plus size={13} />
                                          <span>{tr('Log Attendance Entry', 'Ku Dar Joogitaan', 'إضافة سجل حضور', 'ክትትል መዝግብ')}</span>
                                       </button>
                                    )}
                                 </div>
                              )}
                           </div>

                           {/* Footer */}
                           <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                              <span>
                                 {tr('Total Recorded Shifts:', 'Wadarta Shift-yada:', 'إجمالي الورديات:', 'ጠቅላላ ፈረቃዎች:')}{' '}
                                 <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{attendanceStats.totalLogs}</strong>
                              </span>
                              {allowedHRTabs.includes('Attendance') && (
                                 <button
                                    type="button"
                                    onClick={() => setActiveTab('Attendance')}
                                    className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                                 >
                                    {tr('Manage Full Attendance Roster →', 'Maamul Diiwaanka Buuxa →', 'إدارة سجل الحضور الكامل →', 'ሙሉ መዝገብ አስተዳድር →')}
                                 </button>
                              )}
                           </div>
                        </div>
                     );
                  })()}

                  {/* Leave Distribution */}
                  <div className="bg-white dark:bg-slate-800/95 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4">
                     <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                           <div className="flex items-center gap-2 mb-1">
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                 <Layers size={11} />
                                 {tr('Leave Analytics', 'Falanqaynta Fasaxyada', 'تحليلات الإجازات', 'የፈቃድ ትንተና')}
                              </span>
                           </div>
                           <h3 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                              {t('leaveRequestsBreakdown')}
                           </h3>
                           <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {tr('Absence distribution, approved leave days & clearance ratio', 'Noocyada fasaxyada, maalmaha la qaatay, iyo heerka ansixinta', 'تصنيف الإجازات المعتمدة وإجمالي أيام الغياب', 'የፈቃድ አይነቶች፣ የተፈቀዱ ቀናት እና የማጽደቅ ምጣኔ')}
                           </p>
                        </div>
                        <div className="p-2.5 sm:p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/50 shrink-0">
                           <PieChartIcon size={20} />
                        </div>
                     </div>

                     {/* Inline Executive Summary Strip */}
                     <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center gap-4 min-w-0">
                           <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                 {tr('Approval Rate', 'Heerka Ansixinta', 'نسبة الاعتماد', 'የማጽደቅ ምጣኔ')}
                              </span>
                              <div className="flex items-center gap-1.5">
                                 <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                                    {leaveStats.total > 0 ? Math.round((leaveStats.approved / leaveStats.total) * 100) : 0}%
                                 </span>
                                 <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 tabular-nums">
                                    {leaveStats.approved}/{leaveStats.total}
                                 </span>
                              </div>
                           </div>
                           <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                           <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                 {tr('Approved Days', 'Maalmaha Fasaxa', 'الأيام المعتمدة', 'የተፈቀዱ ቀናት')}
                              </span>
                              <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                                 {leaveStats.totalDaysTaken} <span className="text-xs font-bold text-slate-400">{tr('days', 'maalmo', 'يوم', 'ቀናት')}</span>
                              </span>
                           </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40 text-amber-700 dark:text-amber-300 text-[10px] font-black uppercase shrink-0 tabular-nums">
                           {leaveStats.pending} {tr('Pending', 'Sugaya', 'معلق', 'በመጠባበቅ')}
                        </span>
                     </div>

                     {leaveDistribution.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 flex-1 min-h-0">
                           <div className="sm:col-span-5 h-[200px] sm:h-[220px] relative" dir="ltr">
                              <ResponsiveContainer width="100%" height="100%">
                                 <PieChart>
                                    <Pie 
                                       data={leaveDistribution} 
                                       dataKey="value" 
                                       nameKey="name" 
                                       cx="50%" 
                                       cy="50%" 
                                       innerRadius={54} 
                                       outerRadius={78} 
                                       paddingAngle={4}
                                       stroke="none"
                                    >
                                       {leaveDistribution.map((_, index) => (
                                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                       ))}
                                    </Pie>
                                    <RechartsTooltip 
                                       content={({ active, payload }) => {
                                          if (!active || !payload || !payload.length) return null;
                                          const item = payload[0]?.payload;
                                          return (
                                             <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl px-3.5 py-2.5 shadow-2xl text-white min-w-[170px]">
                                                <p className="text-[11px] font-black text-slate-200 mb-1.5 border-b border-slate-700/70 pb-1">
                                                   {item?.name}
                                                </p>
                                                <div className="space-y-1 text-xs">
                                                   <div className="flex items-center justify-between gap-4">
                                                      <span className="text-slate-400 font-bold">{tr('Requests', 'Codsiyo', 'الطلبات', 'ጥያቄዎች')}</span>
                                                      <span className="font-black text-white tabular-nums">{item?.value} ({item?.sharePct}%)</span>
                                                   </div>
                                                   <div className="flex items-center justify-between gap-4">
                                                      <span className="text-slate-400 font-bold">{tr('Total Days', 'Maalmaha', 'إجمالي الأيام', 'ጠቅላላ ቀናት')}</span>
                                                      <span className="font-black text-purple-300 tabular-nums">{item?.days}</span>
                                                   </div>
                                                </div>
                                             </div>
                                          );
                                       }}
                                    />
                                 </PieChart>
                              </ResponsiveContainer>
                              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                 <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                                    {tr('Requests', 'Codsiyo', 'الطلبات', 'ጥያቄዎች')}
                                 </span>
                                 <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                                    {leaveRequests.length}
                                 </span>
                              </div>
                           </div>

                           <div className="sm:col-span-7 space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                              {leaveDistribution.map((entry, index) => {
                                 const color = PIE_COLORS[index % PIE_COLORS.length];
                                 return (
                                    <div key={entry.name} className="space-y-1">
                                       <div className="flex items-center justify-between gap-2 text-xs">
                                          <span className="flex items-center gap-2 min-w-0 font-bold text-slate-700 dark:text-slate-200">
                                             <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                             <span className="truncate">{entry.name}</span>
                                          </span>
                                          <span className="flex items-center gap-2 shrink-0 font-black tabular-nums text-slate-900 dark:text-white">
                                             <span>{entry.value}</span>
                                             <span className="text-[10px] font-bold text-slate-400">({entry.days}d)</span>
                                             <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 w-9 text-right">{entry.sharePct}%</span>
                                          </span>
                                       </div>
                                       <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-900/70 overflow-hidden">
                                          <div
                                             className="h-full rounded-full transition-all duration-500"
                                             style={{ width: `${Math.max(5, entry.sharePct)}%`, backgroundColor: color }}
                                          />
                                       </div>
                                    </div>
                                 );
                              })}
                           </div>
                        </div>
                     ) : (
                        <div className="h-[220px] flex flex-col items-center justify-center text-slate-400 gap-2">
                           <Calendar size={30} className="opacity-40" />
                           <p className="text-xs font-bold">{tr('No leave requests logged', 'Ma jiraan codsiyo fasax ah', 'لا توجد طلبات إجازة مسجلة', 'ምንም የፈቃድ ጥያቄዎች የሉም')}</p>
                        </div>
                     )}
                  </div>
               </div>

            </div>
         );
      })()}
      
      {/* EMPLOYEES TAB */}
      {activeTab === 'Employees' && (
         <div className="space-y-4 sm:space-y-6 animate-in slide-in-from-right-4">
            
            {/* Top Interactive KPI Cards Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
               {/* Card 1: Total Personnel */}
               <div 
                  onClick={() => { setFilterStatus('All'); setSelectedEmployeeId('All'); }}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                     filterStatus === 'All' && selectedEmployeeId === 'All'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 border-indigo-500'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${filterStatus === 'All' && selectedEmployeeId === 'All' ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {t('totalStaff')}
                     </span>
                     <div className={`p-2.5 rounded-xl transition-colors ${
                        filterStatus === 'All' && selectedEmployeeId === 'All'
                           ? 'bg-indigo-700/60 text-white'
                           : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                     }`}>
                        <Users size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono">
                     {instructors.length}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${filterStatus === 'All' && selectedEmployeeId === 'All' ? 'bg-white' : 'bg-indigo-500'}`} />
                     <span className={filterStatus === 'All' && selectedEmployeeId === 'All' ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}>
                        {theme?.language === 'so' ? 'Dhammaan shaqaalaha' : isRTL ? 'كافة الكادر المسجل' : 'All Registered Personnel'}
                     </span>
                  </div>
               </div>

               {/* Card 2: Active Personnel */}
               <div 
                  onClick={() => setFilterStatus('Active')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                     filterStatus === 'Active'
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 border-emerald-500'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-600'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${filterStatus === 'Active' ? 'text-emerald-100' : 'text-slate-400'}`}>
                        {theme?.language === 'so' ? 'Shaqaalaha Shaqada Ku Jira' : isRTL ? 'الموظفون على رأس العمل' : 'Active Duty'}
                     </span>
                     <div className={`p-2.5 rounded-xl transition-colors relative ${
                        filterStatus === 'Active'
                           ? 'bg-emerald-700/60 text-white'
                           : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                     }`}>
                        <UserCheck size={18} />
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                     </div>
                  </div>
                  <div className={`text-2xl sm:text-3xl font-black font-mono ${filterStatus === 'Active' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>
                     {instructors.filter(i => i.status === 'Active').length}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${filterStatus === 'Active' ? 'bg-white' : 'bg-emerald-500'}`} />
                     <span className={filterStatus === 'Active' ? 'text-emerald-100' : 'text-emerald-600 dark:text-emerald-400'}>
                        {theme?.language === 'so' ? 'Shaqada ku jira hadda' : isRTL ? 'متاح ومباشر للعمل' : 'Currently Active'}
                     </span>
                  </div>
               </div>

               {/* Card 3: On Leave */}
               <div 
                  onClick={() => setFilterStatus('On Leave')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                     filterStatus === 'On Leave'
                        ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20 border-amber-500'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-600'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${filterStatus === 'On Leave' ? 'text-amber-100' : 'text-slate-400'}`}>
                        {t('onLeave')}
                     </span>
                     <div className={`p-2.5 rounded-xl transition-colors ${
                        filterStatus === 'On Leave'
                           ? 'bg-amber-700/60 text-white'
                           : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                     }`}>
                        <Clock size={18} />
                     </div>
                  </div>
                  <div className={`text-2xl sm:text-3xl font-black font-mono ${filterStatus === 'On Leave' ? 'text-white' : 'text-amber-600 dark:text-amber-400'}`}>
                     {instructors.filter(i => i.status === 'On Leave').length}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${filterStatus === 'On Leave' ? 'bg-white' : 'bg-amber-400'}`} />
                     <span className={filterStatus === 'On Leave' ? 'text-amber-100' : 'text-amber-600 dark:text-amber-400'}>
                        {theme?.language === 'so' ? 'Fasax la ansixiyay' : isRTL ? 'إجازة رسمية معتمدة' : 'Authorized Leaves'}
                     </span>
                  </div>
               </div>

               {/* Card 4: Inactive / Terminated */}
               <div 
                  onClick={() => setFilterStatus('Terminated')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                     filterStatus === 'Terminated'
                        ? 'bg-rose-700 text-white shadow-md border-rose-600'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-600'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${filterStatus === 'Terminated' ? 'text-rose-100' : 'text-slate-400'}`}>
                        {theme?.language === 'so' ? 'Shaqada Ka Tagay / Hakiyay' : isRTL ? 'منتهية خدمتهم' : 'Terminated / Inactive'}
                     </span>
                     <div className={`p-2.5 rounded-xl transition-colors ${
                        filterStatus === 'Terminated'
                           ? 'bg-rose-800/80 text-white'
                           : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                     }`}>
                        <XCircle size={18} />
                     </div>
                  </div>
                  <div className={`text-2xl sm:text-3xl font-black font-mono ${filterStatus === 'Terminated' ? 'text-white' : 'text-rose-600 dark:text-rose-400'}`}>
                     {instructors.filter(i => i.status === 'Terminated' || i.status === 'Suspended').length}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${filterStatus === 'Terminated' ? 'bg-white' : 'bg-rose-500'}`} />
                     <span className={filterStatus === 'Terminated' ? 'text-rose-100' : 'text-slate-500 dark:text-slate-400'}>
                        {theme?.language === 'so' ? 'Diiwaanka aan shaqeyneyn' : isRTL ? 'سجلات غير نشطة' : 'Archived records'}
                     </span>
                  </div>
               </div>
            </div>

            {/* Selected Employee Focused Banner */}
            {selectedEmployeeId !== 'All' && (() => {
               const selectedEmp = instructors.find(i => i.id === selectedEmployeeId);
               if (!selectedEmp) return null;
               return (
                  <div className="p-3.5 sm:p-4 bg-indigo-50/90 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-3 animate-in fade-in shadow-xs">
                     <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-md shrink-0 border border-indigo-200 dark:border-indigo-700">
                           {selectedEmp.avatarUrl ? (
                              <img src={selectedEmp.avatarUrl} alt="" className="w-full h-full object-cover" />
                           ) : (
                              <span>{selectedEmp.firstName[0]}</span>
                           )}
                        </div>
                        <div>
                           <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">{t('selectedEmployeeBadge')}</span>
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${selectedEmp.status === 'Active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-rose-100 text-rose-700'}`}>
                                 {getStatusLabel(selectedEmp.status)}
                              </span>
                           </div>
                           <h4 className="text-sm sm:text-base font-black text-gray-900 dark:text-white">
                              {getEmployeeDisplayName(selectedEmp)} <span className="text-gray-500 dark:text-gray-400 font-normal text-xs">• {selectedEmp.subject || tr('Clinical Staff', 'Shaqaale Caafimaad', 'كادر طبي', 'ሰራተኛ')}</span>
                           </h4>
                        </div>
                     </div>
                     <div className="flex items-center gap-2">
                        <button
                           type="button"
                           onClick={() => setViewingStaff(selectedEmp)}
                           className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold uppercase tracking-wider rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                           <Eye size={14} />
                           <span>{t('viewDossier')}</span>
                        </button>
                        <button
                           type="button"
                           onClick={() => setSelectedEmployeeId('All')}
                           className="px-3 py-2 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 text-[11px] font-bold uppercase tracking-wider rounded-xl border border-gray-200 dark:border-slate-700 transition-all flex items-center gap-1 cursor-pointer"
                        >
                           <X size={13} /> <span>{t('showAllBtn')}</span>
                        </button>
                     </div>
                  </div>
               );
            })()}

            {/* Filter & Actions Responsive Toolbar */}
            <div className="bg-white/95 dark:bg-slate-900/80 p-2.5 sm:p-3.5 lg:p-4 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3 lg:gap-4 transition-all">
               {/* Search bar + count pill */}
               <div className="flex flex-row items-center gap-2 sm:gap-3 flex-1 min-w-0 w-full lg:w-auto">
                  <div className="relative flex-1 min-w-0 group">
                     <Search className={`absolute ${isRTL ? 'right-3 sm:right-3.5' : 'left-3 sm:left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors pointer-events-none`} size={16} />
                     <input 
                        type="text" 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        placeholder={
                           theme?.language === 'so' 
                              ? 'Raadi magaca shaqaalaha, xilka ama iimaylka...' 
                              : isRTL 
                              ? 'البحث باسم الموظف، التخصص أو البريد...' 
                              : 'Search staff by name, role, or email...'
                        } 
                        className={`w-full h-10 sm:h-11 ${isRTL ? 'pr-10 sm:pr-11 pl-9' : 'pl-10 sm:pl-11 pr-9'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:truncate focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none transition-all shadow-xs`}
                     />
                     {searchTerm && (
                        <button
                           type="button"
                           onClick={() => setSearchTerm('')}
                           className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer`}
                        >
                           <X size={14} />
                        </button>
                     )}
                  </div>
                  
                  {/* Count Pill */}
                  <div className="h-10 sm:h-11 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 bg-slate-50 dark:bg-slate-800/90 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs shrink-0 select-none">
                     <Users size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                     <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <span className="sm:hidden font-mono font-bold text-xs text-slate-700 dark:text-slate-200">{filteredInstructors.length}</span>
                        <span className="hidden sm:inline">{filteredInstructors.length} {theme?.language === 'so' ? 'Shaqaale' : isRTL ? 'موظف' : 'Staff'}</span>
                     </span>
                  </div>
               </div>

               {/* Filter Dropdowns, View Switch & Action Buttons */}
               <div className="grid grid-cols-2 sm:flex sm:flex-row items-center gap-2 sm:gap-2.5 lg:gap-3 shrink-0 w-full lg:w-auto">
                  {/* Status Filter */}
                  <select
                     value={filterStatus}
                     onChange={e => setFilterStatus(e.target.value)}
                     className={`h-10 sm:h-11 ${isRTL ? 'pr-3 pl-8' : 'pl-3 pr-8'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-xs`}
                  >
                     <option value="All">{theme?.language === 'so' ? 'Dhammaan Xaaladaha' : isRTL ? 'كافة الحالات' : 'All Statuses'}</option>
                     <option value="Active">{getStatusLabel('Active')}</option>
                     <option value="On Leave">{getStatusLabel('On Leave')}</option>
                     <option value="Terminated">{getStatusLabel('Terminated')}</option>
                  </select>

                  {/* View Mode Switcher (Table vs Grid Cards) */}
                  <div className="col-span-2 sm:col-span-auto w-full sm:w-auto flex items-center bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700 h-10 sm:h-11 shrink-0 shadow-2xs">
                     <button
                        type="button"
                        onClick={() => setEmployeeViewMode('table')}
                        className={`flex-1 sm:flex-initial h-full px-3 sm:px-3.5 rounded-lg sm:rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                           employeeViewMode === 'table'
                              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50'
                        }`}
                        title={theme?.language === 'so' ? 'Muuqaalka Shaxda' : 'Table View'}
                     >
                        <List size={15} />
                        <span className="text-[11px] uppercase tracking-wider">{theme?.language === 'so' ? 'Shax' : 'Table'}</span>
                     </button>
                     <button
                        type="button"
                        onClick={() => setEmployeeViewMode('grid')}
                        className={`flex-1 sm:flex-initial h-full px-3 sm:px-3.5 rounded-lg sm:rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                           employeeViewMode === 'grid'
                              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50'
                        }`}
                        title={theme?.language === 'so' ? 'Muuqaalka Kaadhadhka' : 'Cards View'}
                     >
                        <LayoutGrid size={15} />
                        <span className="text-[11px] uppercase tracking-wider">{theme?.language === 'so' ? 'Kaadh' : 'Cards'}</span>
                     </button>
                  </div>

                  {/* Import / Export Group */}
                  {(canImportCurrent || canExportCurrent) && (
                     <div className="col-span-2 sm:col-span-1 flex items-center justify-between bg-slate-50 dark:bg-slate-800/90 h-10 sm:h-11 px-1 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs">
                        {canImportCurrent && (
                           <button 
                              type="button"
                              onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} 
                              className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              title={t('bulkImport')}
                           >
                              <TableProperties size={14} />
                              <span className="hidden md:inline">{t('bulkImport')}</span>
                           </button>
                        )}
                        {canImportCurrent && canExportCurrent && <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />}
                        {canExportCurrent && (
                           <div className="relative">
                              <button 
                                 type="button"
                                 onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} 
                                 className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              >
                                 <Download size={14} />
                                 <span>{t('exportLabel')}</span>
                                 <ChevronDown size={11} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                              </button>
                              {isExportMenuOpen && (
                                 <div className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-2 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-30 border border-slate-100 dark:border-slate-700 p-1 animate-in fade-in zoom-in-95`}>
                                    <button onClick={handleExportCSV} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileSpreadsheet size={13} className="text-emerald-500" />
                                       <span>{t('exportCsv')}</span>
                                    </button>
                                    <button onClick={handleExportPDF} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileDown size={13} className="text-rose-500" />
                                       <span>{t('exportPdf')}</span>
                                    </button>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}

                  {/* Add Staff Button */}
                  {canWriteCurrent && (
                     <Button 
                        onClick={handleOpenAddStaff} 
                        className="col-span-2 sm:col-span-1 h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl sm:rounded-2xl shadow-sm sm:shadow-md shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase text-[10px] sm:text-xs tracking-wider transition-all active:scale-95 group flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                     >
                        <UserPlus size={16} className="group-hover:scale-110 transition-transform shrink-0" />
                        <span className="truncate">{t('addStaffBtn')}</span>
                     </Button>
                  )}
               </div>
            </div>

            {/* Display View: Table vs Card Grid */}
            {employeeViewMode === 'table' ? (
               <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                     <table className={`w-full ${isRTL ? 'text-right' : 'text-left'} border-collapse`}>
                        <thead className="bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-700/80">
                           <tr>
                              <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('colEmployee')}</th>
                              <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('rolePositionLabel')}</th>
                              <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('joinedLabel')}</th>
                              <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('statusLabel')}</th>
                              <th className={`px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`}>{t('monthlySalaryLabel')}</th>
                              <th className={`px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`}>{t('colActions')}</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                           {filteredInstructors.map(inst => {
                              const statusBadgeClass = (() => {
                                 switch (inst.status) {
                                    case 'Active': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60';
                                    case 'On Leave': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60';
                                    case 'Terminated': return 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60';
                                    default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
                                 }
                              })();

                              return (
                                 <tr 
                                    key={inst.id}
                                    onClick={() => setViewingStaff(inst)}
                                    className="hover:bg-indigo-50/30 dark:hover:bg-slate-700/30 transition-colors cursor-pointer group"
                                 >
                                    {/* Personnel Name & Avatar */}
                                    <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                       <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 border border-indigo-100 dark:border-indigo-800/60 group-hover:scale-105 transition-transform shadow-xs">
                                             {inst.avatarUrl ? (
                                                <img src={inst.avatarUrl} alt="" className="w-full h-full object-cover" />
                                             ) : (
                                                <span>{inst.firstName[0]}{inst.lastName[0]}</span>
                                             )}
                                          </div>
                                          <div className="min-w-0">
                                             <div className="flex items-center gap-1.5">
                                                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                                                   {getEmployeeDisplayName(inst)}
                                                </p>
                                                {inst.avatarUrl && (
                                                   <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                                                )}
                                             </div>
                                             <p className="text-[10px] text-slate-400 truncate">
                                                {inst.email || 'staff@medibridge.internal'}
                                             </p>
                                          </div>
                                       </div>
                                    </td>

                                    {/* Role / Position */}
                                    <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                       <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                          {inst.subject || (theme?.language === 'so' ? 'Khabiir Caafimaad' : 'Clinical Specialist')}
                                       </p>
                                       <p className="text-[10px] text-slate-400">
                                          {inst.program || 'Hospital Facilitation'}
                                       </p>
                                    </td>

                                    {/* Joined Date */}
                                    <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                       <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                                          <Calendar size={13} className="text-slate-400 shrink-0" />
                                          <span dir="ltr">{inst.joinDate || '2025-01-15'}</span>
                                       </div>
                                    </td>

                                     {/* Status */}
                                    <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                       <div className="flex flex-col items-start gap-1">
                                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 ${statusBadgeClass}`}>
                                             <span className={`w-1.5 h-1.5 rounded-full ${inst.status === 'Active' ? 'bg-emerald-500 animate-pulse' : inst.status === 'On Leave' ? 'bg-amber-500' : 'bg-rose-500'}`} />
                                             <span>{getStatusLabel(inst.status)}</span>
                                          </span>
                                          {pendingHrDeleteIds.Instructor.has(inst.id) && (
                                             <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                                                {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                                             </span>
                                          )}
                                       </div>
                                    </td>

                                    {/* Salary */}
                                    <td className={`px-4 sm:px-6 py-3.5 whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`}>
                                       <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                                          <span dir="ltr">{currSym}{inst.salary?.toLocaleString() || '0'}</span>
                                       </span>
                                    </td>

                                    {/* Actions */}
                                    <td className={`px-4 sm:px-6 py-3.5 whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`} onClick={e => e.stopPropagation()}>
                                       <div className={`flex items-center ${isRTL ? 'justify-start' : 'justify-end'} gap-1.5`}>
                                          <button 
                                             type="button"
                                             onClick={() => setViewingStaff(inst)}
                                             className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                             title={theme?.language === 'so' ? 'Eeg Dossier-ka' : 'View Profile'}
                                          >
                                             <Eye size={15} />
                                          </button>

                                          {canUpdateCurrent && (
                                             <button 
                                                type="button"
                                                onClick={() => handleOpenEditStaff(inst)}
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                                title={t('editLabel') || 'Edit'}
                                             >
                                                <Pencil size={15} />
                                             </button>
                                          )}

                                          {canWriteCurrent && (
                                             <button 
                                                type="button"
                                                onClick={() => openEmployeeDeletionAudit(inst)}
                                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                                   pendingHrDeleteIds.Instructor.has(inst.id)
                                                      ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                                      : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700'
                                                }`}
                                                title={
                                                   pendingHrDeleteIds.Instructor.has(inst.id)
                                                      ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                                      : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                                                }
                                             >
                                                <Trash2 size={15} />
                                             </button>
                                          )}
                                       </div>
                                    </td>
                                 </tr>
                              );
                           })}

                           {filteredInstructors.length === 0 && (
                              <tr>
                                 <td colSpan={6} className="py-16 text-center text-slate-400">
                                    <div className="max-w-xs mx-auto space-y-2">
                                       <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2">
                                          <Users size={24} />
                                       </div>
                                       <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                          {theme?.language === 'so' ? 'Lama helin shaqaale ku habboon raadinta' : isRTL ? 'لم يتم العثور على موظفين مطابقين' : 'No personnel found'}
                                       </p>
                                       <p className="text-xs text-slate-400">
                                          {theme?.language === 'so' ? 'Wax ka beddel raadinta ama xulashada shaandhada.' : 'Try adjusting your search criteria or filter options.'}
                                       </p>
                                    </div>
                                 </td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
                  {filteredInstructors.map(inst => {
                     const statusBadgeClass = (() => {
                        switch (inst.status) {
                           case 'Active': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60';
                           case 'On Leave': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60';
                           case 'Terminated': return 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60';
                           default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
                        }
                     })();

                     return (
                        <div 
                           key={inst.id} 
                           onClick={() => setViewingStaff(inst)}
                           className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 shadow-xs hover:shadow-lg hover:border-indigo-300 dark:hover:border-indigo-600 transition-all flex flex-col justify-between group cursor-pointer relative overflow-hidden"
                        >
                           <div>
                              {/* Header Badges */}
                              <div className="flex items-center justify-between gap-2 mb-3.5">
                                 <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-600">
                                    <Briefcase size={11} className="text-slate-400 shrink-0" />
                                    <span className="truncate max-w-[145px]">{inst.subject || tr('Clinical Staff', 'Shaqaale Caafimaad', 'كادر طبي', 'ሰራተኛ')}</span>
                                 </span>
                                 <div className="flex flex-col items-end gap-1 shrink-0">
                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 ${statusBadgeClass}`}>
                                       <span className={`w-1.5 h-1.5 rounded-full ${inst.status === 'Active' ? 'bg-emerald-500 animate-pulse' : inst.status === 'On Leave' ? 'bg-amber-500' : 'bg-rose-500'}`} />
                                       <span>{getStatusLabel(inst.status)}</span>
                                    </span>
                                    {pendingHrDeleteIds.Instructor.has(inst.id) && (
                                       <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                                          {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                                       </span>
                                    )}
                                 </div>
                              </div>

                              {/* Personnel Profile Row */}
                              <div className="flex items-center gap-3.5 mb-4">
                                 <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-lg font-black overflow-hidden border border-indigo-100 dark:border-indigo-800/60 shadow-xs shrink-0 group-hover:scale-105 transition-transform">
                                    {inst.avatarUrl ? (
                                       <img src={inst.avatarUrl} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                       <span>{inst.firstName[0]}{inst.lastName[0]}</span>
                                    )}
                                 </div>
                                 <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                       <h4 className="font-black text-slate-900 dark:text-white text-base truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                          {getEmployeeDisplayName(inst)}
                                       </h4>
                                       {inst.avatarUrl && (
                                          <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                                       )}
                                    </div>
                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                       {inst.subject || 'Clinical Specialist'}
                                    </p>
                                    <p className="text-[10px] text-slate-400 truncate">
                                       {inst.email || 'staff@medibridge.internal'}
                                    </p>
                                 </div>
                              </div>

                              {/* Information Rows */}
                              <div className="space-y-2 p-3 bg-slate-50/80 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                                 <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                                    <span>{t('joinedLabel')}</span>
                                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{inst.joinDate || '2025-01-15'}</span>
                                 </div>
                                 <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                                    <span>{t('monthlySalaryLabel')}</span>
                                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">{currSym}{inst.salary?.toLocaleString() || '0'}</span>
                                 </div>
                              </div>
                           </div>

                           {/* Card Footer Actions */}
                           <div className="border-t border-slate-100 dark:border-slate-700/70 pt-3.5 mt-4 flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                              <button 
                                 type="button"
                                 onClick={() => setViewingStaff(inst)}
                                 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                 <span>{t('viewProfileBtn')}</span>
                                 <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
                              </button>

                              <div className="flex items-center gap-1">
                                 {canUpdateCurrent && (
                                    <button 
                                       type="button"
                                       onClick={() => handleOpenEditStaff(inst)}
                                       className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                       title={t('editLabel') || 'Edit'}
                                    >
                                       <Pencil size={15} />
                                    </button>
                                 )}

                                 {canWriteCurrent && (
                                    <button 
                                       type="button"
                                       onClick={() => openEmployeeDeletionAudit(inst)}
                                       className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                          pendingHrDeleteIds.Instructor.has(inst.id)
                                             ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                             : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                       }`}
                                       title={
                                          pendingHrDeleteIds.Instructor.has(inst.id)
                                             ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                             : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                                       }
                                    >
                                       <Trash2 size={15} />
                                    </button>
                                 )}
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>
            )}

            {/* Empty State */}
            {filteredInstructors.length === 0 && (
               <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 p-8 sm:p-12 text-center shadow-xs">
                  <div className="max-w-md mx-auto space-y-3">
                     <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-2 border border-indigo-100 dark:border-indigo-900/40 shadow-inner">
                        <Users size={26} />
                     </div>
                     <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        {theme?.language === 'so' ? 'Ma jiraan shaqaale la helay' : isRTL ? 'لم يتم العثور على سجلات موظفين' : 'No personnel found'}
                     </h4>
                     <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        {theme?.language === 'so' 
                           ? 'Wax ka beddel baaritaanka ama shaandhada xaaladda shaqada.' 
                           : isRTL 
                           ? 'يرجى تجربة تعديل معايير البحث أو حالة الموظف.' 
                           : 'Try adjusting your search query or status filters.'}
                     </p>
                     {(searchTerm || filterStatus !== 'All' || selectedEmployeeId !== 'All') && (
                        <div className="pt-2">
                           <Button 
                              variant="secondary"
                              onClick={() => {
                                 setSearchTerm('');
                                 setFilterStatus('All');
                                 setSelectedEmployeeId('All');
                              }}
                              className="text-xs font-bold"
                           >
                              {theme?.language === 'so' ? 'Dib u deji Shaandhada' : isRTL ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                           </Button>
                        </div>
                     )}
                  </div>
               </div>
            )}

         </div>
      )}

      {/* ATTENDANCE & SHIFT TRACKING TAB */}
      {activeTab === 'Attendance' && (
         <div className="space-y-6 animate-in slide-in-from-right-4">
            {/* Personal Active Shift Quick Bar */}
            <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
               <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    activeUserShift
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/60'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                  }`}>
                     <Timer size={20} />
                  </div>
                  <div className="min-w-0">
                     <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                           {userProfile.name}
                        </h3>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          activeUserShift
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}>
                           {activeUserShift ? getAttendanceStatusLabel('On Shift') : tr('Off Shift', 'Shift Ma Jiro', 'خارج الوردية', 'ከፈረቃ ውጭ')}
                        </span>
                     </div>
                     <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {activeUserShift
                          ? `${activeUserShift.shiftName || 'Shift'} · ${tr('Clocked in at', 'La bilaabay', 'بدأ في', 'የገባበት')}: ${formatAttendanceTime(activeUserShift.checkInTime)}`
                          : tr('Start your clinical or administrative shift directly from here or your header profile.', 'Halkan ama profile-ka sare ka bilow shift-gaaga si joogitaankaaga loo diiwaangeliyo.', 'ابدأ ورديتك من هنا أو من قائمة الملف الشخصي لتسجيل حضورك.', 'ከዚህ ወይም ከላይኛው መገለጫ ፈረቃዎን ይጀምሩ።')}
                     </p>
                  </div>
               </div>
               <div className="flex items-center gap-2 shrink-0">
                  {activeUserShift ? (
                    <button
                      type="button"
                      onClick={() => {
                        endUserShift();
                        addNotification({
                          title: tr('Shift Ended', 'Shift-ka waa la dhammeeyay', 'تم إنهاء الوردية', 'ፈረቃ ተጠናቋል'),
                          message: `${userProfile.name} clocked out.`,
                          type: 'info'
                        });
                      }}
                      className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Square size={12} className="fill-current" />
                      <span>{tr('End My Shift', 'Dhammee Shift-gayga', 'إنهاء ورديتي', 'ፈረቃዬን ጨርስ')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        startUserShift();
                        addNotification({
                          title: tr('Shift Started', 'Shift-ka waa la bilaabay', 'تم بدء الوردية', 'ፈረቃ ተጀምሯል'),
                          message: `${userProfile.name} clocked in.`,
                          type: 'success'
                        });
                      }}
                      className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play size={13} className="fill-current" />
                      <span>{tr('Start My Shift', 'Bilow Shift-gayga', 'بدء ورديتي', 'ፈረቃዬን ጀምር')}</span>
                    </button>
                  )}
               </div>
            </div>

            {/* 4-Column Interactive KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
               <div
                  onClick={() => setAttendanceStatusFilter('All')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer ${
                     attendanceStatusFilter === 'All'
                       ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                       : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${attendanceStatusFilter === 'All' ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {tr('Total Attendance Logs', 'Wadarta Diiwaanka', 'إجمالي السجلات', 'ጠቅላላ መዝገቦች')}
                     </span>
                     <div className={`p-2 rounded-xl ${attendanceStatusFilter === 'All' ? 'bg-white/15 text-white' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'}`}>
                        <UserCheck size={17} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums">{attendanceStats.totalLogs}</div>
                  <p className={`text-[11px] font-semibold mt-1 ${attendanceStatusFilter === 'All' ? 'text-indigo-100' : 'text-slate-400'}`}>
                     {tr('All recorded shifts', 'Dhammaan shift-yada diiwaangashan', 'كافة الورديات المسجلة', 'ሁሉም የተመዘገቡ ፈረቃዎች')}
                  </p>
               </div>

               <div
                  onClick={() => setAttendanceStatusFilter(attendanceStatusFilter === 'On Shift' ? 'All' : 'On Shift')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer ${
                     attendanceStatusFilter === 'On Shift'
                       ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                       : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${attendanceStatusFilter === 'On Shift' ? 'text-emerald-100' : 'text-slate-400'}`}>
                        {tr('Currently On Shift', 'Hadda Shaqada Ku Jira', 'على رأس العمل حالياً', 'አሁን በስራ ላይ')}
                     </span>
                     <div className={`p-2 rounded-xl ${attendanceStatusFilter === 'On Shift' ? 'bg-white/15 text-white' : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'}`}>
                        <Clock size={17} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums">{attendanceStats.onShift}</div>
                  <p className={`text-[11px] font-semibold mt-1 ${attendanceStatusFilter === 'On Shift' ? 'text-emerald-100' : 'text-slate-400'}`}>
                     {tr('Active staff clocked in', 'Shaqaale firfircoon oo shift ku jira', 'موظفون نشطون في وردياتهم', 'ንቁ ሰራተኞች')}
                  </p>
               </div>

               <div
                  onClick={() => setAttendanceStatusFilter(attendanceStatusFilter === 'Completed' ? 'All' : 'Completed')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer ${
                     attendanceStatusFilter === 'Completed'
                       ? 'bg-blue-600 text-white border-blue-500 shadow-md'
                       : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:border-blue-300'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${attendanceStatusFilter === 'Completed' ? 'text-blue-100' : 'text-slate-400'}`}>
                        {tr('Present / Completed Today', 'Maanta Joogay / Dhammeeyay', 'حضور / مكتمل اليوم', 'ዛሬ የተገኙ / የተጠናቀቁ')}
                     </span>
                     <div className={`p-2 rounded-xl ${attendanceStatusFilter === 'Completed' ? 'bg-white/15 text-white' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'}`}>
                        <CheckCircle2 size={17} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums">{attendanceStats.completedOrPresentToday}</div>
                  <p className={`text-[11px] font-semibold mt-1 ${attendanceStatusFilter === 'Completed' ? 'text-blue-100' : 'text-slate-400'}`}>
                     {tr('Verified today logs', 'Diiwaanka maanta ee saxda ah', 'سجلات اليوم المكتملة', 'የዛሬ የተረጋገጡ')}
                  </p>
               </div>

               <div
                  onClick={() => setAttendanceStatusFilter(attendanceStatusFilter === 'Late' ? 'All' : 'Late')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer ${
                     attendanceStatusFilter === 'Late'
                       ? 'bg-amber-600 text-white border-amber-500 shadow-md'
                       : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:border-amber-300'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${attendanceStatusFilter === 'Late' ? 'text-amber-100' : 'text-slate-400'}`}>
                        {tr('Late / Absent Flags', 'Daahitaan & Maqnaansho', 'تأخر / غياب', 'መዘግየት / መቅረት')}
                     </span>
                     <div className={`p-2 rounded-xl ${attendanceStatusFilter === 'Late' ? 'bg-white/15 text-white' : 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'}`}>
                        <AlertCircle size={17} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums">{attendanceStats.lateOrAbsent}</div>
                  <p className={`text-[11px] font-semibold mt-1 ${attendanceStatusFilter === 'Late' ? 'text-amber-100' : 'text-slate-400'}`}>
                     {tr('Requires HR review', 'U baahan hubinta HR-ka', 'يتطلب مراجعة الموارد البشرية', 'የHR ግምገማ የሚያስፈልጋቸው')}
                  </p>
               </div>
            </div>

            {/* Toolbar: Search, Date Filter, Status Filter, Export & Add Log */}
            <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
               <div className="flex flex-wrap items-center gap-2.5 flex-1">
                  <div className="relative flex-1 min-w-[200px]">
                     <Search size={16} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400`} />
                     <input
                        type="text"
                        value={attendanceSearchQuery}
                        onChange={e => setAttendanceSearchQuery(e.target.value)}
                        placeholder={tr('Search staff name, role, shift, or notes...', 'Raadi magaca shaqaalaha, xilka, ama shift-ka...', 'ابحث عن الموظف أو الدور أو الوردية...', 'ሰራተኛ፣ የስራ ድርሻ ወይም ፈረቃ ይፈልጉ...')}
                        className={`w-full h-10 ${isRTL ? 'pr-10 pl-3' : 'pl-10 pr-3'} rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30`}
                     />
                  </div>
                  <div className="flex items-center gap-1.5">
                     <input
                        type="date"
                        value={attendanceDateFilter}
                        onChange={e => setAttendanceDateFilter(e.target.value)}
                        className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 font-mono tabular-nums"
                     />
                     {attendanceDateFilter && (
                        <button
                           type="button"
                           onClick={() => setAttendanceDateFilter('')}
                           className="h-10 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                        >
                           {tr('All Dates', 'Dhammaan', 'كل التواريخ', 'ሁሉም')}
                        </button>
                     )}
                  </div>
                  <select
                     value={attendanceStatusFilter}
                     onChange={e => setAttendanceStatusFilter(e.target.value as any)}
                     className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                     <option value="All">{tr('All Statuses', 'Dhammaan Xaaladaha', 'جميع الحالات', 'ሁሉም ሁኔታዎች')}</option>
                     <option value="On Shift">{getAttendanceStatusLabel('On Shift')}</option>
                     <option value="Completed">{getAttendanceStatusLabel('Completed')}</option>
                     <option value="Present">{getAttendanceStatusLabel('Present')}</option>
                     <option value="Late">{getAttendanceStatusLabel('Late')}</option>
                     <option value="Absent">{getAttendanceStatusLabel('Absent')}</option>
                     <option value="On Leave">{getAttendanceStatusLabel('On Leave')}</option>
                  </select>
               </div>

               <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {canWriteCurrent && unregisteredAttendanceRecords.length > 0 && (
                     <button
                        type="button"
                        onClick={() => setIsCleanUnregisteredModalOpen(true)}
                        className="h-10 px-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer whitespace-nowrap"
                        title={tr('Remove attendance entries whose staff/user record is no longer registered', 'Ka saar diiwaannada aan ku jirin shaqaalaha ama isticmaalayaasha diiwaangashan', 'إزالة سجلات الحضور غير المرتبطة بموظف مسجل', 'ያልተመዘገቡ የመገኘት መዝገቦችን አጽዳ')}
                     >
                        <Trash2 size={14} />
                        <span>
                           {tr(
                              `Clean Unregistered (${unregisteredAttendanceRecords.length})`,
                              `Nadiifi Aan Diiwaangashanayn (${unregisteredAttendanceRecords.length})`,
                              `تنظيف غير المسجلين (${unregisteredAttendanceRecords.length})`,
                              `ያልተመዘገቡ አጽዳ (${unregisteredAttendanceRecords.length})`
                           )}
                        </span>
                     </button>
                  )}
                  {canExportCurrent && (
                     <>
                        <button
                           type="button"
                           onClick={handleExportCSV}
                           className="h-10 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                        >
                           <FileSpreadsheet size={14} className="text-emerald-600" />
                           <span>CSV</span>
                        </button>
                        <button
                           type="button"
                           onClick={handleExportPDF}
                           className="h-10 inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                        >
                           <FileDown size={14} className="text-rose-600" />
                           <span>PDF</span>
                        </button>
                     </>
                  )}
                  {canWriteCurrent && (
                     <Button
                        onClick={handleOpenAddAttendance}
                        className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                     >
                        <Plus size={15} />
                        <span>{tr('Log Attendance', 'Diiwaangeli Joogitaan', 'تسجيل حضور', 'መገኘት መዝግብ')}</span>
                     </Button>
                  )}
               </div>
            </div>

            {/* Staff Attendance Table */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
               {filteredStaffAttendance.length > 0 ? (
                  <div className="overflow-x-auto">
                     <table className="w-full text-left rtl:text-right border-collapse">
                        <thead>
                           <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              <th className="py-3.5 px-4">{tr('Staff Member', 'Shaqaalaha', 'الموظف', 'ሰራተኛ')}</th>
                              <th className="py-3.5 px-4">{tr('Date', 'Taariikhda', 'التاريخ', 'ቀን')}</th>
                              <th className="py-3.5 px-4">{tr('Shift', 'Shift-ka', 'الوردية', 'ፈረቃ')}</th>
                              <th className="py-3.5 px-4">{tr('Check-In', 'Soo-gelitaan', 'وقت الحضور', 'መግቢያ')}</th>
                              <th className="py-3.5 px-4">{tr('Check-Out', 'Bixitaan', 'وقت الانصراف', 'መውጫ')}</th>
                              <th className="py-3.5 px-4">{tr('Duration', 'Muddada', 'المدة', 'ቆይታ')}</th>
                              <th className="py-3.5 px-4">{tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}</th>
                              <th className="py-3.5 px-4 text-right rtl:text-left">{tr('Actions', 'Tallaabooyin', 'إجراءات', 'እርምጃዎች')}</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 text-xs">
                           {filteredStaffAttendance.map(rec => {
                              const statusBadgeStyle =
                                rec.status === 'On Shift'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                  : rec.status === 'Completed' || rec.status === 'Present'
                                  ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
                                  : rec.status === 'Late'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                                  : rec.status === 'Absent'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                                  : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';

                              return (
                                 <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                                    <td className="py-3 px-4">
                                       <div className="flex items-center gap-3 min-w-[180px]">
                                          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                                             {(rec.staffName || 'S').split(/\s+/).map(p => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()}
                                          </div>
                                          <div className="min-w-0">
                                             <div className="flex items-center gap-1.5 flex-wrap">
                                                <p className="font-bold text-slate-900 dark:text-white truncate">{rec.staffName}</p>
                                                {!isRegisteredAttendanceRecord(rec) && (
                                                   <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                                                      {tr('Not in Registry', 'Kuma jiro Diiwaanka', 'غير مسجل', 'ያልተመዘገበ')}
                                                   </span>
                                                )}
                                             </div>
                                             <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                {rec.staffRole || tr('Clinical Staff', 'Shaqaale Caafimaad', 'كادر طبي', 'ሰራተኛ')}
                                             </p>
                                          </div>
                                       </div>
                                    </td>
                                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                       {rec.date}
                                    </td>
                                    <td className="py-3 px-4">
                                       <p className="font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">{rec.shiftName || 'Morning Clinical Shift'}</p>
                                       {rec.notes && (
                                          <p className="text-[11px] text-slate-400 truncate max-w-[200px]" title={rec.notes}>{rec.notes}</p>
                                       )}
                                    </td>
                                    <td className="py-3 px-4 font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                       {formatAttendanceTime(rec.checkInTime)}
                                    </td>
                                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                       {formatAttendanceTime(rec.checkOutTime)}
                                    </td>
                                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                       {formatAttendanceDuration(rec)}
                                    </td>
                                    <td className="py-3 px-4 whitespace-nowrap">
                                       <div className="flex flex-col items-start gap-1">
                                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${statusBadgeStyle}`}>
                                             {getAttendanceStatusLabel(rec.status)}
                                          </span>
                                          {pendingHrDeleteIds.StaffAttendance.has(rec.id) && (
                                             <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                                                {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                                             </span>
                                          )}
                                       </div>
                                    </td>
                                    <td className="py-3 px-4 whitespace-nowrap text-right rtl:text-left">
                                       <div className="inline-flex items-center gap-1.5">
                                          {rec.status === 'On Shift' && canUpdateCurrent && (
                                             <button
                                                type="button"
                                                onClick={() => handleQuickEndStaffShift(rec)}
                                                title={tr('End Shift', 'Dhammee Shift-ka', 'إنهاء الوردية', 'ፈረቃ ጨርስ')}
                                                className="h-7 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                             >
                                                <Square size={10} className="fill-current" />
                                                <span>{tr('Clock Out', 'Xidh Shift', 'انصراف', 'ውጣ')}</span>
                                             </button>
                                          )}
                                          {canUpdateCurrent && (
                                             <button
                                                type="button"
                                                onClick={() => handleOpenEditAttendance(rec)}
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
                                                title={tr('Edit Log', 'Wax ka beddel', 'تعديل', 'አርትዕ')}
                                             >
                                                <Pencil size={14} />
                                             </button>
                                          )}
                                          {canWriteCurrent && (
                                             <button
                                                type="button"
                                                onClick={() => openAttendanceDeletionAudit(rec)}
                                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                                   pendingHrDeleteIds.StaffAttendance.has(rec.id)
                                                      ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                                      : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                                }`}
                                                title={
                                                   pendingHrDeleteIds.StaffAttendance.has(rec.id)
                                                      ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                                      : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                                                }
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
               ) : (
                  <div className="p-12 text-center space-y-3">
                     <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-400 flex items-center justify-center mx-auto">
                        <Clock size={22} />
                     </div>
                     <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                        {tr('No attendance records match your filters', 'Ma jiraan diiwaanno joogitaan oo ku habboon shaandhada', 'لا توجد سجلات حضور مطابقة', 'ምንም የመገኘት መዝገቦች አልተገኙም')}
                     </h4>
                     <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        {tr('Start a shift from your profile menu or log an attendance entry for any team member.', 'Bilow shift adigoo adeegsanaya profile-kaaga ama diiwaangeli shaqaale cusub.', 'ابدأ وردية من ملفك الشخصي أو سجل حضوراً جديداً.', 'ከመገለጫዎ ፈረቃ ይጀምሩ ወይም አዲስ መዝገብ ያስገቡ።')}
                     </p>
                     <div className="flex items-center justify-center gap-2 pt-1">
                        {(attendanceSearchQuery || attendanceStatusFilter !== 'All' || attendanceDateFilter) && (
                           <Button
                              variant="secondary"
                              onClick={() => {
                                 setAttendanceSearchQuery('');
                                 setAttendanceStatusFilter('All');
                                 setAttendanceDateFilter('');
                              }}
                              className="text-xs font-bold"
                           >
                              {tr('Reset Filters', 'Dib u deji Shaandhada', 'إعادة ضبط الفلاتر', 'ማጣሪያ አጽዳ')}
                           </Button>
                        )}
                     </div>
                  </div>
               )}
            </div>
         </div>
      )}
      
      {/* LEAVE MANAGEMENT TAB */}
      {activeTab === "Leave Management" && (
         <div className="space-y-6 animate-in slide-in-from-right-4">
            {/* Top Interactive KPI Cards Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
               {/* Card 1: Total Leave Requests */}
               <div 
                  onClick={() => setLeaveStatusFilter("All")} 
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
                     leaveStatusFilter === "All" 
                       ? "bg-indigo-600 text-white border-indigo-500 shadow-md sm:shadow-lg shadow-indigo-600/20" 
                       : "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-indigo-300"
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${leaveStatusFilter === "All" ? "text-indigo-200" : "text-slate-400"}`}>
                        {theme?.language === "so" ? "Wadarta Codsiyada" : "Total Requests"}
                     </span>
                     <div className={`p-2.5 rounded-xl ${leaveStatusFilter === "All" ? "bg-white/15 text-white" : "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"}`}>
                        <CalendarDays size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono">{leaveStats.total}</div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${leaveStatusFilter === "All" ? "bg-white" : "bg-indigo-500"} animate-pulse`} />
                     <span className={leaveStatusFilter === "All" ? "text-indigo-100" : "text-slate-400"}>
                        {theme?.language === "so" ? "Galalka Fasaxa ee Nidaamka" : "Leave Records"}
                     </span>
                  </div>
               </div>

               {/* Card 2: Pending Approval */}
               <div 
                  onClick={() => setLeaveStatusFilter("Pending")} 
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
                     leaveStatusFilter === "Pending" 
                       ? "bg-amber-600 text-white border-amber-500 shadow-md sm:shadow-lg shadow-amber-600/20" 
                       : "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-amber-300"
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${leaveStatusFilter === "Pending" ? "text-amber-200" : "text-slate-400"}`}>
                        {theme?.language === "so" ? "La Sugayo / In Review" : "Pending Approval"}
                     </span>
                     <div className={`p-2.5 rounded-xl ${leaveStatusFilter === "Pending" ? "bg-white/15 text-white" : "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"}`}>
                        <Hourglass size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-amber-500 group-hover:scale-105 transition-transform" style={leaveStatusFilter === "Pending" ? { color: "#ffffff" } : {}}>
                     {leaveStats.pending}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                     <span className={leaveStatusFilter === "Pending" ? "text-amber-100" : "text-amber-600 dark:text-amber-400"}>
                        {theme?.language === "so" ? "U Baahan Go'aan Qaadasho" : "Awaiting HR Decision"}
                     </span>
                  </div>
               </div>

               {/* Card 3: Approved Leaves */}
               <div 
                  onClick={() => setLeaveStatusFilter("Approved")} 
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
                     leaveStatusFilter === "Approved" 
                       ? "bg-emerald-600 text-white border-emerald-500 shadow-md sm:shadow-lg shadow-emerald-600/20" 
                       : "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-emerald-300"
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${leaveStatusFilter === "Approved" ? "text-emerald-200" : "text-slate-400"}`}>
                        {theme?.language === "so" ? "La Ogolaaday" : "Authorized Leaves"}
                     </span>
                     <div className={`p-2.5 rounded-xl ${leaveStatusFilter === "Approved" ? "bg-white/15 text-white" : "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"}`}>
                        <CheckCircle2 size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400" style={leaveStatusFilter === "Approved" ? { color: "#ffffff" } : {}}>
                     {leaveStats.approved}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${leaveStatusFilter === "Approved" ? "bg-white" : "bg-emerald-500"}`} />
                     <span className={leaveStatusFilter === "Approved" ? "text-emerald-100" : "text-emerald-600 dark:text-emerald-400"}>
                        {theme?.language === "so" ? "Fasaxyo Firfircoon" : "Active Cleared Leaves"}
                     </span>
                  </div>
               </div>

               {/* Card 4: Total Authorized Days Off */}
               <div className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {theme?.language === "so" ? "Wadarta Maalmaha" : "Authorized Days Off"}
                     </span>
                     <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                        <Clock size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-purple-600 dark:text-purple-400">
                     {leaveStats.totalDaysTaken} <span className="text-xs font-bold text-slate-400 uppercase">{theme?.language === "so" ? "Maalmood" : "Days"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-400 truncate">
                     <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                     <span>{theme?.language === "so" ? "Wadarta Maalmaha Fasaxa" : "Cumulative Approved Days"}</span>
                  </div>
               </div>
            </div>

            {/* Filter & Actions Responsive Toolbar */}
            <div className="bg-white/95 dark:bg-slate-900/80 p-2.5 sm:p-3.5 lg:p-4 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3 lg:gap-4 transition-all">
               {/* Search bar + count pill */}
               <div className="flex flex-row items-center gap-2 sm:gap-3 flex-1 min-w-0 w-full lg:w-auto">
                  <div className="relative flex-1 min-w-0 group">
                     <Search className={`absolute ${isRTL ? "right-3 sm:right-3.5" : "left-3 sm:left-3.5"} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors pointer-events-none`} size={16} />
                     <input 
                       type="text" 
                       value={leaveSearchQuery}
                       onChange={e => setLeaveSearchQuery(e.target.value)}
                       placeholder={
                         theme?.language === "so" 
                           ? "Raadi codsi, shaqaale ama sabab..." 
                           : theme?.language === "ar" 
                           ? "البحث باسم الموظف أو السبب..." 
                           : "Search staff name, role, or reason..."
                       } 
                       className={`w-full h-10 sm:h-11 ${isRTL ? "pr-10 sm:pr-11 pl-9" : "pl-10 sm:pl-11 pr-9"} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:truncate focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none transition-all shadow-xs`}
                     />
                     {leaveSearchQuery && (
                       <button
                         type="button"
                         onClick={() => setLeaveSearchQuery("")}
                         className={`absolute ${isRTL ? "left-2.5" : "right-2.5"} top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer`}
                       >
                         <X size={14} />
                       </button>
                     )}
                  </div>
                  
                  {/* Count Pill */}
                  <div className="h-10 sm:h-11 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 bg-slate-50 dark:bg-slate-800/90 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs shrink-0 select-none">
                     <Calendar size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                     <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 whitespace-nowrap">
                       <span className="sm:hidden font-mono font-bold text-xs text-slate-700 dark:text-slate-200">{filteredLeaveRequests.length}</span>
                       <span className="hidden sm:inline">{filteredLeaveRequests.length} {theme?.language === "so" ? "Codsi" : "Requests"}</span>
                     </span>
                  </div>
               </div>

               {/* Filter Dropdowns & Action Buttons */}
               <div className="grid grid-cols-2 sm:flex sm:flex-row items-center gap-2 sm:gap-2.5 lg:gap-3 shrink-0 w-full lg:w-auto">
                  {/* Status Filter */}
                  <select
                     value={leaveStatusFilter}
                     onChange={e => setLeaveStatusFilter(e.target.value as any)}
                     className={`h-10 sm:h-11 ${isRTL ? "pr-3 pl-8" : "pl-3 pr-8"} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-xs`}
                  >
                     <option value="All">{theme?.language === "so" ? "Dhammaan Xaaladaha" : "All Statuses"}</option>
                     <option value="Pending">{getStatusLabel("Pending")}</option>
                     <option value="Approved">{getStatusLabel("Approved")}</option>
                     <option value="Rejected">{getStatusLabel("Rejected")}</option>
                  </select>

                  {/* Type Filter */}
                  <select
                     value={leaveTypeFilter}
                     onChange={e => setLeaveTypeFilter(e.target.value)}
                     className={`h-10 sm:h-11 ${isRTL ? "pr-3 pl-8" : "pl-3 pr-8"} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-xs`}
                  >
                     <option value="All">{theme?.language === "so" ? "Dhammaan Noocyada" : "All Leave Types"}</option>
                     {["Annual", "Sick", "Casual", "Maternity", "Study", "Unpaid"].map(t => (
                        <option key={t} value={t}>{getLeaveTypeLabel(t)}</option>
                     ))}
                  </select>

                  {/* Import / Export Group */}
                  {(canImportCurrent || canExportCurrent) && (
                     <div className="col-span-2 sm:col-span-1 flex items-center justify-between bg-slate-50 dark:bg-slate-800/90 h-10 sm:h-11 px-1 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs">
                        {canImportCurrent && (
                           <button 
                              type="button"
                              onClick={() => { setImportStep("input"); setIsImportModalOpen(true); }} 
                              className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              title={t("bulkImport")}
                           >
                              <TableProperties size={14} />
                              <span className="hidden md:inline">{t("bulkImport")}</span>
                           </button>
                        )}
                        {canImportCurrent && canExportCurrent && <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />}
                        {canExportCurrent && (
                           <div className="relative">
                              <button 
                                 type="button"
                                 onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} 
                                 className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              >
                                 <Download size={14} />
                                 <span>{t("exportLabel")}</span>
                                 <ChevronDown size={11} className={`transition-transform ${isExportMenuOpen ? "rotate-180" : ""}`} />
                              </button>
                              {isExportMenuOpen && (
                                 <div className={`absolute top-full ${isRTL ? "left-0" : "right-0"} mt-2 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-30 border border-slate-100 dark:border-slate-700 p-1 animate-in fade-in zoom-in-95`}>
                                    <button onClick={handleExportCSV} className={`w-full ${isRTL ? "text-right" : "text-left"} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileSpreadsheet size={13} className="text-emerald-500" />
                                       <span>{t("exportCsv")}</span>
                                    </button>
                                    <button onClick={handleExportPDF} className={`w-full ${isRTL ? "text-right" : "text-left"} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileDown size={13} className="text-rose-500" />
                                       <span>{t("exportPdf")}</span>
                                    </button>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}

                  {/* New Request Button */}
                  {canWriteCurrent && (
                     <Button 
                        onClick={() => { 
                           setEditingLeaveId(null); 
                           setLeaveFormData({ employeeId: "", type: "Annual", startDate: "", endDate: "", reason: "", status: "Pending" }); 
                           setIsLeaveModalOpen(true); 
                        }} 
                        className="col-span-2 sm:col-span-1 h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl sm:rounded-2xl shadow-sm sm:shadow-md shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase text-[10px] sm:text-xs tracking-wider transition-all active:scale-95 group flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                     >
                        <Plus size={16} className="group-hover:rotate-90 transition-transform shrink-0" />
                        <span className="truncate">{t("newRequestBtn")}</span>
                     </Button>
                  )}
               </div>
            </div>

            {/* Leave Requests Table Container */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700 shadow-sm overflow-hidden">
               <div className="overflow-x-auto">
                 <table className={`w-full ${isRTL ? "text-right" : "text-left"} border-collapse`}>
                    <thead className="bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-700/80">
                       <tr>
                          <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t("colEmployee")}</th>
                          <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t("colType")}</th>
                          <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t("colDuration")}</th>
                          <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{theme?.language === "so" ? "Sababta" : "Reason / Notes"}</th>
                          <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t("colStatus")}</th>
                          <th className={`px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap ${isRTL ? "text-left" : "text-right"}`}>{t("colActions")}</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                       {filteredLeaveRequests.map(leave => {
                          const emp = instructors.find(i => i.id === leave.employeeId);
                          const typeBadgeClass = (() => {
                             switch (leave.type) {
                                case "Annual": return "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/60";
                                case "Sick": return "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60";
                                case "Casual": return "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60";
                                case "Maternity": return "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60";
                                case "Study": return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60";
                                default: return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
                             }
                          })();

                          return (
                             <tr 
                               key={leave.id} 
                               onClick={() => setViewingLeaveDetail(leave)}
                               className="hover:bg-indigo-50/30 dark:hover:bg-slate-700/30 transition-colors cursor-pointer group"
                             >
                                {/* Column 1: Employee */}
                                <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                   <div className="flex items-center gap-3">
                                      <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 border border-indigo-100 dark:border-indigo-800/60 group-hover:scale-105 transition-transform">
                                         {emp?.avatarUrl ? (
                                            <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover" />
                                         ) : (
                                            <span>{emp?.firstName[0] || "?"}</span>
                                         )}
                                      </div>
                                      <div className="min-w-0">
                                         <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                                            {emp ? `${emp.firstName} ${emp.lastName}` : (isRTL ? "غير معروف" : "Unknown")}
                                         </p>
                                         <p className="text-[10px] text-slate-400 truncate">
                                            {emp?.subject || t("appliedOnLabel").replace("{date}", leave.appliedOn)}
                                         </p>
                                      </div>
                                   </div>
                                </td>

                                {/* Column 2: Leave Type */}
                                <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                   <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${typeBadgeClass}`}>
                                      {getLeaveTypeLabel(leave.type)}
                                   </span>
                                </td>

                                {/* Column 3: Duration & Dates */}
                                <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                   <div className="space-y-0.5">
                                      <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                                         <Calendar size={13} className="text-slate-400 shrink-0" />
                                         <span dir="ltr">{leave.startDate} → {leave.endDate}</span>
                                      </div>
                                      <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                         {leave.days} {theme?.language === "so" ? "Maalmood" : isRTL ? "أيام" : "days"}
                                      </div>
                                   </div>
                                </td>

                                {/* Column 4: Reason / Notes */}
                                <td className="px-4 sm:px-6 py-3.5 max-w-[200px] sm:max-w-xs truncate">
                                   <p className="text-xs text-slate-600 dark:text-slate-300 font-medium truncate" title={leave.reason}>
                                      {leave.reason || "—"}
                                   </p>
                                   <p className="text-[10px] text-slate-400">
                                      {t("appliedOnLabel").replace("{date}", leave.appliedOn)}
                                   </p>
                                </td>

                                {/* Column 5: Status */}
                                <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                   <div className="flex flex-col items-start gap-1">
                                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                                         leave.status === "Approved" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60" :
                                         leave.status === "Rejected" ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60" :
                                         "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60"
                                      }`}>
                                         <span className={`w-1.5 h-1.5 rounded-full ${leave.status === "Approved" ? "bg-emerald-500" : leave.status === "Rejected" ? "bg-rose-500" : "bg-amber-500 animate-ping"}`} />
                                         <span>{getStatusLabel(leave.status)}</span>
                                      </span>
                                      {pendingHrDeleteIds.LeaveRequest.has(leave.id) && (
                                         <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                                            {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                                         </span>
                                      )}
                                   </div>
                                </td>

                                {/* Column 6: Actions */}
                                <td className={`px-4 sm:px-6 py-3.5 whitespace-nowrap ${isRTL ? "text-left" : "text-right"}`} onClick={e => e.stopPropagation()}>
                                   <div className={`flex items-center ${isRTL ? "justify-start" : "justify-end"} gap-1.5`}>
                                      <button 
                                         type="button"
                                         onClick={() => setViewingLeaveDetail(leave)}
                                         className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                         title={theme?.language === "so" ? "Eeg Faahfaahinta" : "View Details"}
                                      >
                                         <Eye size={15} />
                                      </button>
                                      
                                      {leave.status === "Pending" && canUpdateCurrent && (
                                         <>
                                            <button 
                                               type="button"
                                               onClick={() => updateLeaveRequest({...leave, status: "Approved"})} 
                                               className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 rounded-lg transition-colors cursor-pointer" 
                                               title={getStatusLabel("Approved")}
                                            >
                                               <CheckCircle2 size={15} />
                                            </button>
                                            <button 
                                               type="button"
                                               onClick={() => updateLeaveRequest({...leave, status: "Rejected"})} 
                                               className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 rounded-lg transition-colors cursor-pointer" 
                                               title={getStatusLabel("Rejected")}
                                            >
                                               <XCircle size={15} />
                                            </button>
                                         </>
                                      )}

                                      {canWriteCurrent && (
                                         <button 
                                            type="button"
                                            onClick={() => openLeaveDeletionAudit(leave)}
                                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                               pendingHrDeleteIds.LeaveRequest.has(leave.id)
                                                  ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                                  : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700'
                                            }`}
                                            title={
                                               pendingHrDeleteIds.LeaveRequest.has(leave.id)
                                                  ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                                  : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                                            }
                                         >
                                            <Trash2 size={15} />
                                         </button>
                                      )}
                                   </div>
                                </td>
                             </tr>
                          );
                       })}

                       {filteredLeaveRequests.length === 0 && (
                          <tr>
                             <td colSpan={6} className="py-16 text-center text-slate-400">
                                <div className="max-w-xs mx-auto space-y-2">
                                   <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2">
                                      <CalendarDays size={24} />
                                   </div>
                                   <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                      {theme?.language === "so" ? "Ma jiraan codsiyo fasax oo la helay" : "No leave requests found"}
                                   </p>
                                   <p className="text-xs text-slate-400">
                                      {theme?.language === "so" ? "Wax ka beddel raadinta ama xaaladda aad dooratay." : "Try adjusting your search query or filter selection."}
                                   </p>
                                </div>
                             </td>
                          </tr>
                       )}
                    </tbody>
                 </table>
               </div>
            </div>
         </div>
      )}
      
      {/* RECRUITMENT TAB */}
      {activeTab === 'Recruitment' && (
         <div className="space-y-4 sm:space-y-6 animate-in slide-in-from-right-4">
            
            {/* Top Stat Summary Grid (Interactive KPI Cards) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
               {/* Card 1: Total Vacancies */}
               <div 
                  onClick={() => setVacancyStatusFilter('All')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                     vacancyStatusFilter === 'All'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 border-indigo-500'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${vacancyStatusFilter === 'All' ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {theme?.language === 'so' ? 'Wadarta Boosaska' : isRTL ? 'إجمالي الوظائف' : 'Total Vacancies'}
                     </span>
                     <div className={`p-2.5 rounded-xl transition-colors ${
                        vacancyStatusFilter === 'All'
                           ? 'bg-indigo-700/60 text-white'
                           : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                     }`}>
                        <Briefcase size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono">
                     {vacancyStats.total}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${vacancyStatusFilter === 'All' ? 'bg-white' : 'bg-indigo-500'}`} />
                     <span className={vacancyStatusFilter === 'All' ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}>
                        {theme?.language === 'so' ? 'Dhammaan Jagooyinka' : isRTL ? 'كافة الشواغر المسجلة' : 'All Listed Positions'}
                     </span>
                  </div>
               </div>

               {/* Card 2: Open / Active Vacancies */}
               <div 
                  onClick={() => setVacancyStatusFilter('Open')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                     vacancyStatusFilter === 'Open'
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 border-emerald-500'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-600'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${vacancyStatusFilter === 'Open' ? 'text-emerald-100' : 'text-slate-400'}`}>
                        {theme?.language === 'so' ? 'Boosaska Furan' : isRTL ? 'الوظائف المتاحة' : 'Active Openings'}
                     </span>
                     <div className={`p-2.5 rounded-xl transition-colors relative ${
                        vacancyStatusFilter === 'Open'
                           ? 'bg-emerald-700/60 text-white'
                           : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                     }`}>
                        <Zap size={18} />
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                     </div>
                  </div>
                  <div className={`text-2xl sm:text-3xl font-black font-mono ${vacancyStatusFilter === 'Open' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>
                     {vacancyStats.open}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${vacancyStatusFilter === 'Open' ? 'bg-white' : 'bg-emerald-500'}`} />
                     <span className={vacancyStatusFilter === 'Open' ? 'text-emerald-100' : 'text-emerald-600 dark:text-emerald-400'}>
                        {theme?.language === 'so' ? 'U Furan Codsiyada' : isRTL ? 'استقبال الطلبات جاري' : 'Actively Hiring'}
                     </span>
                  </div>
               </div>

               {/* Card 3: Total Candidates / Applicants */}
               <div className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 relative overflow-hidden group">
                  <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {theme?.language === 'so' ? 'Wadarta Codsadayaasha' : isRTL ? 'إجمالي المتقدمين' : 'Total Applicants'}
                     </span>
                     <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        <Users size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-blue-600 dark:text-blue-400">
                     {vacancyStats.totalApplicants}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-400 truncate">
                     <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                     <span>
                        {theme?.language === 'so' ? 'Dossiers & CV-yada la helay' : isRTL ? 'ملفات السير الذاتية المستلمة' : 'Dossiers & CVs received'}
                     </span>
                  </div>
               </div>

               {/* Card 4: Closed / Archived */}
               <div 
                  onClick={() => setVacancyStatusFilter('Closed')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                     vacancyStatusFilter === 'Closed'
                        ? 'bg-slate-800 text-white shadow-md border-slate-700'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 hover:border-slate-400'
                  }`}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className={`text-[10px] font-black uppercase tracking-wider ${vacancyStatusFilter === 'Closed' ? 'text-slate-300' : 'text-slate-400'}`}>
                        {theme?.language === 'so' ? 'Xiran / Qabyo' : isRTL ? 'مغلقة ومسودات' : 'Closed & Drafts'}
                     </span>
                     <div className={`p-2.5 rounded-xl transition-colors ${
                        vacancyStatusFilter === 'Closed'
                           ? 'bg-slate-700 text-white'
                           : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                     }`}>
                        <Hourglass size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono">
                     {vacancyStats.closed + vacancyStats.draft}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold truncate">
                     <span className={`w-1.5 h-1.5 rounded-full ${vacancyStatusFilter === 'Closed' ? 'bg-amber-400' : 'bg-slate-400'}`} />
                     <span className={vacancyStatusFilter === 'Closed' ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}>
                        {theme?.language === 'so' ? 'Shaqada la xiray ama qabyada ah' : isRTL ? 'وظائف مغلقة أو مسودات' : 'Filled or Archived'}
                     </span>
                  </div>
               </div>
            </div>

            {/* Filter & Actions Responsive Toolbar */}
            <div className="bg-white/95 dark:bg-slate-900/80 p-2.5 sm:p-3.5 lg:p-4 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3 lg:gap-4 transition-all">
               {/* Search bar + count pill */}
               <div className="flex flex-row items-center gap-2 sm:gap-3 flex-1 min-w-0 w-full lg:w-auto">
                  <div className="relative flex-1 min-w-0 group">
                     <Search className={`absolute ${isRTL ? 'right-3 sm:right-3.5' : 'left-3 sm:left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors pointer-events-none`} size={16} />
                     <input 
                        type="text" 
                        value={vacancySearchQuery}
                        onChange={e => setVacancySearchQuery(e.target.value)}
                        placeholder={
                           theme?.language === 'so' 
                              ? 'Raadi booska, nooca, goobta ama shuruudaha...' 
                              : isRTL 
                              ? 'البحث في المسمى الوظيفي، النوع، أو الموقع...' 
                              : 'Search job title, type or location...'
                        } 
                        className={`w-full h-10 sm:h-11 ${isRTL ? 'pr-10 sm:pr-11 pl-9' : 'pl-10 sm:pl-11 pr-9'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:truncate focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none transition-all shadow-xs`}
                     />
                     {vacancySearchQuery && (
                        <button
                           type="button"
                           onClick={() => setVacancySearchQuery('')}
                           className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer`}
                        >
                           <X size={14} />
                        </button>
                     )}
                  </div>
                  
                  {/* Count Pill */}
                  <div className="h-10 sm:h-11 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 bg-slate-50 dark:bg-slate-800/90 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs shrink-0 select-none">
                     <Briefcase size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                     <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <span className="sm:hidden font-mono font-bold text-xs text-slate-700 dark:text-slate-200">{filteredJobVacancies.length}</span>
                        <span className="hidden sm:inline">{filteredJobVacancies.length} {theme?.language === 'so' ? 'Jago' : isRTL ? 'وظيفة' : 'Vacancies'}</span>
                     </span>
                  </div>
               </div>

               {/* Filter Dropdowns & Action Buttons */}
               <div className="grid grid-cols-2 sm:flex sm:flex-row items-center gap-2 sm:gap-2.5 lg:gap-3 shrink-0 w-full lg:w-auto">
                  {/* Status Filter */}
                  <select
                     value={vacancyStatusFilter}
                     onChange={e => setVacancyStatusFilter(e.target.value as any)}
                     className={`h-10 sm:h-11 ${isRTL ? 'pr-3 pl-8' : 'pl-3 pr-8'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-xs`}
                  >
                     <option value="All">{theme?.language === 'so' ? 'Dhammaan Xaaladaha' : isRTL ? 'كافة الحالات' : 'All Statuses'}</option>
                     <option value="Open">{getStatusLabel('Open')}</option>
                     <option value="Closed">{getStatusLabel('Closed')}</option>
                     <option value="Draft">{getStatusLabel('Draft')}</option>
                  </select>

                  {/* Employment Type Filter */}
                  <select
                     value={vacancyTypeFilter}
                     onChange={e => setVacancyTypeFilter(e.target.value)}
                     className={`h-10 sm:h-11 ${isRTL ? 'pr-3 pl-8' : 'pl-3 pr-8'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-xs`}
                  >
                     <option value="All">{theme?.language === 'so' ? 'Dhammaan Noocyada' : isRTL ? 'كافة أنواع الدوام' : 'All Types'}</option>
                     {['Full-time', 'Part-time', 'Contract'].map(tType => (
                        <option key={tType} value={tType}>{getJobTypeLabel(tType)}</option>
                     ))}
                  </select>

                  {/* Import / Export Group */}
                  {(canImportCurrent || canExportCurrent) && (
                     <div className="col-span-2 sm:col-span-1 flex items-center justify-between bg-slate-50 dark:bg-slate-800/90 h-10 sm:h-11 px-1 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs">
                        {canImportCurrent && (
                           <button 
                              type="button"
                              onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} 
                              className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              title={t('bulkImport')}
                           >
                              <TableProperties size={14} />
                              <span className="hidden md:inline">{t('bulkImport')}</span>
                           </button>
                        )}
                        {canImportCurrent && canExportCurrent && <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />}
                        {canExportCurrent && (
                           <div className="relative">
                              <button 
                                 type="button"
                                 onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} 
                                 className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              >
                                 <Download size={14} />
                                 <span>{t('exportLabel')}</span>
                                 <ChevronDown size={11} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                              </button>
                              {isExportMenuOpen && (
                                 <div className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-2 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-30 border border-slate-100 dark:border-slate-700 p-1 animate-in fade-in zoom-in-95`}>
                                    <button onClick={handleExportCSV} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileSpreadsheet size={13} className="text-emerald-500" />
                                       <span>{t('exportCsv')}</span>
                                    </button>
                                    <button onClick={handleExportPDF} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileDown size={13} className="text-rose-500" />
                                       <span>{t('exportPdf')}</span>
                                    </button>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}

                  {/* Post Vacancy Action Button */}
                  {canWriteCurrent && (
                     <Button 
                        onClick={() => { 
                           setEditingVacancyId(null); 
                           setVacancyFormData({
                              title: '', 
                              department: '', 
                              type: 'Full-time', 
                              location: 'Main Hospital / Tele-Consult', 
                              status: 'Open', 
                              postedDate: new Date().toISOString().split('T')[0], 
                              closingDate: '', 
                              description: ''
                           }); 
                           setIsVacancyModalOpen(true); 
                        }} 
                        className="col-span-2 sm:col-span-1 h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl sm:rounded-2xl shadow-sm sm:shadow-md shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-bold uppercase text-[10px] sm:text-xs tracking-wider transition-all active:scale-95 group flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                     >
                        <Plus size={16} className="group-hover:rotate-90 transition-transform shrink-0" />
                        <span className="truncate">{t('postVacancyBtn')}</span>
                     </Button>
                  )}
               </div>
            </div>

            {/* Vacancies Responsive Card Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
               {filteredJobVacancies.map(job => {
                  const statusBadgeClass = (() => {
                     switch (job.status) {
                        case 'Open': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60';
                        case 'Closed': return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';
                        case 'Draft': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60';
                        default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
                     }
                  })();

                  const typeBadgeClass = (() => {
                     switch (job.type) {
                        case 'Full-time': return 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/60';
                        case 'Part-time': return 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60';
                        case 'Contract': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60';
                        default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
                     }
                  })();

                  return (
                     <div 
                        key={job.id} 
                        onClick={() => setViewingVacancyDetail(job)}
                        className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 shadow-xs hover:shadow-lg hover:border-indigo-300 dark:hover:border-indigo-600 transition-all flex flex-col justify-between group cursor-pointer relative overflow-hidden"
                     >
                        <div>
                           {/* Card Header Badges */}
                           <div className="flex items-center justify-between gap-2 mb-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                 <span className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${typeBadgeClass}`}>
                                    {getJobTypeLabel(job.type)}
                                 </span>
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                 <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0 ${statusBadgeClass}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${job.status === 'Open' ? 'bg-emerald-500 animate-pulse' : job.status === 'Draft' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                                    <span>{getStatusLabel(job.status)}</span>
                                 </span>
                                 {pendingHrDeleteIds.JobVacancy.has(job.id) && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                                       {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                                    </span>
                                 )}
                              </div>
                           </div>

                           {/* Job Title */}
                           <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1 mb-2">
                              {job.title}
                           </h4>

                           {/* Meta Information: Location & Deadline */}
                           <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <div className="flex items-center gap-1.5">
                                 <MapPin size={13} className="text-slate-400 shrink-0" />
                                 <span className="truncate">{job.location || 'Main Hospital / Tele-Consult'}</span>
                              </div>
                              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                                 <Calendar size={13} className="text-slate-400 shrink-0" />
                                 <span>
                                    {theme?.language === 'so' ? 'Xiritaanka:' : isRTL ? 'تاريخ الإغلاق:' : 'Closing:'} {' '}
                                    <strong className="text-slate-700 dark:text-slate-300">{job.closingDate || (theme?.language === 'so' ? 'Ilaa la buuxiyo' : 'Open until filled')}</strong>
                                 </span>
                              </div>
                           </div>

                           {/* Description Preview */}
                           {job.description && (
                              <div className="mt-3 p-2.5 bg-slate-50/80 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800/80">
                                 <p className="text-xs text-slate-600 dark:text-slate-300 font-medium line-clamp-2 leading-relaxed">
                                    {job.description}
                                 </p>
                              </div>
                           )}
                        </div>

                        {/* Card Footer: Applicants count + Actions */}
                        <div className="border-t border-slate-100 dark:border-slate-700/70 pt-3.5 mt-4 flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                           <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">
                              <Users size={13} className="text-indigo-500" />
                              <span>{job.applicantsCount}</span>
                              <span className="text-[10px] font-sans font-bold uppercase text-indigo-500/80">
                                 {theme?.language === 'so' ? 'Codsade' : isRTL ? 'متقدم' : 'Candidates'}
                              </span>
                           </div>

                           <div className="flex items-center gap-1">
                              <button 
                                 type="button"
                                 onClick={() => setViewingVacancyDetail(job)}
                                 className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                 title={theme?.language === 'so' ? 'Eeg Faahfaahinta' : 'View Details'}
                              >
                                 <Eye size={15} />
                              </button>

                              {canUpdateCurrent && (
                                 <button 
                                    type="button"
                                    onClick={() => { 
                                       setEditingVacancyId(job.id); 
                                       setVacancyFormData(job); 
                                       setIsVacancyModalOpen(true); 
                                    }} 
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                    title={t('editLabel') || 'Edit'}
                                 >
                                    <Pencil size={15} />
                                 </button>
                              )}

                              {canWriteCurrent && (
                                 <button 
                                    type="button"
                                    onClick={() => openVacancyDeletionAudit(job)} 
                                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                       pendingHrDeleteIds.JobVacancy.has(job.id)
                                          ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                          : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                    }`}
                                    title={
                                       pendingHrDeleteIds.JobVacancy.has(job.id)
                                          ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                          : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                                    }
                                 >
                                    <Trash2 size={15} />
                                 </button>
                              )}
                           </div>
                        </div>
                     </div>
                  );
               })}
            </div>

            {/* Empty State */}
            {filteredJobVacancies.length === 0 && (
               <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 p-8 sm:p-12 text-center shadow-xs">
                  <div className="max-w-md mx-auto space-y-3">
                     <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-2 border border-indigo-100 dark:border-indigo-900/40 shadow-inner">
                        <Briefcase size={26} />
                     </div>
                     <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        {theme?.language === 'so' ? 'Ma jiraan boosas shaqo oo la helay' : isRTL ? 'لم يتم العثور على وظائف مطابقة' : 'No job vacancies found'}
                     </h4>
                     <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        {theme?.language === 'so' 
                           ? 'Wax ka beddel raadinta ama shaandhooyinka xaaladda iyo nooca shaqada.' 
                           : isRTL 
                           ? 'يرجى تجربة تعديل معايير البحث أو تصفية الحالات ونوع الدوام.' 
                           : 'Try adjusting your search criteria, status, or employment type filters.'}
                     </p>
                     {(vacancySearchQuery || vacancyStatusFilter !== 'All' || vacancyTypeFilter !== 'All') && (
                        <div className="pt-2">
                           <Button 
                              variant="secondary"
                              onClick={() => {
                                 setVacancySearchQuery('');
                                 setVacancyStatusFilter('All');
                                 setVacancyTypeFilter('All');
                              }}
                              className="text-xs font-bold"
                           >
                              {theme?.language === 'so' ? 'Dib u deji Shaandhada' : isRTL ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                           </Button>
                        </div>
                     )}
                  </div>
               </div>
            )}

         </div>
      )}
      
      {/* PAYROLL TAB */}
      {activeTab === 'Payroll' && (
         <div className="space-y-6 sm:space-y-8 animate-in slide-in-from-right-4">
            
            {/* Top Interactive Metric Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
               {/* Card 1: Monthly Commitment */}
               <div className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 relative overflow-hidden group shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {theme?.language === 'so' ? 'Miisaaniyadda Bishan' : isRTL ? 'ميزانية الرواتب الشهرية' : 'Monthly Payroll'}
                     </span>
                     <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                        <DollarSign size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                     <span dir="ltr">{currSym}{stats.totalSalary.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                     <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                     <span>
                        {theme?.language === 'so' ? 'Wadarta mushaharka aasaasiga ah' : isRTL ? 'إجمالي الرواتب الأساسية' : 'Total base staff remuneration'}
                     </span>
                  </div>
               </div>

               {/* Card 2: Eligible Active Personnel */}
               <div className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 relative overflow-hidden group shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {theme?.language === 'so' ? 'Shaqaalaha Xaqa u Leh' : isRTL ? 'الموظفون المستحقون' : 'Eligible Personnel'}
                     </span>
                     <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                        <Users size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-indigo-600 dark:text-indigo-400">
                     {activeEmployees.length}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                     <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                     <span>
                        {theme?.language === 'so' ? 'Shaqaale firfircoon' : isRTL ? 'موظف نشط في المسير' : 'Active payroll recipients'}
                     </span>
                  </div>
               </div>

               {/* Card 3: Average Compensation */}
               <div className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 relative overflow-hidden group shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {theme?.language === 'so' ? 'Celceliska Mushaharka' : isRTL ? 'متوسط الراتب' : 'Average Pay'}
                     </span>
                     <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                        <Wallet size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-purple-600 dark:text-purple-400">
                     <span dir="ltr">{currSym}{payrollStats.avgSalary.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                     <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                     <span>
                        {theme?.language === 'so' ? 'Shaqaale kasta bishii' : isRTL ? 'لكل موظف شهرياً' : 'Per active employee'}
                     </span>
                  </div>
               </div>

               {/* Card 4: Historical Disbursed Amount */}
               <div className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200/90 dark:border-slate-700 relative overflow-hidden group shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {theme?.language === 'so' ? 'Guud ahaan La Bixiyay' : isRTL ? 'إجمالي المصروفات السابقة' : 'Total Disbursed'}
                     </span>
                     <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        <Receipt size={18} />
                     </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-blue-600 dark:text-blue-400">
                     <span dir="ltr">{currSym}{payrollStats.totalDisbursedAllTime.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                     <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                     <span>
                        {payrollHistory.length} {theme?.language === 'so' ? 'voucher oo la xareeyay' : isRTL ? 'سند صرف مؤرشف' : 'settled vouchers'}
                     </span>
                  </div>
               </div>
            </div>

            {/* Hero Action Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 p-5 sm:p-7 md:p-8 rounded-2xl sm:rounded-[2.5rem] text-white shadow-xl relative overflow-hidden border border-indigo-800/40">
               <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                     <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[10px] sm:text-xs font-bold text-indigo-200 uppercase tracking-wider backdrop-blur-xs">
                        <CheckCircle2 size={13} className="text-emerald-400" />
                        <span>{theme?.language === 'so' ? 'Xarunta Dhexe ee Mushaharka' : isRTL ? 'نظام مسير الرواتب المعتمد' : 'Institutional Payroll Engine'}</span>
                        <span className="opacity-40">•</span>
                        <span>{payrollMonth}</span>
                     </div>
                     <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight">
                        {t('payrollCenterHeader')}
                     </h3>
                     <p className="text-xs sm:text-sm text-indigo-100/80 leading-relaxed font-normal">
                        {t('payrollReadyNotice').replace('{n}', String(activeEmployees.length))} {' '}
                        {theme?.language === 'so' ? 'Bixinta xigta waxay ku beegan tahay 28-ka bishan.' : isRTL ? 'موعد الصرف القادم: 28 من الشهر الحالي.' : 'Disbursement scheduled for 28th.'}
                     </p>
                     
                     <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-indigo-200/90">
                        <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl backdrop-blur-xs">
                           <Clock size={13} className="text-amber-400" />
                           <span>{theme?.language === 'so' ? 'Taariikhda Bixinta:' : isRTL ? 'موعد الصرف:' : 'Next Pay Date:'} <strong>{isRTL ? '28 من الشهر' : '28th'}</strong></span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl backdrop-blur-xs">
                           <DollarSign size={13} className="text-emerald-400" />
                           <span>{theme?.language === 'so' ? 'Wadarta Bishan:' : isRTL ? 'إجمالي الدفعة:' : 'Run Total:'} <strong className="font-mono">{currSym}{stats.totalSalary.toLocaleString()}</strong></span>
                        </div>
                     </div>
                  </div>

                  {/* Hero Actions */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                     {canWriteCurrent && (
                        <Button 
                           onClick={() => setIsPayrollModalOpen(true)} 
                           className="h-11 sm:h-12 px-6 sm:px-8 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl sm:rounded-2xl font-black uppercase text-[11px] sm:text-xs tracking-wider shadow-lg shadow-indigo-600/30 transition-all active:scale-95 flex items-center justify-center gap-2 group cursor-pointer border-none"
                        >
                           <Zap size={16} className="group-hover:scale-110 transition-transform text-amber-300" />
                           <span>{t('initiatePayrollRun')}</span>
                        </Button>
                     )}
                     <button
                        type="button"
                        onClick={handleExportPDF}
                        className="h-11 sm:h-12 px-5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl sm:rounded-2xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                     >
                        <FileDown size={15} />
                        <span>{theme?.language === 'so' ? 'Warbixinta PDF' : isRTL ? 'تقرير الرواتب' : 'Payroll Report'}</span>
                     </button>
                  </div>
               </div>

               {/* Watermark */}
               <div className={`absolute -bottom-8 ${isRTL ? '-left-8' : '-right-8'} text-white/5 pointer-events-none transform -rotate-12`}>
                  <Wallet size={240} />
               </div>
            </div>

            {/* Filter & Actions Responsive Toolbar */}
            <div className="bg-white/95 dark:bg-slate-900/80 p-2.5 sm:p-3.5 lg:p-4 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3 lg:gap-4 transition-all">
               {/* Search bar + count pill */}
               <div className="flex flex-row items-center gap-2 sm:gap-3 flex-1 min-w-0 w-full lg:w-auto">
                  <div className="relative flex-1 min-w-0 group">
                     <Search className={`absolute ${isRTL ? 'right-3 sm:right-3.5' : 'left-3 sm:left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors pointer-events-none`} size={16} />
                     <input 
                        type="text" 
                        value={payrollSearchQuery}
                        onChange={e => setPayrollSearchQuery(e.target.value)}
                        placeholder={
                           theme?.language === 'so' 
                              ? 'Raadi magaca shaqaalaha, sharaxaadda ama taariikhda...' 
                              : isRTL 
                              ? 'البحث باسم الموظف، الوصف، أو التاريخ...' 
                              : 'Search beneficiary name, description, date...'
                        } 
                        className={`w-full h-10 sm:h-11 ${isRTL ? 'pr-10 sm:pr-11 pl-9' : 'pl-10 sm:pl-11 pr-9'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:truncate focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none transition-all shadow-xs`}
                     />
                     {payrollSearchQuery && (
                        <button
                           type="button"
                           onClick={() => setPayrollSearchQuery('')}
                           className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer`}
                        >
                           <X size={14} />
                        </button>
                     )}
                  </div>
                  
                  {/* Count Pill */}
                  <div className="h-10 sm:h-11 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 bg-slate-50 dark:bg-slate-800/90 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs shrink-0 select-none">
                     <Receipt size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                     <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <span className="sm:hidden font-mono font-bold text-xs text-slate-700 dark:text-slate-200">{filteredPayrollHistory.length}</span>
                        <span className="hidden sm:inline">{filteredPayrollHistory.length} {theme?.language === 'so' ? 'Diiwaan' : isRTL ? 'سجل' : 'Vouchers'}</span>
                     </span>
                  </div>
               </div>

               {/* Filter Dropdowns & Action Buttons */}
               <div className="grid grid-cols-2 sm:flex sm:flex-row items-center gap-2 sm:gap-2.5 lg:gap-3 shrink-0 w-full lg:w-auto">
                  {/* Sort Order */}
                  <select
                     value={payrollSort}
                     onChange={e => setPayrollSort(e.target.value as any)}
                     className={`h-10 sm:h-11 ${isRTL ? 'pr-3 pl-8' : 'pl-3 pr-8'} rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/90 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-xs`}
                  >
                     <option value="newest">{theme?.language === 'so' ? 'Ugu Dambeeyay' : isRTL ? 'الأحدث أولاً' : 'Newest Date'}</option>
                     <option value="oldest">{theme?.language === 'so' ? 'Ugu Horreeyay' : isRTL ? 'الأقدم أولاً' : 'Oldest Date'}</option>
                     <option value="highest">{theme?.language === 'so' ? 'Qaddarka Sare' : isRTL ? 'الأعلى مبلغاً' : 'Highest Amount'}</option>
                     <option value="lowest">{theme?.language === 'so' ? 'Qaddarka Hoose' : isRTL ? 'الأقل مبلغاً' : 'Lowest Amount'}</option>
                  </select>

                  {/* Import / Export Group */}
                  {(canImportCurrent || canExportCurrent) && (
                     <div className="col-span-2 sm:col-span-1 flex items-center justify-between bg-slate-50 dark:bg-slate-800/90 h-10 sm:h-11 px-1 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs">
                        {canImportCurrent && (
                           <button 
                              type="button"
                              onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} 
                              className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              title={t('bulkImport')}
                           >
                              <TableProperties size={14} />
                              <span className="hidden md:inline">{t('bulkImport')}</span>
                           </button>
                        )}
                        {canImportCurrent && canExportCurrent && <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />}
                        {canExportCurrent && (
                           <div className="relative">
                              <button 
                                 type="button"
                                 onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} 
                                 className="px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                              >
                                 <Download size={14} />
                                 <span>{t('exportLabel')}</span>
                                 <ChevronDown size={11} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                              </button>
                              {isExportMenuOpen && (
                                 <div className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-2 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-30 border border-slate-100 dark:border-slate-700 p-1 animate-in fade-in zoom-in-95`}>
                                    <button onClick={handleExportCSV} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileSpreadsheet size={13} className="text-emerald-500" />
                                       <span>{t('exportCsv')}</span>
                                    </button>
                                    <button onClick={handleExportPDF} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-2`}>
                                       <FileDown size={13} className="text-rose-500" />
                                       <span>{t('exportPdf')}</span>
                                    </button>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}
               </div>
            </div>

            {/* Payroll History Ledger & Table */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-[2rem] border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden">
               <div className="overflow-x-auto">
                  <table className={`w-full ${isRTL ? 'text-right' : 'text-left'} border-collapse`}>
                     <thead className="bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-700/80">
                        <tr>
                           <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('colBeneficiary')}</th>
                           <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('colDate')}</th>
                           <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('colDescription')}</th>
                           <th className="px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{t('statusLabel')}</th>
                           <th className={`px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`}>{t('colAmount')}</th>
                           <th className={`px-4 sm:px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`}>{t('colActions')}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {filteredPayrollHistory.map(p => {
                           const emp = instructors.find(i => i.id === p.personId);
                           return (
                              <tr 
                                 key={p.id} 
                                 onClick={() => setViewingPayrollDetail(p)}
                                 className="hover:bg-indigo-50/30 dark:hover:bg-slate-700/30 transition-colors cursor-pointer group"
                              >
                                 {/* Beneficiary */}
                                 <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                    <div className="flex items-center gap-3">
                                       <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 border border-indigo-100 dark:border-indigo-800/60 group-hover:scale-105 transition-transform">
                                          {emp?.avatarUrl ? (
                                             <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover" />
                                          ) : (
                                             <span>{p.relatedName ? p.relatedName[0] : 'S'}</span>
                                          )}
                                       </div>
                                       <div className="min-w-0">
                                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                                             {p.relatedName}
                                          </p>
                                          <p className="text-[10px] text-slate-400 truncate">
                                             {emp?.email || 'staff@medibridge.internal'}
                                          </p>
                                       </div>
                                    </div>
                                 </td>

                                 {/* Date */}
                                 <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                                       <Calendar size={13} className="text-slate-400 shrink-0" />
                                       <span dir="ltr">{p.date}</span>
                                    </div>
                                 </td>

                                 {/* Description */}
                                 <td className="px-4 sm:px-6 py-3.5 max-w-[200px] truncate">
                                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium truncate" title={p.description}>
                                       {p.description}
                                    </p>
                                    <p className="text-[10px] text-slate-400">
                                       {theme?.language === 'so' ? 'Mushaharka tooska ah' : 'Direct Clearing'}
                                    </p>
                                 </td>

                                 {/* Status */}
                                 <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                                    <div className="flex flex-col items-start gap-1">
                                       <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                          <span>{getStatusLabel(p.status || 'Settled')}</span>
                                       </span>
                                       {pendingHrDeleteIds.Finance.has(p.id) && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                                             {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                                          </span>
                                       )}
                                    </div>
                                 </td>

                                 {/* Amount */}
                                 <td className={`px-4 sm:px-6 py-3.5 whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`}>
                                    <span className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                                       <span dir="ltr">{currSym}{p.amount.toLocaleString()}</span>
                                    </span>
                                 </td>

                                 {/* Actions */}
                                 <td className={`px-4 sm:px-6 py-3.5 whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'}`} onClick={e => e.stopPropagation()}>
                                    <div className={`flex items-center ${isRTL ? 'justify-start' : 'justify-end'} gap-1.5`}>
                                       <button 
                                          type="button"
                                          onClick={() => setViewingPayrollDetail(p)}
                                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                          title={theme?.language === 'so' ? 'Eeg Faahfaahinta' : isRTL ? 'عرض سند الصرف' : 'View Payslip'}
                                       >
                                          <Eye size={15} />
                                       </button>

                                       {canWriteCurrent && (
                                          <button 
                                             type="button"
                                             onClick={() => openPayrollDeletionAudit(p, emp ? getEmployeeDisplayName(emp) : undefined)}
                                             className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                                pendingHrDeleteIds.Finance.has(p.id)
                                                   ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                                                   : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700'
                                             }`}
                                             title={
                                                pendingHrDeleteIds.Finance.has(p.id)
                                                   ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                                   : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                                             }
                                          >
                                             <Trash2 size={15} />
                                          </button>
                                       )}
                                    </div>
                                 </td>
                              </tr>
                           );
                        })}

                        {filteredPayrollHistory.length === 0 && (
                           <tr>
                              <td colSpan={6} className="py-16 text-center text-slate-400">
                                 <div className="max-w-xs mx-auto space-y-2">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2">
                                       <Receipt size={24} />
                                    </div>
                                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                       {t('noPayrollRecordsFound')}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                       {theme?.language === 'so' ? 'Wax ka beddel raadinta ama xilliga aad dooratay.' : isRTL ? 'يرجى تجربة تعديل معايير البحث.' : 'Try adjusting your search query or sort filter.'}
                                    </p>
                                 </div>
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
            </div>

         </div>
      )}
      
      {/* MODALS */}
      
      {/* Import Modal */}
      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title={`${t('bulkImport')}: ${getTabLabel(activeTab)}`} size="xl">
         <div dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300 ${isRTL ? 'text-right' : 'text-left'}`}>
            <div className="flex items-center space-x-6 rtl:space-x-reverse border-b dark:border-slate-700 pb-6">
                 <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'input' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                     <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black transition-colors ${importStep === 'input' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>1</div>
                     <span className="text-[11px] font-black uppercase tracking-wider">{t('importMatrixStep')}</span>
                 </div>
                 <div className="h-px w-12 bg-gray-200 dark:border-slate-700"></div>
                 <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'preview' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                     <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black transition-colors ${importStep === 'preview' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>2</div>
                     <span className="text-[11px] font-black uppercase tracking-wider">{t('registryAuditStep')}</span>
                 </div>
             </div>

            {importStep === 'input' ? (
               <div className="space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                     <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-[2rem] border border-indigo-100 dark:border-indigo-800 flex flex-col justify-between relative overflow-hidden shadow-inner">
                        <div className="z-10">
                           <div className="flex items-center gap-3 mb-4">
                              <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm text-indigo-600"><FileSpreadsheet size={24}/></div>
                              <h4 className="text-[10px] font-black text-indigo-700 dark:text-indigo-400 uppercase tracking-widest">{t('matrixProtocolHeader')}</h4>
                           </div>
                           <p className="text-xs text-indigo-800 dark:text-indigo-200 leading-relaxed font-medium mb-6">
                              {t('matrixProtocolDesc')}
                           </p>
                        </div>
                        <button onClick={downloadTemplate} className="z-10 inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-wider shadow-lg shadow-indigo-600/20 transition-all active:scale-95 group hover:bg-indigo-700"><FileDown size={14} className="group-hover:translate-y-0.5 transition-transform"/> {t('downloadTemplateBtn')}</button>
                        <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-5 pointer-events-none transition-transform group-hover:scale-110`}><Database size={150} /></div>
                     </div>
                     <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2.5rem] border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center group hover:border-indigo-400 transition-all cursor-pointer relative overflow-hidden">
                         <div className="p-5 bg-white dark:bg-slate-800 rounded-3xl shadow-sm mb-4 group-hover:scale-110 transition-transform">
                            <Upload size={36} className="text-indigo-500" />
                         </div>
                         <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-6">{t('dropRegistryPrompt')}</p>
                         <label className="cursor-pointer relative z-10"><span className="bg-white dark:bg-slate-800 px-10 py-3.5 rounded-2xl border-2 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest hover:shadow-2xl hover:border-indigo-50 transition-all shadow-sm">{t('selectFileBtn')}</span><input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} /></label>
                      </div>
                  </div>
                  <textarea 
                     className="w-full h-48 p-4 text-xs font-mono border-2 border-gray-100 dark:border-slate-700 rounded-[2rem] bg-white dark:bg-slate-900 shadow-inner focus:ring-8 focus:ring-indigo-500/5 outline-none transition-all"
                     placeholder={t('pasteCsvPlaceholder')}
                     value={importText}
                     onChange={e => setImportText(e.target.value)}
                  />
                  <div className="flex justify-end border-t dark:border-slate-700 pt-4">
                     <Button onClick={parseImportData} disabled={!importText.trim()} className="h-12 px-10 rounded-2xl bg-indigo-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl">{t('verifyDataBtn')}</Button>
                  </div>
               </div>
            ) : (
               <div className="space-y-6">
                  <div className="flex justify-between items-center px-4">
                      <div className="flex items-center gap-3">
                         <ShieldCheck size={28} className="text-indigo-600" /> 
                         <div>
                            <h4 className="font-black text-gray-900 dark:text-white uppercase text-sm tracking-tight">{t('dataVerificationFeed')}</h4>
                            <span className="text-[9px] font-black uppercase text-gray-400 tracking-widest">{t('validatingRecordsCount').replace('{n}', String(parsedImportData.length))}</span>
                         </div>
                      </div>
                      <div className="flex gap-3">
                         <div className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-6 py-2 rounded-2xl border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2 shadow-sm">
                            <CheckCircle2 size={16} />
                            <span className="text-[11px] font-black uppercase tracking-widest">{t('recordsVerifiedBadge').replace('{n}', String(parsedImportData.filter(p => p.valid).length))}</span>
                         </div>
                         {parsedImportData.filter(p => !p.valid).length > 0 && (
                            <div className="bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 px-6 py-2 rounded-2xl border border-rose-100 dark:border-rose-900/50 flex items-center gap-2 shadow-sm">
                               <CheckCircle2 size={16} />
                               <span className="text-[11px] font-black uppercase tracking-widest">{t('recordsBlockedBadge').replace('{n}', String(parsedImportData.filter(p => !p.valid).length))}</span>
                            </div>
                         )}
                      </div>
                   </div>

                  <div className="max-h-[300px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2rem] bg-gray-50/50 dark:bg-slate-900/50 shadow-inner">
                     <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                        <thead className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 sticky top-0 z-10 shadow-sm">
                           <tr><th className="px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest w-24">{t('statusLabel')}</th><th className="px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('colRowDataPreview')}</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                           {parsedImportData.map((p, i) => (
                              <tr key={i} className={p.valid ? 'hover:bg-white dark:hover:bg-slate-800/50 transition-colors' : 'bg-rose-50/50 dark:bg-rose-900/10 animate-pulse'}>
                                 <td className="px-8 py-6">{p.valid ? <CheckCircle2 size={20} className="text-emerald-500"/> : <XCircle size={20} className="text-rose-500"/>}</td>
                                 <td className="px-8 py-6 text-xs font-mono text-gray-600 dark:text-gray-300">{JSON.stringify(p.data).slice(0, 60)}... <span className="text-rose-500 font-bold">{p.message}</span></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex justify-between border-t dark:border-slate-700 pt-4">
                     <Button variant="secondary" onClick={() => setImportStep('input')} className="rounded-2xl px-10 h-14 font-black uppercase text-[10px] tracking-wider shadow-sm">{t('backToMatrixBtn')}</Button>
                     <Button onClick={confirmImport} disabled={parsedImportData.filter(p=>p.valid).length === 0} className="h-14 px-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-[11px] tracking-wider shadow-2xl shadow-emerald-600/30 transition-all active:scale-95 flex items-center gap-3"><Zap size={20}/> {t('commitVerifiedStaffBtn').replace('{n}', String(parsedImportData.filter(p => p.valid).length))}</Button>
                  </div>
               </div>
            )}
         </div>
      </Modal>

      {/* Add / Edit Employee Registry Modal (Portaled over Header & Sidebar) */}
      {isStaffModalOpen && typeof document !== 'undefined' && createPortal((() => {
        const previewFullName = [staffFormData.title, staffFormData.firstName, staffFormData.middleName, staffFormData.lastName].filter(Boolean).join(' ').trim() || tr('New Employee', 'Shaqaale Cusub', 'موظف جديد', 'አዲስ ሰራተኛ');
        const previewAvatar = (staffFormData.avatarUrl || '').trim() || getInitialsAvatar(previewFullName);
        const roleLabel = staffFormData.subject?.trim() || tr('Clinical Role Pending', 'Xilka Lama Qorin', 'الدور الوظيفي قيد التحديد', 'የስራ ድርሻ አልተገለጸም');

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={closeStaffModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="employee-registry-modal-title"
              className={`bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden ${isRTL ? 'text-right' : 'text-left'}`}
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Header */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-slate-800 border border-white/15 overflow-hidden shrink-0 shadow-md">
                    <img
                      src={previewAvatar}
                      alt={previewFullName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span className="font-semibold text-indigo-300 truncate max-w-[180px]">
                        {roleLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getStatusLabel(staffFormData.status || 'Active')}</span>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono font-semibold text-emerald-300 tabular-nums">
                        {currSym}{(Number(staffFormData.salary) || 0).toLocaleString()}
                      </span>
                    </div>
                    <h3
                      id="employee-registry-modal-title"
                      className="text-base sm:text-xl font-bold text-white tracking-tight truncate mt-0.5"
                    >
                      {editingStaffId
                        ? (t('updateEmployeeProfileTitle') || tr('Update Employee Profile', 'Cusboonaysii Diiwaanka Shaqaalaha', 'تحديث ملف الموظف', 'የሰራተኛ መገለጫ አዘምን'))
                        : (t('registerNewStaffTitle') || tr('Employee Registry & Onboarding', 'Diiwaangelinta Shaqaalaha Cusub', 'تسجيل موظف جديد', 'የሰራተኛ ምዝገባ'))}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {previewFullName}
                      {staffFormData.subject ? ` · ${staffFormData.subject}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeStaffModal}
                  aria-label={t('closeBtn') || 'Close'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleAddStaffSubmit} className="flex-1 min-h-0 flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                  {/* Section 1: Employee Profile Photo & Identity */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Camera size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '1. Employee Profile Photo & Identity',
                          '1. Sawirka Profile-ka & Aqoonsiga Shaqaalaha',
                          '1. الصورة الشخصية والهوية الوظيفية',
                          '1. የሰራተኛ መገለጫ ፎቶ እና ማንነት'
                        )}
                      </h4>
                    </div>

                    {/* Profile Photo Dropzone & URL Uploader */}
                    <div
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) processStaffAvatarFile(file);
                      }}
                      className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-4 transition-colors hover:border-indigo-400 dark:hover:border-indigo-600"
                    >
                      <input
                        ref={staffAvatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleStaffAvatarUpload}
                        className="hidden"
                      />
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3.5 shrink-0">
                          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs shrink-0">
                            <img
                              src={previewAvatar}
                              alt="Employee preview"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="sm:hidden">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {t('staffAvatarLabel') || tr('Employee Profile Photo', 'Sawirka Profile-ka Shaqaalaha', 'الصورة الشخصية للموظف', 'የሰራተኛ መገለጫ ፎቶ')}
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
                                {t('staffAvatarLabel') || tr('Employee Profile Photo', 'Sawirka Profile-ka Shaqaalaha', 'الصورة الشخصية للموظف', 'የሰራተኛ መገለጫ ፎቶ')}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {tr(
                                  'Drag & drop or upload PNG, JPG, SVG, WEBP (max 5MB), or paste an image URL.',
                                  'Soo jiid ama dooro sawirka shaqaalaha (PNG, JPG, SVG, WEBP — ugu badnaan 5MB) ama geli URL.',
                                  'اسحب وأفلت أو ارفع صورة (PNG أو JPG أو SVG أو WEBP بحد أقصى 5 ميجابايت) أو الصق رابطاً.',
                                  'ምስል ይጎትቱ ወይም ይምረጡ (PNG, JPG, SVG, WEBP — ከ5MB ያልበለጠ) ወይም URL ያስገቡ።'
                                )}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => staffAvatarInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Upload size={14} />
                                <span>{t('choosePhotoBtn') || tr('Upload Photo', 'Soo Geli Sawir', 'رفع صورة', 'ፎቶ ስቀል')}</span>
                              </button>
                              {staffFormData.avatarUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStaffFormData(prev => ({ ...prev, avatarUrl: '' }));
                                    setStaffAvatarUploadError(null);
                                  }}
                                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Trash2 size={13} />
                                  <span>{t('deletePhotoBtn') || tr('Remove', 'Ka Saar', 'حذف', 'አስወግድ')}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="relative">
                            <ImageIcon size={14} className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                            <input
                              type="text"
                              value={(staffFormData.avatarUrl || '').startsWith('data:') ? '' : (staffFormData.avatarUrl || '')}
                              onChange={e => {
                                setStaffAvatarUploadError(null);
                                setStaffFormData(prev => ({ ...prev, avatarUrl: e.target.value }));
                              }}
                              placeholder={
                                (staffFormData.avatarUrl || '').startsWith('data:')
                                  ? tr('Uploaded photo ready ✓ (paste URL to replace)', 'Sawirka shaqaalaha waa la soo geliyay ✓', 'تم رفع الصورة ✓ (الصق رابطاً للاستبدال)', 'ፎቶው ተሰቅሏል ✓ (ለመተካት URL ያስገቡ)')
                                  : tr('Optional: paste image URL (https://...)', 'Ama halkan ku dheji URL-ka sawirka (https://...)', 'اختياري: الصق رابط الصورة (https://...)', 'አማራጭ፡ የምስል URL ያስገቡ (https://...)')
                              }
                              className={`w-full min-h-[38px] ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                            />
                          </div>

                          {staffAvatarUploadError && (
                            <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              {staffAvatarUploadError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Title (Optional)', 'Title (Ikhtiyaari)', 'اللقب (اختياري)', 'ማዕረግ (አማራጭ)')}
                        </label>
                        <select
                          value={staffFormData.title || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, title: e.target.value }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">{tr('No Title (None)', 'Bila Title (Midna ha dooran)', 'بدون لقب', 'ያለ ማዕረግ')}</option>
                          {STAFF_TITLE_OPTIONS.map(titleOpt => (
                            <option key={titleOpt} value={titleOpt}>{titleOpt}</option>
                          ))}
                          {staffFormData.title && !STAFF_TITLE_OPTIONS.includes(staffFormData.title) && (
                            <option value={staffFormData.title}>{staffFormData.title}</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('firstNameLabel')} *
                        </label>
                        <input
                          type="text"
                          required
                          value={staffFormData.firstName || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, firstName: e.target.value }))}
                          placeholder={tr('e.g., Amina', 'Tusaale: Amina', 'مثال: أمينة', 'ለምሳሌ፡ አሚና')}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Middle Name (Optional)', 'Magaca Labaad (Ikhtiyaari)', 'الاسم الأوسط (اختياري)', 'የአባት ስም (አማራጭ)')}
                        </label>
                        <input
                          type="text"
                          value={staffFormData.middleName || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, middleName: e.target.value }))}
                          placeholder={tr('e.g., Ali', 'Tusaale: Cali', 'مثال: علي', 'ለምሳሌ፡ አሊ')}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('lastNameLabel')} *
                        </label>
                        <input
                          type="text"
                          required
                          value={staffFormData.lastName || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, lastName: e.target.value }))}
                          placeholder={tr('e.g., Hassan', 'Tusaale: Hassan', 'مثال: حسن', 'ለምሳሌ፡ ሀሰን')}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Clinical Role & Contact Details */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Briefcase size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '2. Clinical Role & Contact Details',
                          '2. Xilka & Xiriirka Shaqaalaha',
                          '2. الدور الوظيفي ومعلومات الاتصال',
                          '2. የስራ ድርሻ እና የመገኛ አድራሻ'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('rolePositionLabel')} *
                        </label>
                        <input
                          type="text"
                          required
                          value={staffFormData.subject || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, subject: e.target.value }))}
                          placeholder={tr('e.g. Senior Specialist / Medical Interpreter', 'Tusaale: Dhakhtar Takhasus / Turjubaan Caafimaad', 'مثال: طبيب استشاري / مترجم طبي', 'ለምሳሌ፡ ስፔሻሊስት ሐኪም / የህክምና አስተርጓሚ')}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Clinical Unit / Team Program', 'Qeybta / Barnaamijka Shaqada', 'الوحدة / البرنامج التخصصي', 'የስራ ክፍል / ፕሮግራም')}
                        </label>
                        <input
                          type="text"
                          value={staffFormData.program || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, program: e.target.value }))}
                          placeholder={tr('e.g., International Patient Facilitation, Tele-Consult Unit', 'Tusaale: Xiriirinta Bukaanada Caalamiga / Tele-Consult', 'مثال: تنسيق المرضى الدوليين', 'ለምሳሌ፡ ዓለም አቀፍ የታካሚ ማስተባበሪያ')}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('institutionalEmailLabel')} *
                        </label>
                        <div className="relative">
                          <Mail size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type="email"
                            required
                            value={staffFormData.email || ''}
                            onChange={e => setStaffFormData(prev => ({ ...prev, email: e.target.value }))}
                            placeholder="name@medibridge.org"
                            className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'} py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('contactPhoneLabel')}
                        </label>
                        <div className="relative">
                          <Phone size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type="text"
                            dir="ltr"
                            value={staffFormData.phone || ''}
                            onChange={e => setStaffFormData(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="+252 61 2345678"
                            className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5 text-right' : 'pl-10 pr-3.5'} py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Compensation, Employment Status & Join Date */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <DollarSign size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '3. Compensation, Employment Status & Tenure',
                          '3. Mushaarka, Xaaladda Shaqada & Taariikhda Bilaabidda',
                          '3. الراتب والحالة الوظيفية وتاريخ الالتحاق',
                          '3. ደመወዝ፣ የስራ ሁኔታ እና የቅጥር ቀን'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('monthlySalaryLabel')} ({currCode}) *
                        </label>
                        <div className="relative">
                          <DollarSign size={14} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type="number"
                            min={0}
                            step="1"
                            required
                            value={staffFormData.salary ?? 0}
                            onChange={e => setStaffFormData(prev => ({ ...prev, salary: parseFloat(e.target.value) || 0 }))}
                            className={`w-full min-h-[42px] ${isRTL ? 'pr-9 pl-3.5 text-right' : 'pl-9 pr-3.5'} py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('statusLabel')}
                        </label>
                        <select
                          value={staffFormData.status || 'Active'}
                          onChange={e => setStaffFormData(prev => ({ ...prev, status: e.target.value as Instructor['status'] }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Active">{getStatusLabel('Active')}</option>
                          <option value="On Leave">{getStatusLabel('On Leave')}</option>
                          <option value="Terminated">{getStatusLabel('Terminated')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('joinedLabel') || tr('Join Date', 'Taariikhda Biirista', 'تاريخ الالتحاق', 'የተቀጠረበት ቀን')}
                        </label>
                        <input
                          type="date"
                          value={staffFormData.joinDate || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, joinDate: e.target.value }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </section>
                  {/* Section 4: Legal Credentials, Licensing & Employee Documents */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                          <ShieldCheck size={15} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {tr(
                              '4. Legal Credentials, Licensing & Documents',
                              '4. Sharciyada, Ruqsadaha & Dukumiintiyada Shaqaalaha',
                              '4. التراخيص القانونية والوثائق الرسمية للموظف',
                              '4. ህጋዊ ፈቃዶች እና የሰራተኛ ሰነዶች'
                            )}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {tr(
                              'Record council license numbers, ID/Passport, work authorization, and upload scanned files.',
                              'Ku diiwaangeli nambarka ruqsadda, aqoonsiga/baasaboorka, heshiiska iyo dukumiintiyada shaqaalaha.',
                              'سجل أرقام التراخيص والهوية/جواز السفر وحالة التصريح وارفع النسخ المعتمدة.',
                              'የፈቃድ ቁጥር፣ መታወቂያ/ፓስፖርት፣ የስራ ሁኔታ እና የተቃኙ ሰነዶችን ያስገቡ።'
                            )}
                          </p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 ${getWorkAuthMeta(staffFormData.workAuthorizationStatus).badgeClass}`}>
                        <FileCheck2 size={12} />
                        <span>
                          {(staffFormData.documents || []).length}{' '}
                          {tr('Doc(s)', 'Dukumiinti', 'وثائق', 'ሰነድ')}
                        </span>
                      </span>
                    </div>

                    {/* Legal & Regulatory Credential Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('National ID / Passport No.', 'Aqoonsiga Qaranka / Baasaboorka', 'رقم الهوية / جواز السفر', 'ብሔራዊ መታወቂያ / ፓስፖርት ቁጥር')}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={staffFormData.nationalIdOrPassport || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, nationalIdOrPassport: e.target.value }))}
                          placeholder="e.g., SO-PP-8941202"
                          className={`w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isRTL ? 'text-right' : 'text-left'}`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Medical / Professional License No.', 'Nambarka Ruqsadda Shaqada', 'رقم الترخيص المهني / الطبي', 'የሙያ / የህክምና ፈቃድ ቁጥር')}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={staffFormData.licenseNumber || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, licenseNumber: e.target.value }))}
                          placeholder="e.g., MB-LIC-2049"
                          className={`w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isRTL ? 'text-right' : 'text-left'}`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Issuing Authority / Council', 'Hay’adda Bixisay Ruqsadda', 'الجهة المانحة للترخيص', 'ፈቃዱን የሰጠው አካል')}
                        </label>
                        <input
                          type="text"
                          value={staffFormData.issuingAuthority || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, issuingAuthority: e.target.value }))}
                          placeholder={tr('e.g., Ministry of Health / Medical Board', 'Tusaale: Wasaaradda Caafimaadka', 'مثال: وزارة الصحة / النقابة الطبية', 'ለምሳሌ፡ ጤና ጥበቃ ሚኒስቴር')}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Legal & Work Authorization', 'Xaaladda Sharciga & Ogolaanshaha', 'حالة الاعتماد القانوني والعمل', 'ህጋዊ የስራ ፈቃድ ሁኔታ')}
                        </label>
                        <select
                          value={staffFormData.workAuthorizationStatus || 'Pending Verification'}
                          onChange={e => setStaffFormData(prev => ({ ...prev, workAuthorizationStatus: e.target.value as Instructor['workAuthorizationStatus'] }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Verified">{getWorkAuthMeta('Verified').label}</option>
                          <option value="Pending Verification">{getWorkAuthMeta('Pending Verification').label}</option>
                          <option value="Expired">{getWorkAuthMeta('Expired').label}</option>
                          <option value="Exempt">{getWorkAuthMeta('Exempt').label}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Contract Classification', 'Nooca Heshiiska Shaqada', 'نوع التعاقد الوظيفي', 'የቅጥር ውል አይነት')}
                        </label>
                        <select
                          value={staffFormData.contractType || 'Full-Time Permanent'}
                          onChange={e => setStaffFormData(prev => ({ ...prev, contractType: e.target.value as Instructor['contractType'] }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Full-Time Permanent">{getContractTypeLabel('Full-Time Permanent')}</option>
                          <option value="Specialist Consultant">{getContractTypeLabel('Specialist Consultant')}</option>
                          <option value="Fixed-Term Contract">{getContractTypeLabel('Fixed-Term Contract')}</option>
                          <option value="Part-Time / On-Call">{getContractTypeLabel('Part-Time / On-Call')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('License Expiry Date', 'Taariikhda Dhicitaanka Ruqsadda', 'تاريخ انتهاء الترخيص', 'የፈቃድ ማብቂያ ቀን')}
                        </label>
                        <input
                          type="date"
                          value={staffFormData.licenseExpiryDate || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, licenseExpiryDate: e.target.value }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('License Issue Date', 'Taariikhda Bixinta Ruqsadda', 'تاريخ إصدار الترخيص', 'ፈቃድ የተሰጠበት ቀን')}
                        </label>
                        <input
                          type="date"
                          value={staffFormData.licenseIssueDate || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, licenseIssueDate: e.target.value }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Compliance & Legal Notes', 'Faahfaahinta Sharciga & Xusuusinta', 'ملاحظات الامتثال والاعتماد القانوني', 'የህግ እና የፈቃድ ማስታወሻዎች')}
                        </label>
                        <input
                          type="text"
                          value={staffFormData.complianceNotes || ''}
                          onChange={e => setStaffFormData(prev => ({ ...prev, complianceNotes: e.target.value }))}
                          placeholder={tr('e.g., Board certification verified; background clearance on file.', 'Tusaale: Shahaadada takhasuska & dambi la’aanta waa la hubiyay.', 'مثال: تم التحقق من شهادة الاختصاص وخلو السوابق.', 'ለምሳሌ፡ የስፔሻሊቲ ሰርተፊኬት እና የጸጥታ ማረጋገጫ ተረጋግጧል።')}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Document Metadata Draft & Uploader */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 p-3.5 sm:p-4 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Paperclip size={14} className="text-indigo-500 shrink-0" />
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            {tr(
                              'Attach Employee Documents & Certificates',
                              'Ku Lifaaq Dukumiintiyada & Shahaadooyinka Shaqaalaha',
                              'إرفاق الوثائق والشهادات الرسمية للموظف',
                              'የሰራተኛ ሰነዶችን እና ማስረጃዎችን ያያይዙ'
                            )}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          PDF, JPG, PNG, DOC (max 3MB)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            {tr('Document Category', 'Nooca Dukumiintiga', 'فئة الوثيقة', 'የሰነድ ምድብ')}
                          </label>
                          <select
                            value={staffDocDraftCategory}
                            onChange={e => setStaffDocDraftCategory(e.target.value as EmployeeDocumentCategory)}
                            className="w-full min-h-[38px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            {STAFF_DOCUMENT_CATEGORIES.map(cat => (
                              <option key={cat} value={cat}>{getDocumentCategoryLabel(cat)}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            {tr('Document Title (Optional)', 'Magaca Dukumiintiga', 'عنوان الوثيقة (اختياري)', 'የሰነድ ርዕስ (አማራጭ)')}
                          </label>
                          <input
                            type="text"
                            value={staffDocDraftTitle}
                            onChange={e => setStaffDocDraftTitle(e.target.value)}
                            placeholder={tr('Auto from file name', 'Magaca faylka si toos ah', 'تلقائي من اسم الملف', 'ከፋይሉ ስም በራስ-ሰር')}
                            className="w-full min-h-[38px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            {tr('Ref / Doc Number', 'Tixraaca / Nambarka', 'رقم المرجع / الوثيقة', 'የሰነድ / ማጣቀሻ ቁጥር')}
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={staffDocDraftNumber}
                            onChange={e => setStaffDocDraftNumber(e.target.value)}
                            placeholder="DOC-2026-01"
                            className={`w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isRTL ? 'text-right' : 'text-left'}`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            {tr('Doc Expiry Date', 'Taariikhda Dhicitaanka', 'تاريخ الانتهاء', 'የማብቂያ ቀን')}
                          </label>
                          <input
                            type="date"
                            value={staffDocDraftExpiry}
                            onChange={e => setStaffDocDraftExpiry(e.target.value)}
                            className="w-full min-h-[38px] px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      <div
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => {
                          e.preventDefault();
                          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                            processStaffDocumentFiles(e.dataTransfer.files);
                          }
                        }}
                        className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
                      >
                        <input
                          ref={staffDocInputRef}
                          type="file"
                          multiple
                          accept=".pdf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx,.txt,application/pdf,image/*"
                          onChange={handleStaffDocFileChange}
                          className="hidden"
                        />
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <FileBadge size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                              {tr(
                                'Drag & drop legal files or click to browse',
                                'Soo jiid dukumiintiyada ama guji si aad u soo xulato',
                                'اسحب وأفلت الملفات القانونية أو انقر للاختيار',
                                'ህጋዊ ሰነዶችን እዚህ ይጎትቱ ወይም ለመምረጥ ጠቅ ያድርጉ'
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {tr(
                                'Passport, Medical License, CMI Certificate, Contract, Security Clearance',
                                'Baasaboor, Ruqsad Caafimaad, Shahaado, Heshiis Shaqo, Dambi La’aan',
                                'جواز السفر، رخصة المزاولة، شهادة التخصص، العقد، الخلو الأمني',
                                'ፓስፖርት፣ የህክምና ፈቃድ፣ የትምህርት ሰርተፊኬት፣ የስራ ውል'
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => staffDocInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <Upload size={14} />
                          <span>{tr('Upload Document(s)', 'Soo Geli Dukumiinti', 'رفع الوثائق', 'ሰነድ ስቀል')}</span>
                        </button>
                      </div>

                      {staffDocUploadError && (
                        <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3 py-2">
                          <AlertCircle size={14} className="shrink-0" />
                          <span>{staffDocUploadError}</span>
                        </div>
                      )}

                      {/* Attached Documents List inside Modal */}
                      {(staffFormData.documents || []).length > 0 && (
                        <div className="space-y-2 pt-1">
                          {(staffFormData.documents || []).map(docItem => {
                            const isImgOrPdf = docItem.mimeType?.startsWith('image/') || docItem.mimeType === 'application/pdf';
                            return (
                              <div
                                key={docItem.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                    {docItem.mimeType?.startsWith('image/') ? <ImageIcon size={16} /> : <FileText size={16} />}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[220px]">
                                        {docItem.title}
                                      </p>
                                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                                        {getDocumentCategoryLabel(docItem.category)}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      <span className="truncate max-w-[160px]">{docItem.fileName}</span>
                                      <span>·</span>
                                      <span className="font-mono tabular-nums">{formatDocBytes(docItem.fileSizeBytes)}</span>
                                      {docItem.documentNumber && (
                                        <>
                                          <span>·</span>
                                          <span className="font-mono text-slate-600 dark:text-slate-300">#{docItem.documentNumber}</span>
                                        </>
                                      )}
                                      {docItem.expiryDate && (
                                        <>
                                          <span>·</span>
                                          <span className="font-mono text-amber-600 dark:text-amber-400">
                                            {tr('Exp:', 'Dhac:', 'انتهاء:', 'ማብቂያ:')}{' '}{docItem.expiryDate}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-end gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStaffDocumentVerified(docItem.id)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                      docItem.verified
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                                    }`}
                                    title={tr('Toggle verification status', 'Beddel xaqiijinta', 'تغيير حالة التحقق', 'ማረጋገጫ ቀይር')}
                                  >
                                    {docItem.verified ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                                    <span>{docItem.verified ? tr('Verified', 'La Hubiyay', 'موثق', 'ተረጋግጧል') : tr('Verify', 'Hubi', 'تأكيد', 'አረጋግጥ')}</span>
                                  </button>

                                  {isImgOrPdf && docItem.dataUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewingStaffDoc(docItem)}
                                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                                      title={tr('Preview document', 'Eeg dukumiintiga', 'معاينة الوثيقة', 'ሰነዱን ተመልከት')}
                                    >
                                      <Eye size={14} />
                                    </button>
                                  )}

                                  {docItem.dataUrl && (
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadStaffDocument(docItem)}
                                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                                      title={tr('Download document', 'Soo degso', 'تحميل', 'አውርድ')}
                                    >
                                      <Download size={14} />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleRemoveStaffDocument(docItem.id)}
                                    className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                                    title={tr('Remove document', 'Ka saar dukumiintiga', 'حذف الوثيقة', 'ሰነዱን አስወግድ')}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Sticky Modal Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    {tr('* Required employee profile fields', '* Meelaha xiddigta leh waa khasab', '* الحقول المحددة مطلوبة', '* ኮከብ ያላቸው መስኮች አስፈላጊ ናቸው')}
                  </span>
                  <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={closeStaffModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {t('cancelBtn')}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {editingStaffId
                        ? tr('Update Employee', 'Cusboonaysii Shaqaalaha', 'تحديث الموظف', 'ሰራተኛ አዘምን')
                        : tr('Register Employee', 'Diiwaangeli Shaqaalaha', 'تسجيل الموظف', 'ሰራተኛ መዝግብ')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}

      {/* Employee Profile Dossier Modal (Portaled over Header & Sidebar) */}
      {viewingStaff && typeof document !== 'undefined' && createPortal((() => {
        const authMeta = getWorkAuthMeta(viewingStaff.workAuthorizationStatus);
        const staffDocs = viewingStaff.documents || [];
        const isLicenseExpired = Boolean(
          viewingStaff.licenseExpiryDate && new Date(viewingStaff.licenseExpiryDate) < new Date(new Date().toISOString().split('T')[0])
        );

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={() => setViewingStaff(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="employee-dossier-modal-title"
              className={`bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[92dvh] shadow-2xl flex flex-col overflow-hidden ${isRTL ? 'text-right' : 'text-left'}`}
              onClick={e => e.stopPropagation()}
            >
              {/* Header Banner */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-white/15 bg-slate-800 flex items-center justify-center text-xl font-black overflow-hidden shrink-0 shadow-md">
                    {viewingStaff.avatarUrl ? (
                      <img src={viewingStaff.avatarUrl} alt={`${viewingStaff.firstName} ${viewingStaff.lastName}`} className="w-full h-full object-cover" />
                    ) : (
                      <span>{viewingStaff.firstName?.[0]}{viewingStaff.lastName?.[0]}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span className={viewingStaff.status === 'Active' ? 'text-emerald-300 font-semibold' : viewingStaff.status === 'On Leave' ? 'text-amber-300 font-semibold' : 'text-rose-300 font-semibold'}>
                        {getStatusLabel(viewingStaff.status)}
                      </span>
                      {viewingStaff.avatarUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-indigo-300">
                            <CheckCircle2 size={11} /> {t('photoVerifiedBadge')}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${authMeta.headerBadgeClass}`}>
                        <ShieldCheck size={11} /> {authMeta.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-300 font-mono">
                        <Paperclip size={11} /> {staffDocs.length} {tr('Docs', 'Dukumiinti', 'وثائق', 'ሰነዶች')}
                      </span>
                    </div>
                    <h3 id="employee-dossier-modal-title" className="text-lg sm:text-xl font-bold text-white tracking-tight truncate mt-0.5">
                      {getEmployeeDisplayName(viewingStaff)}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {viewingStaff.subject}
                      {viewingStaff.licenseNumber ? ` · ${tr('License:', 'Ruqsad:', 'ترخيص:', 'ፈቃድ:')} ${viewingStaff.licenseNumber}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingStaff(null)}
                  aria-label={t('closeBtn') || 'Close'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-slate-50/70 dark:bg-slate-950/40 space-y-5">
                {/* 1. Core Employment Profile Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider block mb-1">{t('rolePositionLabel')}</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingStaff.subject || tr('Clinical Staff', 'Shaqaale Caafimaad', 'كادر طبي', 'ሰራተኛ')}</span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider block mb-1">{t('monthlySalaryLabel')}</span>
                    <span className="text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums"><span dir="ltr">{currSym}{(viewingStaff.salary || 0).toLocaleString()}</span></span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider block mb-1">{t('joinedLabel')}</span>
                    <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums"><span dir="ltr">{viewingStaff.joinDate || '2025-01-15'}</span></span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider block mb-1">{t('emailAddressLabel')}</span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate block">{viewingStaff.email}</span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider block mb-1">{t('phoneLabel')}</span>
                    {(() => {
                      const waDigits = (viewingStaff.phone || '').replace(/[^\d]/g, '').replace(/^00/, '');
                      return waDigits ? (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={tr('Chat on WhatsApp', 'Toos uga fur WhatsApp', 'تواصل عبر واتساب', 'በዋትስአፕ ያግኙ')}
                          className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:underline tabular-nums cursor-pointer"
                        >
                          <span dir="ltr">{viewingStaff.phone}</span>
                          <ArrowUpRight size={13} className="shrink-0" />
                        </a>
                      ) : (
                        <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          <span dir="ltr">{isRTL ? 'غير متوفر' : 'N/A'}</span>
                        </span>
                      );
                    })()}
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider block mb-1">{tr('Unit / Contract', 'Qeybta / Heshiiska', 'الوحدة / التعاقد', 'ክፍል / ውል')}</span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block truncate">
                      {viewingStaff.program || getContractTypeLabel(viewingStaff.contractType)}
                    </span>
                  </div>
                </div>

                {/* 2. Legal & Regulatory Credentials Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <ShieldCheck size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr('Legal & Regulatory Credentials', 'Sharciyada & Ruqsadaha Shaqada', 'التراخيص والبيانات القانونية', 'ህጋዊ ፈቃዶች እና ማስረጃዎች')}
                      </h4>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${authMeta.badgeClass}`}>
                      {viewingStaff.workAuthorizationStatus === 'Expired' ? <ShieldAlert size={12} /> : <CheckCircle2 size={12} />}
                      <span>{authMeta.label}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-0.5">
                        {tr('National ID / Passport', 'Aqoonsi / Baasaboor', 'الهوية / جواز السفر', 'መታወቂያ / ፓስፖርት')}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100" dir="ltr">
                        {viewingStaff.nationalIdOrPassport || tr('Not Recorded', 'Lama Gelin', 'غير مسجل', 'አልተመዘገበም')}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-0.5">
                        {tr('Professional License No.', 'Nambarka Ruqsadda', 'رقم الترخيص المهني', 'የሙያ ፈቃድ ቁጥር')}
                      </span>
                      <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400" dir="ltr">
                        {viewingStaff.licenseNumber || tr('Not Recorded', 'Lama Gelin', 'غير مسجل', 'አልተመዘገበም')}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-0.5">
                        {tr('Issuing Authority', 'Hay’adda Bixisay', 'الجهة المانحة', 'ፈቃዱን የሰጠው አካል')}
                      </span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate block">
                        {viewingStaff.issuingAuthority || tr('Not Recorded', 'Lama Gelin', 'غير مسجل', 'አልተመዘገበም')}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-0.5">
                        {tr('Contract Classification', 'Nooca Heshiiska', 'نوع التعاقد', 'የውል አይነት')}
                      </span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {getContractTypeLabel(viewingStaff.contractType)}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-0.5">
                        {tr('License Issue Date', 'Taariikhda Bixinta', 'تاريخ الإصدار', 'የተሰጠበት ቀን')}
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-100 tabular-nums" dir="ltr">
                        {viewingStaff.licenseIssueDate || '—'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block mb-0.5">
                        {tr('License Expiry Date', 'Taariikhda Dhicitaanka', 'تاريخ الانتهاء', 'የማብቂያ ቀን')}
                      </span>
                      <span className={`text-xs font-mono font-bold tabular-nums ${isLicenseExpired ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-100'}`} dir="ltr">
                        {viewingStaff.licenseExpiryDate || '—'}
                      </span>
                    </div>
                  </div>

                  {viewingStaff.complianceNotes && (
                    <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-bold text-amber-800 dark:text-amber-300 mr-1.5">
                        {tr('Compliance Note:', 'Xusuusinta Sharciga:', 'ملاحظة قانونية:', 'የህግ ማስታወሻ:')}
                      </span>
                      {viewingStaff.complianceNotes}
                    </div>
                  )}
                </section>

                {/* 3. Uploaded Documents & Certificates Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Award size={15} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr('Employee Documents & Certificates', 'Dukumiintiyada & Shahaadooyinka Kaydsan', 'الوثائق والشهادات المرفقة', 'የተያያዙ የሰራተኛ ሰነዶች')}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {staffDocs.length} {tr('verified & archived personnel file(s)', 'fayl oo u kaydsan shaqaalahan', 'ملفات محفوظة في ملف الموظف', 'የተመዘገቡ የሰራተኛ ሰነዶች')}
                        </p>
                      </div>
                    </div>

                    {canUpdateCurrent && (
                      <button
                        type="button"
                        onClick={() => { const s = viewingStaff; setViewingStaff(null); handleOpenEditStaff(s); }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Upload size={13} />
                        <span>{tr('Add / Manage Docs', 'Ku Dar / Maamul Dukumiintiyo', 'إضافة / إدارة الوثائق', 'ሰነዶችን አክል / አስተዳድር')}</span>
                      </button>
                    )}
                  </div>

                  {staffDocs.length > 0 ? (
                    <div className="space-y-2.5">
                      {staffDocs.map(docItem => {
                        const isImgOrPdf = docItem.mimeType?.startsWith('image/') || docItem.mimeType === 'application/pdf';
                        return (
                          <div
                            key={docItem.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                {docItem.mimeType?.startsWith('image/') ? <ImageIcon size={18} /> : <FileText size={18} />}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[240px]">
                                    {docItem.title}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                                    {getDocumentCategoryLabel(docItem.category)}
                                  </span>
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                    docItem.verified
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
                                  }`}>
                                    {docItem.verified ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                                    {docItem.verified ? tr('Verified', 'La Hubiyay', 'موثق', 'ተረጋግጧል') : tr('Pending', 'Sugaya', 'قيد المراجعة', 'በመጠባበቅ')}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                  <span className="truncate max-w-[180px]">{docItem.fileName}</span>
                                  <span>·</span>
                                  <span className="font-mono tabular-nums">{formatDocBytes(docItem.fileSizeBytes)}</span>
                                  <span>·</span>
                                  <span className="font-mono tabular-nums">{tr('Uploaded:', 'La Geliyay:', 'تاريخ الرفع:', 'ተሰቅሏል:')}{' '}{docItem.uploadedAt}</span>
                                  {docItem.documentNumber && (
                                    <>
                                      <span>·</span>
                                      <span className="font-mono text-slate-700 dark:text-slate-300">#{docItem.documentNumber}</span>
                                    </>
                                  )}
                                  {docItem.expiryDate && (
                                    <>
                                      <span>·</span>
                                      <span className="font-mono text-amber-600 dark:text-amber-400">{tr('Exp:', 'Dhac:', 'انتهاء:', 'ማብቂያ:')}{' '}{docItem.expiryDate}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 shrink-0">
                              {isImgOrPdf && docItem.dataUrl && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewingStaffDoc(docItem)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  <Eye size={13} />
                                  <span>{tr('Preview', 'Eeg', 'معاينة', 'ተመልከት')}</span>
                                </button>
                              )}
                              {docItem.dataUrl && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadStaffDocument(docItem)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  <Download size={13} />
                                  <span>{tr('Download', 'Soo Degso', 'تحميل', 'አውርድ')}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-7 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/20 text-center">
                      <FileText size={26} className="mx-auto mb-2 text-slate-400 opacity-70" />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {tr('No personnel documents uploaded yet', 'Weli lama soo gelin dukumiintiyada shaqaalahan', 'لم يتم رفع وثائق لهذا الموظف بعد', 'እስካሁን ምንም የሰራተኛ ሰነድ አልተሰቀለም')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {tr(
                          'Edit the employee registry to attach medical licenses, ID/passport copies, and contracts.',
                          'Guji Wax Ka Beddel si aad ugu lifaaqdo ruqsadda, aqoonsiga, iyo heshiiska shaqada.',
                          'انقر على تعديل ملف الموظف لإرفاق التراخيص والهوية وعقود العمل.',
                          'የህክምና ፈቃድ፣ መታወቂያ እና ውል ለማያያዝ መገለጫውን ያስተካክሉ።'
                        )}
                      </p>
                    </div>
                  )}
                </section>
              </div>

              {/* Footer */}
              <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingStaff(null)}
                    className="min-h-[40px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {t('closeBtn')}
                  </button>
                  {canWriteCurrent && (
                    <button
                      type="button"
                      onClick={() => openEmployeeDeletionAudit(viewingStaff)}
                      className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 dark:hover:bg-rose-900/50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                      <span>{tr('Request Delete', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}</span>
                    </button>
                  )}
                </div>
                {canUpdateCurrent && (
                  <button
                    type="button"
                    onClick={() => { const s = viewingStaff; setViewingStaff(null); handleOpenEditStaff(s); }}
                    className="min-h-[40px] px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Pencil size={14} /> {t('editProfilePhotoBtn') || tr('Edit Employee Profile & Docs', 'Wax Ka Beddel Profile & Dukumiinti', 'تعديل الملف والوثائق', 'መገለጫ እና ሰነዶችን አስተካክል')}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* Inline Staff Document Preview Overlay */}
      {previewingStaffDoc && typeof document !== 'undefined' && createPortal(
        <div
          dir={isRTL ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setPreviewingStaffDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="shrink-0 px-5 py-3.5 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-bold truncate">{previewingStaffDoc.title}</h4>
                <p className="text-[11px] text-slate-400 truncate">
                  {getDocumentCategoryLabel(previewingStaffDoc.category)} · {previewingStaffDoc.fileName}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewingStaffDoc.dataUrl && (
                  <button
                    type="button"
                    onClick={() => handleDownloadStaffDocument(previewingStaffDoc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download size={13} />
                    <span>{tr('Download', 'Soo Degso', 'تحميل', 'አውርድ')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewingStaffDoc(null)}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label={t('closeBtn') || 'Close'}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 dark:bg-slate-950 p-4 flex items-center justify-center min-h-[360px]">
              {previewingStaffDoc.mimeType?.startsWith('image/') && previewingStaffDoc.dataUrl ? (
                <img
                  src={previewingStaffDoc.dataUrl}
                  alt={previewingStaffDoc.title}
                  className="max-w-full max-h-[72vh] rounded-xl object-contain shadow-lg"
                />
              ) : previewingStaffDoc.mimeType === 'application/pdf' && previewingStaffDoc.dataUrl ? (
                <iframe
                  src={previewingStaffDoc.dataUrl}
                  title={previewingStaffDoc.title}
                  className="w-full h-[72vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : (
                <div className="text-center py-12">
                  <FileText size={40} className="mx-auto mb-3 text-slate-400" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{previewingStaffDoc.fileName}</p>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Leave Request Modal */}
      <Modal isOpen={isLeaveModalOpen} onClose={() => setIsLeaveModalOpen(false)} title={editingLeaveId ? t('updateLeaveRequestTitle') : t('newLeaveRequestTitle')}>
         <form onSubmit={handleLeaveSubmit} dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-4 p-2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <Select label={t('colEmployee')} required value={leaveFormData.employeeId} onChange={e => setLeaveFormData({...leaveFormData, employeeId: e.target.value})} options={[{value:'', label: t('selectEmployeePrompt')}, ...instructors.map(i => ({value: i.id, label: getEmployeeDisplayName(i)}))]} />
            <div className="grid grid-cols-2 gap-4">
               <Select label={t('leaveTypeLabel')} value={leaveFormData.type} onChange={e => setLeaveFormData({...leaveFormData, type: e.target.value as any})} options={['Annual', 'Sick', 'Casual', 'Maternity', 'Study', 'Unpaid'].map(t => ({value: t, label: getLeaveTypeLabel(t)}))} />
               <Input label={t('colStatus')} disabled value={getStatusLabel('Pending')} />
            </div>
            <div className="grid grid-cols-2 gap-4">
               <Input label={t('startDateLabel')} type="date" required value={leaveFormData.startDate} onChange={e => setLeaveFormData({...leaveFormData, startDate: e.target.value})} />
               <Input label={t('endDateLabel')} type="date" required value={leaveFormData.endDate} onChange={e => setLeaveFormData({...leaveFormData, endDate: e.target.value})} />
            </div>
            <Input label={t('reasonLabel')} required value={leaveFormData.reason} onChange={e => setLeaveFormData({...leaveFormData, reason: e.target.value})} />
            <div className="flex justify-end gap-3 pt-4">
               <Button type="button" variant="ghost" onClick={() => setIsLeaveModalOpen(false)}>{t('cancelBtn')}</Button>
               <Button type="submit">{t('submitRequestBtn')}</Button>
            </div>
         </form>
      </Modal>

      {/* Vacancy Modal */}
      <Modal isOpen={isVacancyModalOpen} onClose={() => setIsVacancyModalOpen(false)} title={t('jobPostingTitle')}>
         <form onSubmit={handleVacancySubmit} dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-4 p-2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <Input label={t('jobTitleLabel')} required value={vacancyFormData.title} onChange={e => setVacancyFormData({...vacancyFormData, title: e.target.value})} />
            <div className="grid grid-cols-2 gap-4">
               <Input label={tr('Location', 'Goobta', 'الموقع', 'ቦታ')} value={vacancyFormData.location || ''} onChange={e => setVacancyFormData({...vacancyFormData, location: e.target.value})} placeholder="Main Hospital / Tele-Consult" />
               <Select label={t('employmentTypeLabel')} value={vacancyFormData.type} onChange={e => setVacancyFormData({...vacancyFormData, type: e.target.value as any})} options={['Full-time', 'Part-time', 'Contract'].map(t => ({value: t, label: getJobTypeLabel(t)}))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
               <Input label={t('closingDateLabel')} type="date" required value={vacancyFormData.closingDate} onChange={e => setVacancyFormData({...vacancyFormData, closingDate: e.target.value})} />
               <Select label={t('statusLabel')} value={vacancyFormData.status} onChange={e => setVacancyFormData({...vacancyFormData, status: e.target.value as any})} options={['Open', 'Closed', 'Draft'].map(t => ({value: t, label: getStatusLabel(t)}))} />
            </div>
            <div className="space-y-1">
               <label className="text-sm font-bold text-gray-700 dark:text-gray-300">{t('jobDescriptionLabel')}</label>
               <textarea className="w-full border rounded-xl p-3 text-sm" rows={3} value={vacancyFormData.description} onChange={e => setVacancyFormData({...vacancyFormData, description: e.target.value})}></textarea>
            </div>
            <div className="flex justify-end gap-3 pt-4">
               <Button type="button" variant="ghost" onClick={() => setIsVacancyModalOpen(false)}>{t('cancelBtn')}</Button>
               <Button type="submit">{t('postVacancySubmitBtn')}</Button>
            </div>
         </form>
      </Modal>

      {/* Payroll Confirmation Modal */}
      <Modal isOpen={isPayrollModalOpen} onClose={() => setIsPayrollModalOpen(false)} title={t('confirmPayrollRunTitle')}>
         <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 p-4 text-center">
            <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
               <DollarSign size={40} />
            </div>
            <h3 className="text-xl font-black text-gray-900 dark:text-white">
               {t('confirmPayrollPrompt').replace('{month}', payrollMonth)}
            </h3>
            <p className="text-sm text-gray-500">
               {t('confirmPayrollDesc').replace('{count}', String(activeEmployees.length)).replace('{amount}', stats.totalSalary.toLocaleString())}
            </p>
            <div className="flex justify-center gap-4 pt-4">
               <Button variant="ghost" onClick={() => setIsPayrollModalOpen(false)} className="rounded-xl px-8">{t('cancelBtn')}</Button>
               <Button onClick={runPayroll} className="rounded-xl px-10 bg-indigo-600 text-white font-black uppercase tracking-wider shadow-lg">{t('confirmAndPayBtn')}</Button>
            </div>
         </div>
      </Modal>

      {/* Official Payroll Payslip / Voucher Modal */}
      <Modal
         isOpen={!!viewingPayrollDetail}
         onClose={() => setViewingPayrollDetail(null)}
         title={theme?.language === 'so' ? 'Warqadda Bixinta Mushaharka (Payslip Voucher)' : isRTL ? 'سند صرف الراتب المعتمد' : 'Official Payslip Voucher'}
      >
         {viewingPayrollDetail && (() => {
            const emp = instructors.find(i => i.id === viewingPayrollDetail.personId);
            return (
               <div dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-4 p-2 sm:p-3 ${isRTL ? 'text-right' : 'text-left'}`}>
                  {/* Voucher Header Banner */}
                  <div className="p-4 bg-slate-900 text-white rounded-2xl flex items-center justify-between border border-slate-800 shadow-sm relative overflow-hidden">
                     <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-1">
                           <ShieldCheck size={16} className="text-emerald-400" />
                           <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Medi-Bridge Enterprise Financial Clearing</span>
                        </div>
                        <h4 className="text-lg font-black text-white font-mono">
                           #MB-PAY-{viewingPayrollDetail.id.slice(0, 8).toUpperCase()}
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                           {viewingPayrollDetail.description}
                        </p>
                     </div>
                     <div className="text-right z-10 shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                           <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                           <span>{getStatusLabel(viewingPayrollDetail.status || 'Settled')}</span>
                        </span>
                     </div>
                  </div>

                  {/* Beneficiary Details Card */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3.5">
                     <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                        {emp?.avatarUrl ? (
                           <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover rounded-xl" />
                        ) : (
                           <span>{viewingPayrollDetail.relatedName ? viewingPayrollDetail.relatedName[0] : 'S'}</span>
                        )}
                     </div>
                     <div className="min-w-0 flex-1">
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                           {viewingPayrollDetail.relatedName}
                        </h5>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                           {emp?.subject || tr('Clinical Staff', 'Shaqaale Caafimaad', 'كادر طبي', 'ሰራተኛ')} • {emp?.email || 'staff@medibridge.internal'}
                        </p>
                     </div>
                     <div className="text-right shrink-0">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">{theme?.language === 'so' ? 'Taariikhda' : 'Date'}</span>
                        <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">{viewingPayrollDetail.date}</span>
                     </div>
                  </div>

                  {/* Itemized Calculation Matrix */}
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                     <div className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-slate-800/40">
                        <span className="font-semibold text-slate-600 dark:text-slate-300">{theme?.language === 'so' ? 'Mushaharka Aasaasiga ah (Base Salary)' : 'Base Monthly Salary'}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{currSym}{viewingPayrollDetail.amount.toLocaleString()}</span>
                     </div>
                     <div className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-slate-800/40">
                        <span className="font-semibold text-slate-600 dark:text-slate-300">{theme?.language === 'so' ? 'Gunnooyinka Dhaqtarka & Kalkaaliyaha' : 'Clinical & On-Call Allowances'}</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{theme?.language === 'so' ? 'Lagu daray' : 'Included'}</span>
                     </div>
                     <div className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-slate-800/40">
                        <span className="font-semibold text-slate-600 dark:text-slate-300">{theme?.language === 'so' ? 'Jariidada Canshuurta & Caymiska' : 'Deductions & Withholdings'}</span>
                        <span className="font-mono text-slate-400">{currSym}0.00</span>
                     </div>
                     <div className="flex items-center justify-between p-3.5 bg-indigo-50/70 dark:bg-indigo-950/40 text-sm font-bold">
                        <span className="text-indigo-900 dark:text-indigo-200">{theme?.language === 'so' ? 'Wadarta Net ee La Bixiyay' : 'Net Disbursed Amount'}</span>
                        <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-base">{currSym}{viewingPayrollDetail.amount.toLocaleString()}</span>
                     </div>
                  </div>

                  {/* Payment Channel Verification */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs">
                     <div className="flex items-center gap-2">
                        <CreditCard size={15} className="text-indigo-600 dark:text-indigo-400" />
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                           {theme?.language === 'so' ? 'Dariiqa Bixinta: Xisaabinta Tooska ah ee Bangiga' : 'Method: Direct Institutional Health Clearing'}
                        </span>
                     </div>
                     <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Check size={14} />
                        <span>{theme?.language === 'so' ? 'La Hubiyay' : 'Verified'}</span>
                     </div>
                  </div>

                  {/* Modal Footer Actions */}
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                     {canWriteCurrent && (
                        <button
                           type="button"
                           onClick={() => openPayrollDeletionAudit(viewingPayrollDetail)}
                           className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                           <Trash2 size={14} />
                           <span>{tr('Request Delete', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}</span>
                        </button>
                     )}
                     <div className="flex items-center gap-2 ms-auto">
                        <Button 
                           variant="ghost"
                           onClick={() => setViewingPayrollDetail(null)}
                           className="px-4 py-2 text-xs font-bold"
                        >
                           {t('closeBtn') || 'Close'}
                        </Button>
                     </div>
                  </div>
               </div>
            );
         })()}
      </Modal>

      {/* Vacancy Detail Dossier Modal */}
      <Modal 
         isOpen={!!viewingVacancyDetail} 
         onClose={() => setViewingVacancyDetail(null)} 
         title={theme?.language === 'so' ? 'Dossier-ka Booska Shaqada' : isRTL ? 'تفاصيل شاغر الوظيفة' : 'Job Vacancy Dossier'}
      >
         {viewingVacancyDetail && (() => {
            const statusBadgeClass = (() => {
               switch (viewingVacancyDetail.status) {
                  case 'Open': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60';
                  case 'Closed': return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';
                  case 'Draft': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60';
                  default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
               }
            })();

            return (
               <div dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-4 p-2 sm:p-3 ${isRTL ? 'text-right' : 'text-left'}`}>
                  {/* Header Profile */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 flex items-start justify-between gap-3">
                     <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shrink-0 border border-indigo-100 dark:border-indigo-800/60 shadow-xs">
                           <Briefcase size={22} />
                        </div>
                        <div>
                           <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                              {viewingVacancyDetail.title}
                           </h4>
                           <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                              {getJobTypeLabel(viewingVacancyDetail.type)} • {viewingVacancyDetail.location || tr('Main Hospital / Tele-Consult', 'Cisbitaalka Guud', 'المستشفى الرئيسي', 'ዋና ሆስፒታል')}
                           </p>
                        </div>
                     </div>
                     <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border shrink-0 ${statusBadgeClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${viewingVacancyDetail.status === 'Open' ? 'bg-emerald-500 animate-pulse' : viewingVacancyDetail.status === 'Draft' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                        <span>{getStatusLabel(viewingVacancyDetail.status)}</span>
                     </span>
                  </div>

                  {/* Key Stats Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                     <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                        <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                           <MapPin size={11} /> {theme?.language === 'so' ? 'Goobta' : isRTL ? 'الموقع' : 'Location'}
                        </p>
                        <p className="text-xs font-black text-slate-800 dark:text-slate-200 mt-1 truncate">
                           {viewingVacancyDetail.location || 'Main Hospital'}
                        </p>
                     </div>
                     <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                        <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                           <Users size={11} /> {theme?.language === 'so' ? 'Codsadayaasha' : isRTL ? 'المتقدمين' : 'Applicants'}
                        </p>
                        <p className="text-xs font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1">
                           {viewingVacancyDetail.applicantsCount} {theme?.language === 'so' ? 'Codsade' : 'Candidates'}
                        </p>
                     </div>
                     <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800 col-span-2 sm:col-span-1">
                        <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                           <Calendar size={11} /> {theme?.language === 'so' ? 'Taariikhda Xiritaanka' : isRTL ? 'آخر موعد' : 'Closing Date'}
                        </p>
                        <p className="text-xs font-black font-mono text-slate-800 dark:text-slate-200 mt-1">
                           {viewingVacancyDetail.closingDate || (theme?.language === 'so' ? 'Ilaa la buuxiyo' : 'Until filled')}
                        </p>
                     </div>
                  </div>

                  {/* Full Job Description */}
                  <div className="space-y-1.5">
                     <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        {theme?.language === 'so' ? 'Faahfaahinta & Shuruudaha Booska' : isRTL ? 'الوصف الوظيفي والشروط' : 'Job Description & Specifications'}
                     </label>
                     <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed min-h-[90px] whitespace-pre-wrap max-h-56 overflow-y-auto">
                        {viewingVacancyDetail.description || (theme?.language === 'so' ? 'Faahfaahin dheeri ah laguma darin booskan shaqo.' : 'No detailed specifications provided for this position.')}
                     </div>
                  </div>

                  {/* Actions in Dossier Modal */}
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                     {canWriteCurrent && (
                        <button 
                           type="button"
                           onClick={() => openVacancyDeletionAudit(viewingVacancyDetail)}
                           className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                           <Trash2 size={14} />
                           <span>{tr('Request Delete', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}</span>
                        </button>
                     )}
                     <div className="flex items-center gap-2 ms-auto">
                        {canUpdateCurrent && (
                           <Button 
                              onClick={() => {
                                 setEditingVacancyId(viewingVacancyDetail.id);
                                 setVacancyFormData(viewingVacancyDetail);
                                 setViewingVacancyDetail(null);
                                 setIsVacancyModalOpen(true);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                           >
                              <Pencil size={14} />
                              <span>{t('editLabel') || 'Edit'}</span>
                           </Button>
                        )}
                        <Button 
                           variant="ghost" 
                           onClick={() => setViewingVacancyDetail(null)}
                           className="px-4 py-2 text-xs font-bold"
                        >
                           {t('closeBtn') || 'Close'}
                        </Button>
                     </div>
                  </div>
               </div>
            );
         })()}
      </Modal>

      {/* Leave Detail Dossier Modal */}
      <Modal 
         isOpen={!!viewingLeaveDetail} 
         onClose={() => setViewingLeaveDetail(null)} 
         title={theme?.language === 'so' ? 'Faahfaahinta Codsiga Fasaxa' : theme?.language === 'ar' ? 'تفاصيل طلب الإجازة' : 'Leave Request Dossier'}
      >
         {viewingLeaveDetail && (() => {
            const emp = instructors.find(i => i.id === viewingLeaveDetail.employeeId);
            return (
               <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 p-1">
                  {/* Employee card */}
                  <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
                     <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base overflow-hidden shrink-0 shadow-sm">
                        {emp?.avatarUrl ? (
                           <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                           <span>{emp?.firstName[0] || '?'}</span>
                        )}
                     </div>
                     <div className="min-w-0 flex-1">
                        <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                           {emp ? `${emp.firstName} ${emp.lastName}` : (isRTL ? 'غير معروف' : 'Unknown')}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold truncate">
                           {emp?.subject || tr('Clinical Staff', 'Shaqaale Caafimaad', 'كادر طبي', 'ሰራተኛ')} • {emp?.email || 'staff@medibridge.internal'}
                        </p>
                     </div>
                     <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                        viewingLeaveDetail.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/80' :
                        viewingLeaveDetail.status === 'Rejected' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/80' :
                        'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/80'
                     }`}>
                        {getStatusLabel(viewingLeaveDetail.status)}
                     </span>
                  </div>

                  {/* Summary Metric Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                     <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                        <p className="text-[10px] font-bold uppercase text-slate-400">{theme?.language === 'so' ? 'Nooca Fasaxa' : 'Leave Type'}</p>
                        <p className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-0.5">{getLeaveTypeLabel(viewingLeaveDetail.type)}</p>
                     </div>
                     <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
                        <p className="text-[10px] font-bold uppercase text-slate-400">{theme?.language === 'so' ? 'Muddada' : 'Total Days'}</p>
                        <p className="text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5">{viewingLeaveDetail.days} {theme?.language === 'so' ? 'Maalmood' : isRTL ? 'أيام' : 'Days'}</p>
                     </div>
                     <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-800 col-span-2 sm:col-span-1">
                        <p className="text-[10px] font-bold uppercase text-slate-400">{theme?.language === 'so' ? 'Taariikhda Codsiga' : 'Applied Date'}</p>
                        <p className="text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5">{viewingLeaveDetail.appliedOn}</p>
                     </div>
                  </div>

                  {/* Date Period Card */}
                  <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-between text-xs font-mono font-bold text-indigo-900 dark:text-indigo-200">
                     <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-indigo-600 dark:text-indigo-400" />
                        <span>{viewingLeaveDetail.startDate}</span>
                     </div>
                     <span className="text-indigo-400 font-sans">→</span>
                     <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-indigo-600 dark:text-indigo-400" />
                        <span>{viewingLeaveDetail.endDate}</span>
                     </div>
                  </div>

                  {/* Reason Text */}
                  <div className="space-y-1.5">
                     <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        {theme?.language === 'so' ? 'Sababta & Faahfaahinta Fasaxa' : 'Reason / Justification'}
                     </label>
                     <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed min-h-[60px]">
                        {viewingLeaveDetail.reason || (theme?.language === 'so' ? 'Faahfaahin lama bixin' : 'No details provided')}
                     </div>
                  </div>

                  {/* Action Buttons in Modal */}
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                     {canWriteCurrent && (
                        <button 
                           type="button"
                           onClick={() => openLeaveDeletionAudit(viewingLeaveDetail)}
                           className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                           <Trash2 size={14} />
                           <span>{tr('Request Delete', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}</span>
                        </button>
                     )}
                     <div className="flex items-center gap-2 ms-auto">
                        {viewingLeaveDetail.status === 'Pending' && canUpdateCurrent && (
                           <>
                              <Button 
                                 variant="secondary" 
                                 onClick={() => {
                                    updateLeaveRequest({...viewingLeaveDetail, status: 'Rejected'});
                                    setViewingLeaveDetail(null);
                                 }}
                                 className="px-3.5 py-2 rounded-xl text-rose-600 border border-rose-200 dark:border-rose-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                 <XCircle size={14} />
                                 <span>{getStatusLabel('Rejected')}</span>
                              </Button>
                              <Button 
                                 onClick={() => {
                                    updateLeaveRequest({...viewingLeaveDetail, status: 'Approved'});
                                    setViewingLeaveDetail(null);
                                 }}
                                 className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                 <CheckCircle2 size={14} />
                                 <span>{getStatusLabel('Approved')}</span>
                              </Button>
                           </>
                        )}
                        <Button 
                           variant="ghost" 
                           onClick={() => setViewingLeaveDetail(null)}
                           className="px-4 py-2 text-xs font-bold"
                        >
                           {t('closeBtn') || 'Close'}
                        </Button>
                     </div>
                  </div>
               </div>
            );
         })()}
      </Modal>

      {/* Log / Edit Staff Attendance Modal */}
      <Modal
         isOpen={isAttendanceModalOpen}
         onClose={() => setIsAttendanceModalOpen(false)}
         title={editingAttendanceId
            ? tr('Update Staff Attendance Record', 'Cusboonaysii Diiwaanka Joogitaanka', 'تحديث سجل الحضور', 'የመገኘት መዝገብ አዘምን')
            : tr('Log Staff Attendance & Shift', 'Diiwaangeli Joogitaanka & Shift-ka', 'تسجيل حضور ومناوبة موظف', 'የሰራተኛ መገኘት መዝግብ')}
         size="md"
      >
         <form onSubmit={handleAttendanceSubmit} className="space-y-4">
            <Select
               label={tr('Staff Member', 'Shaqaalaha', 'الموظف', 'ሰራተኛ')}
               required
               value={attendanceFormData.staffId}
               onChange={e => setAttendanceFormData({ ...attendanceFormData, staffId: e.target.value })}
               options={[
                  { value: 'current-user', label: `${userProfile.name} (${tr('Current User', 'Adiga', 'المستخدم الحالي', 'አሁን ያለው')})` },
                  ...instructors.map(i => ({ value: i.id, label: `${getEmployeeDisplayName(i)}${i.subject ? ` — ${i.subject}` : ''}` }))
               ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
               <Input
                  label={tr('Date', 'Taariikhda', 'التاريخ', 'ቀን')}
                  type="date"
                  required
                  value={attendanceFormData.date}
                  onChange={e => setAttendanceFormData({ ...attendanceFormData, date: e.target.value })}
               />
               <Select
                  label={tr('Shift', 'Shift-ka', 'الوردية', 'ፈረቃ')}
                  value={attendanceFormData.shiftName}
                  onChange={e => setAttendanceFormData({ ...attendanceFormData, shiftName: e.target.value })}
                  options={[
                     { value: 'Morning Clinical Shift', label: 'Morning Clinical Shift' },
                     { value: 'Afternoon Shift', label: 'Afternoon Shift' },
                     { value: 'Night On-Call Shift', label: 'Night On-Call Shift' },
                     { value: 'Tele-Consult Shift', label: 'Tele-Consult Shift' }
                  ]}
               />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
               <Input
                  label={tr('Check-In Time', 'Saacadda Soo-gelitaanka', 'وقت الحضور', 'የመግቢያ ሰዓት')}
                  type="time"
                  required
                  value={attendanceFormData.checkInHHMM}
                  onChange={e => setAttendanceFormData({ ...attendanceFormData, checkInHHMM: e.target.value })}
               />
               <Input
                  label={tr('Check-Out Time', 'Saacadda Bixitaanka', 'وقت الانصراف', 'የመውጫ ሰዓት')}
                  type="time"
                  value={attendanceFormData.checkOutHHMM}
                  onChange={e => setAttendanceFormData({ ...attendanceFormData, checkOutHHMM: e.target.value })}
               />
               <Select
                  label={tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}
                  value={attendanceFormData.status}
                  onChange={e => setAttendanceFormData({ ...attendanceFormData, status: e.target.value as StaffAttendanceRecord['status'] })}
                  options={[
                     { value: 'On Shift', label: getAttendanceStatusLabel('On Shift') },
                     { value: 'Completed', label: getAttendanceStatusLabel('Completed') },
                     { value: 'Present', label: getAttendanceStatusLabel('Present') },
                     { value: 'Late', label: getAttendanceStatusLabel('Late') },
                     { value: 'Absent', label: getAttendanceStatusLabel('Absent') },
                     { value: 'On Leave', label: getAttendanceStatusLabel('On Leave') }
                  ]}
               />
            </div>
            <Input
               label={tr('Notes / Shift Summary', 'Faahfaahin & Qoraal', 'ملاحظات الوردية', 'ማስታወሻ')}
               value={attendanceFormData.notes}
               onChange={e => setAttendanceFormData({ ...attendanceFormData, notes: e.target.value })}
               placeholder={tr('Optional notes about attendance or handover...', 'Qoraal kooban oo ku saabsan shift-ka...', 'ملاحظات اختيارية...', 'አማራጭ ማስታወሻ...')}
            />
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
               <Button type="button" variant="ghost" onClick={() => setIsAttendanceModalOpen(false)}>
                  {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
               </Button>
               <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  {editingAttendanceId ? tr('Save Changes', 'Keydi Isbeddelka', 'حفظ التغييرات', 'ለውጦችን አስቀምጥ') : tr('Save Attendance', 'Keydi Joogitaanka', 'حفظ الحضور', 'መገኘትን አስቀምጥ')}
               </Button>
            </div>
         </form>
      </Modal>

      <Modal
         isOpen={isCleanUnregisteredModalOpen}
         onClose={() => setIsCleanUnregisteredModalOpen(false)}
         title={tr('Remove Unregistered Attendance Logs', 'Ka Saar Diiwaannada Aan Diiwaangashanayn', 'إزالة سجلات الحضور غير المسجلة', 'ያልተመዘገቡ የመገኘት መዝገቦችን አስወግድ')}
         size="sm"
      >
         <div className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
               {tr(
                  `${unregisteredAttendanceRecords.length} attendance record(s) belong to accounts not found in your registered HR Employees, System Users, Doctors, or Translators. Remove them from Attendance?`,
                  `${unregisteredAttendanceRecords.length} diiwaan joogitaan ah ayaan ku jirin liiska Shaqaalaha HR, System Users, Dhakhaatiirta, ama Turjubaannada kuu diiwaangashan. Ma ka saartaa Attendance-ka?`,
                  `${unregisteredAttendanceRecords.length} سجل حضور لا يرتبط بأي موظف أو مستخدم مسجل حالياً. هل تريد إزالتها؟`,
                  `${unregisteredAttendanceRecords.length} የመገኘት መዝገብ በተመዘገቡ ሰራተኞች ውስጥ አልተገኘም። ይሰረዙ?`
               )}
            </p>
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700/70 bg-slate-50 dark:bg-slate-900/60">
               {unregisteredAttendanceRecords.map(rec => (
                  <div key={rec.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                     <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{rec.staffName}</span>
                     <span className="font-mono text-[11px] text-slate-500 shrink-0">{rec.date}</span>
                  </div>
               ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
               <Button type="button" variant="ghost" onClick={() => setIsCleanUnregisteredModalOpen(false)}>
                  {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
               </Button>
               <Button type="button" onClick={handleConfirmCleanUnregistered} className="bg-rose-600 hover:bg-rose-700 text-white font-bold">
                  {tr('Remove Unregistered', 'Ka Saar Dhammaan', 'إزالة الكل', 'ሁሉንም አስወግድ')}
               </Button>
            </div>
         </div>
      </Modal>

      <DeletionAuditModal
        target={deleteAuditTarget}
        onClose={() => setDeleteAuditTarget(null)}
        onSubmitted={submitted => {
          if (viewingStaff && viewingStaff.id === submitted.entityId) setViewingStaff(null);
          if (viewingPayrollDetail && viewingPayrollDetail.id === submitted.entityId) setViewingPayrollDetail(null);
          if (viewingVacancyDetail && viewingVacancyDetail.id === submitted.entityId) setViewingVacancyDetail(null);
          if (viewingLeaveDetail && viewingLeaveDetail.id === submitted.entityId) setViewingLeaveDetail(null);
        }}
      />

    </div>
  );
};
