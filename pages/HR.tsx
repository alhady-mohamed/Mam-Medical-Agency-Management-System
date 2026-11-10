import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../services/dataService';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { Instructor, LeaveRequest, JobVacancy, Transaction } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { 
  Users, Briefcase, DollarSign, Search, 
  UserPlus, FileText, CheckCircle2, XCircle, Clock, Plus, Trash2, 
  Pencil, Filter, Download, ChevronDown, UserCheck, ShieldCheck, 
  Wallet, X, TableProperties, FileSpreadsheet, Database, FileDown, 
  Zap, FileBadge, Upload, Camera
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

type HRTab = 'Dashboard' | 'Employees' | 'Leave Management' | 'Recruitment' | 'Payroll';

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const HR = () => {
  const { 
    instructors, leaveRequests, jobVacancies, canAccessTab, canPerformAction,
    addLeaveRequest, updateLeaveRequest, deleteLeaveRequest,
    addJobVacancy, updateJobVacancy, deleteJobVacancy,
    addTransaction, faculties, addInstructor, updateInstructor, transactions,
    logAction, theme, t
  } = useData();

  const isRTL = theme?.language === 'ar';
  const currentLang = theme?.language || 'en';

  const allHRTabs = useMemo<HRTab[]>(() => ['Dashboard', 'Employees', 'Leave Management', 'Recruitment', 'Payroll'], []);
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

  // Medical Department Localization Mapping
  const departmentTranslations: Record<string, { ar: string; so: string; am: string }> = {
    'Cardiology': { ar: 'قسم أمراض وجراحة القلب', so: 'Waaxda Wadnaha (Cardiology)', am: 'የልብ ህክምና ክፍል' },
    'Oncology': { ar: 'قسم الأورام والعلاج الكيميائي', so: 'Waaxda Kansarka (Oncology)', am: 'የካንሰር ህክምና ክፍል' },
    'Neurosurgery': { ar: 'قسم جراحة المخ والأعصاب', so: 'Waaxda Qalliinka Maskaxda & Neerfaha', am: 'የነርቭ ቀዶ ህክምና ክፍል' },
    'Orthopedics': { ar: 'قسم جراحة العظام والمفاصل', so: 'Waaxda Lafaha & Kala-goysyada', am: 'የአጥንት ህክምና ክፍል' },
    'Nephrology': { ar: 'قسم أمراض الكلى والغسيل الكلوي', so: 'Waaxda Kelyaha (Nephrology)', am: 'የኩላሊት ህክምና ክፍል' },
    'Diagnostic Laboratory': { ar: 'قسم المختبر والأشعة التشخيصية', so: 'Waaxda Shaybaarka & Raajada', am: 'የላብራቶሪ ምርመራ ክፍል' },
    'Medical Interpretation': { ar: 'قسم الترجمة الطبية المعتمدة', so: 'Waaxda Turjumaadda Caafimaadka', am: 'የህክምና ትርጉም ክፍል' },
    'Medicine': { ar: 'الطب الباطني والعلوم السريرية', so: 'Waaxda Daweynta Guud', am: 'ጠቅላላ ህክምና' },
    'Health Sciences': { ar: 'العلوم الصحية والتمريض', so: 'Waaxda Kalkaalinta & Daryeelka', am: 'የጤና ሳይንስ' },
    'Engineering': { ar: 'الهندسة الطبية الحيوية', so: 'Injineerinka Qalabka Caafimaadka', am: 'የህክምና መሳሪያዎች ኢንጂነሪንግ' },
    'Science': { ar: 'المختبرات والتحاليل الطبية', so: 'Waaxda Shaybaarka Caafimaadka', am: 'የህክምና ላብራቶሪ' },
    'Economics': { ar: 'الشؤون المالية وحسابات المرضى', so: 'Waaxda Maaliyadda & Xisaabaadka', am: 'የፋይናንስ ክፍል' },
    'Business': { ar: 'إدارة المستشفى والتنسيق الطبي', so: 'Maamulka Isbitaalka & Xiriirka', am: 'የሆስፒታል አስተዳደር' }
  };

  const getLocalizedDepartment = (dept?: string) => {
    if (!dept) return dept || '';
    const cleanDept = dept.trim();
    const found = departmentTranslations[cleanDept];
    if (found && currentLang in found) {
      return found[currentLang as 'ar' | 'so' | 'am'];
    }
    return dept;
  };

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
      case 'Leave Management': return t('tabLeaveManagement');
      case 'Recruitment': return t('tabRecruitment');
      case 'Payroll': return t('tabPayroll');
      default: return tab;
    }
  };

  const getEmployeeDisplayName = (emp?: { firstName: string; lastName: string } | null) => {
    if (!emp) return '';
    const cleanFirst = (emp.firstName || '').replace(/^(Dr\.?|Prof\.?|أ\.د\.?|د\.?)\s*/i, '').trim();
    const cleanLast = (emp.lastName || '').trim();
    const prefix = isRTL ? 'د. ' : 'Dr. ';
    return `${prefix}${cleanFirst} ${cleanLast}`.trim();
  };
  
  // Employee Filter State
  const [filterDept, setFilterDept] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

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
  const [staffFormData, setStaffFormData] = useState<Partial<Instructor>>({
    firstName: '', lastName: '', email: '', faculty: '', subject: '', salary: 0, status: 'Active', phone: '', program: '', avatarUrl: ''
  });

  // Leave Modal
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [leaveFormData, setLeaveFormData] = useState<Partial<LeaveRequest>>({
    employeeId: '', type: 'Annual', startDate: '', endDate: '', reason: '', status: 'Pending'
  });
  const [editingLeaveId, setEditingLeaveId] = useState<string | null>(null);

  // Vacancy Modal
  const [isVacancyModalOpen, setIsVacancyModalOpen] = useState(false);
  const [vacancyFormData, setVacancyFormData] = useState<Partial<JobVacancy>>({
    title: '', department: '', type: 'Full-time', location: 'Main Hospital / Tele-Consult', status: 'Open', postedDate: new Date().toISOString().split('T')[0], closingDate: '', description: ''
  });
  const [editingVacancyId, setEditingVacancyId] = useState<string | null>(null);

  // Payroll Confirmation
  const [isPayrollModalOpen, setIsPayrollModalOpen] = useState(false);
  const payrollMonth = new Date().toLocaleString(isRTL ? 'ar-EG' : currentLang === 'so' ? 'so-SO' : 'en-US', { month: 'long', year: 'numeric' });

  // --- Derived Data ---
  const activeEmployees = instructors.filter(i => i.status === 'Active');
  const payrollHistory = transactions.filter(t => t.type === 'Payroll');
  
  const stats = useMemo(() => {
    const totalStaff = instructors.length;
    const activeCount = activeEmployees.length;
    const onLeave = leaveRequests.filter(l => l.status === 'Approved' && new Date(l.endDate) >= new Date()).length;
    const openJobs = jobVacancies.filter(j => j.status === 'Open').length;
    const totalSalary = activeEmployees.reduce((sum, i) => sum + (i.salary || 0), 0);
    return { totalStaff, activeCount, onLeave, openJobs, totalSalary };
  }, [instructors, leaveRequests, jobVacancies, activeEmployees]);

  const leaveDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    leaveRequests.forEach(l => { 
      const translated = getLeaveTypeLabel(l.type);
      counts[translated] = (counts[translated] || 0) + 1; 
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [leaveRequests, currentLang]);

  const deptDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    instructors.forEach(i => { 
      const translated = getLocalizedDepartment(i.faculty);
      counts[translated] = (counts[translated] || 0) + 1; 
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [instructors, currentLang]);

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

  const handleStaffAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setStaffFormData(prev => ({ ...prev, avatarUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenAddStaff = () => {
    setEditingStaffId(null);
    setStaffFormData({ firstName: '', lastName: '', email: '', faculty: faculties[0]?.name || '', subject: '', salary: 0, status: 'Active', phone: '', program: '', avatarUrl: '' });
    setIsStaffModalOpen(true);
  };

  const handleOpenEditStaff = (inst: Instructor) => {
    setEditingStaffId(inst.id);
    setStaffFormData({ ...inst });
    setIsStaffModalOpen(true);
  };

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStaffId) {
      const original = instructors.find(i => i.id === editingStaffId);
      const photoAdded = !original?.avatarUrl && !!staffFormData.avatarUrl;
      const photoReplaced = !!original?.avatarUrl && !!staffFormData.avatarUrl && original.avatarUrl !== staffFormData.avatarUrl;
      const photoRemoved = !!original?.avatarUrl && !staffFormData.avatarUrl;
      updateInstructor({ ...staffFormData, id: editingStaffId } as Instructor);
      if (photoAdded) {
        logAction('UPDATE', 'Staff Photo', `Uploaded photo for employee dossier: ${staffFormData.firstName} ${staffFormData.lastName}`, 'HR -> Personnel Media');
      } else if (photoReplaced) {
        logAction('UPDATE', 'Staff Photo', `Updated photo for employee dossier: ${staffFormData.firstName} ${staffFormData.lastName}`, 'HR -> Personnel Media');
      } else if (photoRemoved) {
        logAction('DELETE', 'Staff Photo', `Removed photo for employee dossier: ${staffFormData.firstName} ${staffFormData.lastName}`, 'HR -> Personnel Media');
      }
    } else {
      const newStaff = { ...staffFormData, id: crypto.randomUUID() } as Instructor;
      addInstructor(newStaff);
      if (newStaff.avatarUrl) {
        logAction('CREATE', 'Staff Photo', `Uploaded initial photo for new employee: ${newStaff.firstName} ${newStaff.lastName}`, 'HR -> Personnel Media');
      }
    }
    setIsStaffModalOpen(false);
    setEditingStaffId(null);
    setStaffFormData({ firstName: '', lastName: '', email: '', faculty: '', subject: '', salary: 0, status: 'Active', phone: '', program: '', avatarUrl: '' });
  };

  const runPayroll = () => {
    const date = new Date().toISOString().split('T')[0];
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
        paymentMethod: 'Bank Transfer'
      } as Transaction);
    });
    setIsPayrollModalOpen(false);
  };

  // --- Import Engine ---
  const downloadTemplate = () => {
    let headers = '';
    let filename = '';
    
    if (activeTab === 'Employees') {
        headers = 'FirstName,LastName,Email,Faculty,Subject,Salary,Status';
        filename = 'staff_template.csv';
    } else if (activeTab === 'Leave Management') {
        headers = 'EmployeeEmail,Type,StartDate,EndDate,Reason,Status';
        filename = 'leave_template.csv';
    } else if (activeTab === 'Recruitment') {
        headers = 'Title,Department,Type,Location,Status,ClosingDate';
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
          const [f, l, e, fac, sub, sal, stat] = parts;
          return { valid: true, data: { firstName: f, lastName: l, email: e, faculty: fac, subject: sub, salary: parseFloat(sal)||0, status: stat||'Active' } };
       } else if (activeTab === 'Leave Management') {
          const [email, type, start, end, reason, status] = parts;
          const emp = instructors.find(i => i.email.toLowerCase() === email.toLowerCase());
          if (!emp) return { valid: false, data: null, message: isRTL ? `البريد ${email} غير موجود` : `Email ${email} not found` };
          const days = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 3600 * 24)) + 1;
          return { valid: true, data: { employeeId: emp.id, type, startDate: start, endDate: end, days, reason, status: status||'Pending', appliedOn: new Date().toISOString().split('T')[0] } };
       } else if (activeTab === 'Recruitment') {
          const [title, dept, type, loc, stat, close] = parts;
          return { valid: true, data: { title, department: dept, type, location: loc, status: stat||'Open', closingDate: close, postedDate: new Date().toISOString().split('T')[0], applicantsCount: 0 } };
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
        headers = ['First Name', 'Last Name', 'Email', 'Faculty', 'Subject', 'Salary', 'Status'];
        rows = instructors.map(i => [i.firstName, i.lastName, i.email, i.faculty, i.subject, i.salary, i.status]);
    } else if (activeTab === 'Leave Management') {
        headers = ['Employee', 'Type', 'Start', 'End', 'Days', 'Status'];
        rows = leaveRequests.map(l => {
            const emp = instructors.find(i => i.id === l.employeeId);
            return [emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown', l.type, l.startDate, l.endDate, l.days, l.status];
        });
    } else if (activeTab === 'Recruitment') {
        headers = ['Title', 'Department', 'Type', 'Location', 'Status', 'Applicants'];
        rows = jobVacancies.map(j => [j.title, j.department, j.type, j.location, j.status, j.applicantsCount]);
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
        head = [[t('firstNameLabel') + ' & ' + t('lastNameLabel'), t('institutionalEmailLabel'), t('departmentLabel'), t('rolePositionLabel'), t('monthlySalaryLabel'), t('statusLabel')]];
        body = instructors.map(i => [`${i.firstName} ${i.lastName}`, i.email, getLocalizedDepartment(i.faculty), i.subject, `$${i.salary}`, getStatusLabel(i.status)]);
    } else if (activeTab === 'Leave Management') {
        head = [[t('colEmployee'), t('colType'), t('colDuration'), t('reasonLabel'), t('colStatus')]];
        body = leaveRequests.map(l => {
            const emp = instructors.find(i => i.id === l.employeeId);
            return [emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown', getLeaveTypeLabel(l.type), `${l.startDate} to ${l.endDate}`, l.reason, getStatusLabel(l.status)];
        });
    } else if (activeTab === 'Recruitment') {
        head = [[t('jobTitleLabel'), t('departmentLabel'), t('employmentTypeLabel'), t('statusLabel'), t('applicantsCountLabel').replace(': {n}', '')]];
        body = jobVacancies.map(j => [j.title, getLocalizedDepartment(j.department), getJobTypeLabel(j.type), getStatusLabel(j.status), j.applicantsCount]);
    } else if (activeTab === 'Payroll') {
        head = [[t('colDate'), t('colBeneficiary'), t('colDescription'), t('colAmount'), t('statusLabel')]];
        body = payrollHistory.map(p => [p.date, p.relatedName, p.description, `$${p.amount}`, getStatusLabel(p.status)]);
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
             <div className="p-2 sm:p-3.5 bg-indigo-600 text-white rounded-xl sm:rounded-2xl shadow-md sm:shadow-xl shadow-indigo-600/20 shrink-0 ring-2 sm:ring-4 ring-indigo-500/10 mt-0.5 sm:mt-0">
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
        
        <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-slate-100/80 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-inner w-full overflow-x-auto custom-scrollbar relative z-10 pt-3 border-t border-gray-100 dark:border-slate-700">
           {allowedHRTabs.map((tab) => {
             const isActive = activeTab === tab;
             return (
               <button 
                 key={tab} 
                 onClick={() => { setActiveTab(tab); setSearchTerm(''); }}
                 style={isActive ? { backgroundColor: theme.primaryColor || '#1e40af', boxShadow: `0 4px 14px ${(theme.primaryColor || '#1e40af')}40` } : {}}
                 className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex-1 cursor-pointer ${isActive ? 'text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'}`}
               >
                  <span>{getTabLabel(tab)}</span>
               </button>
             );
           })}
        </div>
      </div>

      {/* DASHBOARD TAB */}
      {activeTab === 'Dashboard' && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4">
           {/* KPI Cards */}
           <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex items-center gap-5">
                 <div className="p-4 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl shrink-0"><Users size={28}/></div>
                 <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('totalStaff')}</p>
                    <p className="text-3xl font-black text-blue-600 dark:text-blue-400">{stats.totalStaff}</p>
                 </div>
              </div>
              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex items-center gap-5">
                 <div className="p-4 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-2xl shrink-0"><Clock size={28}/></div>
                 <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('onLeave')}</p>
                    <p className="text-3xl font-black text-amber-600 dark:text-amber-400">{stats.onLeave}</p>
                 </div>
              </div>
              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex items-center gap-5">
                 <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-2xl shrink-0"><Briefcase size={28}/></div>
                 <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('openPositions')}</p>
                    <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{stats.openJobs}</p>
                 </div>
              </div>
              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex items-center gap-5">
                 <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl shrink-0"><DollarSign size={28}/></div>
                 <div className="min-w-0">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('monthlyPayroll')}</p>
                    <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                      <span dir="ltr">${stats.totalSalary.toLocaleString()}</span>
                    </p>
                 </div>
              </div>
           </div>

           <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Dept Distribution */}
              <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm h-[400px] flex flex-col">
                 <h3 className="text-lg font-black text-gray-900 dark:text-white mb-6">{t('staffByDepartment')}</h3>
                 <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                       <BarChart data={deptDistribution} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                          <XAxis type="number" hide />
                          <YAxis 
                            dataKey="name" 
                            type="category" 
                            width={130} 
                            tick={{fontSize: 10, fontWeight: 700}} 
                            axisLine={false} 
                            tickLine={false}
                            orientation={isRTL ? 'right' : 'left'}
                          />
                          <RechartsTooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', textAlign: isRTL ? 'right' : 'left'}} />
                          <Bar dataKey="count" fill="#6366f1" radius={isRTL ? [10, 0, 0, 10] : [0, 10, 10, 0]} barSize={30} />
                       </BarChart>
                    </ResponsiveContainer>
                 </div>
              </div>

              {/* Leave Distribution */}
              <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm h-[400px] flex flex-col">
                 <h3 className="text-lg font-black text-gray-900 dark:text-white mb-6">{t('leaveRequestsBreakdown')}</h3>
                 <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                          <Pie data={leaveDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                             {leaveDistribution.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                             ))}
                          </Pie>
                          <RechartsTooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', textAlign: isRTL ? 'right' : 'left'}} />
                       </PieChart>
                    </ResponsiveContainer>
                 </div>
                 <div className="flex justify-center gap-4 flex-wrap">
                    {leaveDistribution.map((entry, index) => (
                       <div key={index} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}></div>
                          <span className="text-[10px] font-bold text-gray-500 uppercase">{entry.name}</span>
                       </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* EMPLOYEES TAB */}
      {activeTab === 'Employees' && (
         <div className="space-y-6 animate-in slide-in-from-right-4">
            <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-[2rem] flex flex-wrap justify-between items-center gap-4 border border-gray-100 dark:border-slate-800 shadow-inner">
               {(canImportCurrent || canExportCurrent) && (
                  <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                     {canImportCurrent && (
                        <button onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2 group">
                           <TableProperties size={14} className="group-hover:rotate-12 transition-transform"/> {t('bulkImport')}
                        </button>
                     )}
                     {canImportCurrent && canExportCurrent && <div className="w-px bg-gray-200 dark:border-slate-700 mx-1"></div>}
                     {canExportCurrent && (
                        <div className="relative">
                           <button onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2">
                              <Download size={14} /> {t('exportLabel')} <ChevronDown size={12} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                           </button>
                           {isExportMenuOpen && (
                              <div className={`absolute top-full ${isRTL ? 'right-0' : 'left-0'} mt-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-20 border border-gray-100 dark:border-slate-700 p-1`}>
                                 <button onClick={handleExportCSV} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-4 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-2`}><FileText size={14}/> {t('exportCsv')}</button>
                                 <button onClick={handleExportPDF} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-4 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-2`}><FileBadge size={14}/> {t('exportPdf')}</button>
                              </div>
                           )}
                        </div>
                     )}
                  </div>
               )}

               <div className="relative flex-1 min-w-[280px] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  {/* Employees Dropdown Selector */}
                  <div className="relative w-full sm:w-72 shrink-0">
                     {(() => {
                        const selectedEmp = instructors.find(i => i.id === selectedEmployeeId);
                        return (
                           <>
                              <button
                                 type="button"
                                 onClick={() => setIsEmployeeDropdownOpen(!isEmployeeDropdownOpen)}
                                 className={`w-full flex items-center justify-between gap-2.5 px-4 py-3 rounded-xl border ${isRTL ? 'text-right' : 'text-left'} transition-all shadow-sm ${
                                    selectedEmployeeId !== 'All'
                                       ? 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200'
                                       : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-200 hover:border-indigo-300'
                                 }`}
                              >
                                 <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    {selectedEmp ? (
                                       <div className="w-6 h-6 rounded-lg overflow-hidden bg-indigo-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                                          {selectedEmp.avatarUrl ? (
                                             <img src={selectedEmp.avatarUrl} alt="" className="w-full h-full object-cover" />
                                          ) : (
                                             <span>{selectedEmp.firstName[0]}</span>
                                          )}
                                       </div>
                                    ) : (
                                       <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                          <Users size={14} />
                                       </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                       <p className="text-xs font-black truncate leading-tight">
                                          {selectedEmp ? getEmployeeDisplayName(selectedEmp) : t('selectEmployeePrompt')}
                                       </p>
                                       <p className="text-[9px] font-bold text-gray-400 truncate">
                                          {selectedEmp ? getLocalizedDepartment(selectedEmp.faculty) : t('allEmployeesCount').replace('{n}', String(instructors.length))}
                                       </p>
                                    </div>
                                 </div>
                                 <div className="flex items-center gap-1.5 shrink-0">
                                    {selectedEmployeeId !== 'All' && (
                                       <span
                                          onClick={(e) => {
                                             e.stopPropagation();
                                             setSelectedEmployeeId('All');
                                          }}
                                          className="p-1 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-md transition-colors cursor-pointer"
                                          title={isRTL ? 'إلغاء التحديد' : 'Deselect employee'}
                                       >
                                          <X size={13} />
                                       </span>
                                    )}
                                    <ChevronDown size={14} className={`text-gray-400 transition-transform ${isEmployeeDropdownOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                                 </div>
                              </button>

                              {/* Dropdown Popover */}
                              {isEmployeeDropdownOpen && (
                                 <>
                                    <div className="fixed inset-0 z-20" onClick={() => setIsEmployeeDropdownOpen(false)}></div>
                                    <div className={`absolute top-full ${isRTL ? 'right-0' : 'left-0'} mt-2 w-full sm:w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-30 border border-gray-100 dark:border-slate-700 p-2 animate-in fade-in zoom-in-95`}>
                                       <div className="p-2 border-b dark:border-slate-700/60 mb-1">
                                          <div className="flex items-center justify-between mb-2">
                                             <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
                                                <Users size={12} className="text-indigo-600" /> {t('registeredEmployees')}
                                             </span>
                                             <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                                                {instructors.length}
                                             </span>
                                          </div>
                                          <div className="relative">
                                             <Search size={13} className={`absolute ${isRTL ? 'right-2.5' : 'left-2.5'} top-1/2 -translate-y-1/2 text-gray-400`} />
                                             <input
                                                type="text"
                                                placeholder={t('searchDropdownPlaceholder')}
                                                value={employeeDropdownSearch}
                                                onChange={(e) => setEmployeeDropdownSearch(e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                                className={`w-full ${isRTL ? 'pr-8 pl-3 text-right' : 'pl-8 pr-3 text-left'} py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500`}
                                             />
                                          </div>
                                       </div>

                                       <div className="max-h-64 overflow-y-auto space-y-1 p-1">
                                          {/* Option: All Employees */}
                                          <button
                                             type="button"
                                             onClick={() => {
                                                setSelectedEmployeeId('All');
                                                setIsEmployeeDropdownOpen(false);
                                             }}
                                             className={`w-full flex items-center justify-between p-2.5 rounded-xl ${isRTL ? 'text-right' : 'text-left'} transition-all ${
                                                selectedEmployeeId === 'All'
                                                   ? 'bg-indigo-600 text-white font-bold'
                                                   : 'hover:bg-gray-50 dark:hover:bg-slate-700/40 text-gray-700 dark:text-gray-200'
                                             }`}
                                          >
                                             <div className="flex items-center gap-2.5 min-w-0">
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-black ${selectedEmployeeId === 'All' ? 'bg-white/20 text-white' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600'}`}>
                                                   <Users size={14} />
                                                </div>
                                                <div>
                                                   <p className="text-xs font-black">{t('allEmployees')}</p>
                                                   <p className={`text-[10px] ${selectedEmployeeId === 'All' ? 'text-indigo-100' : 'text-gray-400'}`}>{t('showAllStaffRecords')}</p>
                                                </div>
                                             </div>
                                             {selectedEmployeeId === 'All' && <CheckCircle2 size={16} className="text-white shrink-0" />}
                                          </button>

                                          {/* List of Registered Employees */}
                                          {instructors
                                             .filter(i => {
                                                const term = employeeDropdownSearch.toLowerCase();
                                                return !term || `${i.firstName} ${i.lastName}`.toLowerCase().includes(term) || (i.faculty || '').toLowerCase().includes(term) || (i.subject || '').toLowerCase().includes(term);
                                             })
                                             .map(emp => {
                                                const isSelected = selectedEmployeeId === emp.id;
                                                return (
                                                   <button
                                                      key={emp.id}
                                                      type="button"
                                                      onClick={() => {
                                                         setSelectedEmployeeId(emp.id);
                                                         setIsEmployeeDropdownOpen(false);
                                                      }}
                                                      className={`w-full flex items-center justify-between p-2.5 rounded-xl ${isRTL ? 'text-right' : 'text-left'} transition-all ${
                                                         isSelected
                                                            ? 'bg-indigo-600 text-white font-bold shadow-sm'
                                                            : 'hover:bg-gray-50 dark:hover:bg-slate-700/40 text-gray-800 dark:text-gray-200'
                                                      }`}
                                                   >
                                                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                         <div className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center text-xs font-black shrink-0 ${isSelected ? 'bg-white/20 text-white' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'}`}>
                                                            {emp.avatarUrl ? (
                                                               <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover" />
                                                            ) : (
                                                               <span>{emp.firstName[0]}</span>
                                                            )}
                                                         </div>
                                                         <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-black truncate leading-tight">
                                                               {getEmployeeDisplayName(emp)}
                                                            </p>
                                                            <p className={`text-[10px] truncate ${isSelected ? 'text-indigo-100' : 'text-gray-400'}`}>
                                                               {emp.subject} • {getLocalizedDepartment(emp.faculty)}
                                                            </p>
                                                         </div>
                                                      </div>
                                                      <div className={`flex items-center gap-1.5 shrink-0 ${isRTL ? 'mr-2' : 'ml-2'}`}>
                                                         <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                                                            isSelected 
                                                               ? 'bg-white/20 text-white' 
                                                               : emp.status === 'Active' 
                                                                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' 
                                                                  : 'bg-rose-50 text-rose-600'
                                                         }`}>
                                                            {getStatusLabel(emp.status)}
                                                         </span>
                                                         {isSelected && <CheckCircle2 size={16} className="text-white shrink-0" />}
                                                      </div>
                                                   </button>
                                                );
                                             })}
                                       </div>
                                    </div>
                                 </>
                              )}
                           </>
                        );
                     })()}
                  </div>

                  {/* Freeform Search Bar */}
                  <div className="relative flex-1">
                     <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400`} size={18} />
                     <input 
                       type="text" 
                       placeholder={t('searchEmployeesPlaceholder')} 
                       className={`w-full ${isRTL ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4 text-left'} py-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20`} 
                       value={searchTerm} 
                       onChange={e => setSearchTerm(e.target.value)} 
                     />
                  </div>
               </div>
               
               <div className="flex gap-2 relative">
                  <button 
                      onClick={() => setIsFilterOpen(!isFilterOpen)} 
                      className={`px-5 py-3 rounded-xl font-black text-[10px] uppercase border shadow-sm flex items-center gap-2 transition-all ${isFilterOpen ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'}`}
                  >
                      <Filter size={14}/> {t('filterBtn')} 
                      {(filterDept !== 'All' || filterStatus !== 'All') && <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>}
                      <ChevronDown size={12} className={`transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <button 
                      onClick={handleOpenAddStaff} 
                      className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-[10px] uppercase tracking-wider shadow-lg shadow-indigo-600/20 flex items-center gap-2 transition-all active:scale-95"
                  >
                      <UserPlus size={16}/> {t('addStaffBtn')}
                  </button>

                  {isFilterOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setIsFilterOpen(false)}></div>
                        <div className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-2 w-72 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-20 border border-gray-100 dark:border-slate-700 p-4 animate-in fade-in zoom-in-95 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <div className="flex justify-between items-center mb-4">
                                <span className="text-xs font-black uppercase text-gray-400 tracking-wider">{t('filterOptions')}</span>
                                <button onClick={() => { setFilterDept('All'); setFilterStatus('All'); }} className="text-[10px] font-bold text-indigo-600 hover:underline">{t('resetFilters')}</button>
                            </div>
                            <div className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-500 uppercase">{t('departmentLabel')}</label>
                                    <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 text-xs font-bold outline-none">
                                        <option value="All">{t('allDepartments')}</option>
                                        {faculties.map(f => <option key={f.id} value={f.name}>{getLocalizedDepartment(f.name)}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-gray-500 uppercase">{t('statusLabel')}</label>
                                    <div className="flex flex-wrap gap-2">
                                        {['All', 'Active', 'On Leave', 'Terminated'].map(s => (
                                            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase border transition-all ${filterStatus === s ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-gray-500 border-gray-200 dark:border-slate-700'}`}>{s === 'All' ? t('filterAll') : getStatusLabel(s)}</button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                      </>
                  )}
               </div>
            </div>

            {/* Selected Employee Focused Banner */}
            {selectedEmployeeId !== 'All' && (() => {
               const selectedEmp = instructors.find(i => i.id === selectedEmployeeId);
               if (!selectedEmp) return null;
               return (
                  <div className="p-4 bg-indigo-50/90 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-4 animate-in fade-in shadow-sm">
                     <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-md shrink-0">
                           {selectedEmp.avatarUrl ? (
                              <img src={selectedEmp.avatarUrl} alt="" className="w-full h-full object-cover" />
                           ) : (
                              <span>{selectedEmp.firstName[0]}</span>
                           )}
                        </div>
                        <div>
                           <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">{t('selectedEmployeeBadge')}</span>
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${selectedEmp.status === 'Active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-rose-100 text-rose-700'}`}>{getStatusLabel(selectedEmp.status)}</span>
                           </div>
                           <h4 className="text-base font-black text-gray-900 dark:text-white">
                              {getEmployeeDisplayName(selectedEmp)} <span className="text-gray-500 dark:text-gray-400 font-normal text-xs">• {getLocalizedDepartment(selectedEmp.faculty)} ({selectedEmp.subject})</span>
                           </h4>
                        </div>
                     </div>
                     <div className="flex items-center gap-2">
                        <button
                           type="button"
                           onClick={() => setViewingStaff(selectedEmp)}
                           className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-sm transition-all"
                        >
                           {t('viewDossier')}
                        </button>
                        <button
                           type="button"
                           onClick={() => setSelectedEmployeeId('All')}
                           className="px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 text-[10px] font-black uppercase tracking-wider rounded-xl border border-gray-200 dark:border-slate-700 transition-all flex items-center gap-1.5"
                        >
                           <X size={13} /> {t('showAllBtn')}
                        </button>
                     </div>
                  </div>
               );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {instructors.filter(i => {
                  const matchesSelected = selectedEmployeeId === 'All' || i.id === selectedEmployeeId;
                  const term = searchTerm.toLowerCase();
                  const matchesSearch = `${i.firstName} ${i.lastName}`.toLowerCase().includes(term) || i.email.toLowerCase().includes(term) || (i.faculty || '').toLowerCase().includes(term);
                  const matchesDept = filterDept === 'All' || i.faculty === filterDept;
                  const matchesStatus = filterStatus === 'All' || i.status === filterStatus;
                  return matchesSelected && matchesSearch && matchesDept && matchesStatus;
               }).map(inst => (
                  <div key={inst.id} className="bg-white dark:bg-slate-800 p-6 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-lg transition-all group relative overflow-hidden flex flex-col justify-between">
                     <div>
                        <div className="flex items-center gap-4 mb-6 relative z-10">
                           <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xl font-black overflow-hidden border-2 border-indigo-100 dark:border-indigo-900/50 shadow-inner shrink-0 group-hover:border-indigo-400 transition-colors">
                              {inst.avatarUrl ? (
                                 <img src={inst.avatarUrl} alt={`${inst.firstName} ${inst.lastName}`} className="w-full h-full object-cover" />
                              ) : (
                                 <span>{inst.firstName[0]}{inst.lastName[0]}</span>
                              )}
                           </div>
                           <div className="min-w-0 flex-1">
                              <h4 className="font-black text-gray-900 dark:text-white text-lg truncate">{getEmployeeDisplayName(inst)}</h4>
                              <p className="text-xs font-bold text-gray-500 truncate">{inst.subject}</p>
                              {inst.avatarUrl && (
                                 <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                                    <CheckCircle2 size={11} /> {t('photoVerifiedBadge')}
                                 </span>
                              )}
                           </div>
                        </div>
                        <div className="space-y-3 relative z-10">
                           <div className="flex justify-between items-center text-xs font-medium text-gray-500">
                              <span>{t('departmentLabel')}</span>
                              <span className={`font-bold text-gray-800 dark:text-gray-200 truncate ${isRTL ? 'mr-2' : 'ml-2'}`}>{getLocalizedDepartment(inst.faculty)}</span>
                           </div>
                           <div className="flex justify-between items-center text-xs font-medium text-gray-500">
                              <span>{t('joinedLabel')}</span>
                              <span className="font-bold text-gray-800 dark:text-gray-200"><span dir="ltr">{inst.joinDate || (isRTL ? 'غير متوفر' : 'N/A')}</span></span>
                           </div>
                           <div className="flex justify-between items-center text-xs font-medium text-gray-500">
                              <span>{t('statusLabel')}</span>
                              <span className={`font-black px-2 py-0.5 rounded ${inst.status === 'Active' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400'}`}>
                                 {getStatusLabel(inst.status)}
                              </span>
                           </div>
                        </div>
                     </div>
                     <div className="mt-6 pt-4 border-t dark:border-slate-700 flex justify-between items-center relative z-10">
                        <button onClick={() => setViewingStaff(inst)} className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline">{t('viewProfileBtn')}</button>
                        <div className="flex gap-1">
                           <button onClick={() => handleOpenEditStaff(inst)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg transition-colors" title={t('editProfileAndPhotoTooltip')}>
                              <Pencil size={16}/>
                           </button>
                        </div>
                     </div>
                     <div className={`absolute -bottom-6 ${isRTL ? '-left-6' : '-right-6'} text-gray-50 dark:text-slate-700/50 opacity-50 rotate-12 group-hover:scale-110 transition-transform pointer-events-none`}><UserCheck size={120} /></div>
                  </div>
               ))}
            </div>
         </div>
      )}

      {/* LEAVE MANAGEMENT TAB */}
      {activeTab === 'Leave Management' && (
         <div className="space-y-6 animate-in slide-in-from-right-4">
            <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-900/50 p-4 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-inner">
               <div className="flex items-center gap-4">
                  <h3 className="text-lg font-black text-gray-900 dark:text-white mx-2">{t('leaveRequestsHeader')}</h3>
                  {(canImportCurrent || canExportCurrent) && (
                     <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                        {canImportCurrent && (
                           <button onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2 group">
                              <TableProperties size={14} className="group-hover:rotate-12 transition-transform"/> {t('bulkImport')}
                           </button>
                        )}
                        {canImportCurrent && canExportCurrent && <div className="w-px bg-gray-200 dark:border-slate-700 mx-1"></div>}
                        {canExportCurrent && (
                           <div className="relative">
                              <button onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2">
                                 <Download size={14} /> {t('exportLabel')} <ChevronDown size={12} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                              </button>
                              {isExportMenuOpen && (
                                 <div className={`absolute top-full ${isRTL ? 'right-0' : 'left-0'} mt-2 w-40 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-20 border border-gray-100 dark:border-slate-700 p-1`}>
                                    <button onClick={handleExportCSV} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg`}>{t('exportCsv')}</button>
                                    <button onClick={handleExportPDF} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg`}>{t('exportPdf')}</button>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}
               </div>
               {canWriteCurrent && (
                  <Button onClick={() => { setEditingLeaveId(null); setLeaveFormData({employeeId: '', type: 'Annual', startDate: '', endDate: '', reason: '', status: 'Pending'}); setIsLeaveModalOpen(true); }} className="rounded-xl h-12 px-6 bg-indigo-600 text-white font-black uppercase text-[10px] tracking-wider shadow-lg shadow-indigo-600/20 flex items-center gap-2"><Plus size={16}/> {t('newRequestBtn')}</Button>
               )}
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
               <div className="overflow-x-auto">
                 <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                    <thead className="bg-gray-50 dark:bg-slate-900/50 border-b dark:border-slate-700">
                       <tr>
                          <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colEmployee')}</th>
                          <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colType')}</th>
                          <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colDuration')}</th>
                          <th className="px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colStatus')}</th>
                          <th className={`px-6 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('colActions')}</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-slate-700">
                       {leaveRequests.map(leave => {
                          const emp = instructors.find(i => i.id === leave.employeeId);
                          return (
                             <tr key={leave.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/20 transition-colors">
                                <td className="px-8 py-4">
                                   <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                                         {emp?.avatarUrl ? (
                                            <img src={emp.avatarUrl} alt="" className="w-full h-full object-cover" />
                                         ) : (
                                            <span>{emp?.firstName[0] || '?'}</span>
                                         )}
                                      </div>
                                      <div>
                                         <p className="text-sm font-bold text-gray-900 dark:text-white">{emp ? `${emp.firstName} ${emp.lastName}` : (isRTL ? 'غير معروف' : 'Unknown')}</p>
                                         <p className="text-[10px] text-gray-400">{t('appliedOnLabel').replace('{date}', leave.appliedOn)}</p>
                                      </div>
                                   </div>
                                </td>
                                <td className="px-6 py-4"><span className="text-xs font-bold text-gray-700 dark:text-gray-300">{getLeaveTypeLabel(leave.type)}</span></td>
                                <td className="px-6 py-4">
                                   <span className="text-xs font-mono font-bold text-gray-500">
                                      <span dir="ltr">{leave.startDate} → {leave.endDate}</span> ({leave.days} {isRTL ? 'أيام' : 'd'})
                                   </span>
                                </td>
                                <td className="px-6 py-4">
                                   <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${leave.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : leave.status === 'Rejected' ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400' : 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'}`}>
                                      {getStatusLabel(leave.status)}
                                   </span>
                                </td>
                                <td className={`px-6 py-4 ${isRTL ? 'text-left' : 'text-right'}`}>
                                   {leave.status === 'Pending' && (
                                      <div className={`flex ${isRTL ? 'justify-start' : 'justify-end'} gap-2`}>
                                         <button onClick={() => updateLeaveRequest({...leave, status: 'Approved'})} className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400" title={getStatusLabel('Approved')}><CheckCircle2 size={16}/></button>
                                         <button onClick={() => updateLeaveRequest({...leave, status: 'Rejected'})} className="p-1.5 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400" title={getStatusLabel('Rejected')}><XCircle size={16}/></button>
                                      </div>
                                   )}
                                   {leave.status !== 'Pending' && <button onClick={() => deleteLeaveRequest(leave.id)} className="text-gray-400 hover:text-rose-600 transition-colors"><Trash2 size={16}/></button>}
                                </td>
                             </tr>
                          );
                       })}
                    </tbody>
                 </table>
               </div>
            </div>
         </div>
      )}

      {/* RECRUITMENT TAB */}
      {activeTab === 'Recruitment' && (
         <div className="space-y-6 animate-in slide-in-from-right-4">
            <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-900/50 p-4 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-inner">
               <div className="flex items-center gap-4">
                  <h3 className="text-xl font-black text-gray-900 dark:text-white mx-2">{t('activeVacanciesHeader')}</h3>
                  {(canImportCurrent || canExportCurrent) && (
                     <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                        {canImportCurrent && (
                           <button onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2 group">
                              <TableProperties size={14} className="group-hover:rotate-12 transition-transform"/> {t('bulkImport')}
                           </button>
                        )}
                        {canImportCurrent && canExportCurrent && <div className="w-px bg-gray-200 dark:border-slate-700 mx-1"></div>}
                        {canExportCurrent && (
                           <div className="relative">
                              <button onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2">
                                 <Download size={14} /> {t('exportLabel')} <ChevronDown size={12} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                              </button>
                              {isExportMenuOpen && (
                                 <div className={`absolute top-full ${isRTL ? 'right-0' : 'left-0'} mt-2 w-40 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-20 border border-gray-100 dark:border-slate-700 p-1`}>
                                    <button onClick={handleExportCSV} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg`}>{t('exportCsv')}</button>
                                    <button onClick={handleExportPDF} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg`}>{t('exportPdf')}</button>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}
               </div>
               {canWriteCurrent && (
                  <Button onClick={() => { setEditingVacancyId(null); setVacancyFormData({title: '', department: faculties[0]?.name || 'Cardiology', type: 'Full-time', location: 'Main Hospital / Tele-Consult', status: 'Open', postedDate: new Date().toISOString().split('T')[0], closingDate: '', description: ''}); setIsVacancyModalOpen(true); }} className="rounded-xl h-12 px-6 bg-indigo-600 text-white font-black uppercase text-[10px] tracking-wider shadow-lg shadow-indigo-600/20 flex items-center gap-2"><Plus size={16}/> {t('postVacancyBtn')}</Button>
               )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {jobVacancies.map(job => (
                  <div key={job.id} className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-lg transition-all relative overflow-hidden group">
                     <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl"><Briefcase size={24}/></div>
                        <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${job.status === 'Open' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-400'}`}>{getStatusLabel(job.status)}</span>
                     </div>
                     <h4 className="text-lg font-black text-gray-900 dark:text-white mb-1">{job.title}</h4>
                     <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-4">{getLocalizedDepartment(job.department)} • {getJobTypeLabel(job.type)}</p>
                     <div className="flex justify-between items-center text-xs text-gray-500 border-t dark:border-slate-700 pt-4">
                        <span className="font-mono">{t('applicantsCountLabel').replace('{n}', '')}<strong className="text-indigo-600 dark:text-indigo-400">{job.applicantsCount}</strong></span>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button onClick={() => { setEditingVacancyId(job.id); setVacancyFormData(job); setIsVacancyModalOpen(true); }} className="p-2 bg-gray-50 dark:bg-slate-700 text-gray-500 dark:text-gray-300 rounded-lg hover:text-indigo-600"><Pencil size={14}/></button>
                           <button onClick={() => deleteJobVacancy(job.id)} className="p-2 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-lg hover:bg-rose-100"><Trash2 size={14}/></button>
                        </div>
                     </div>
                  </div>
               ))}
            </div>
         </div>
      )}

      {/* PAYROLL TAB */}
      {activeTab === 'Payroll' && (
         <div className="space-y-8 animate-in slide-in-from-right-4">
            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-10 rounded-[3rem] text-white shadow-xl relative overflow-hidden">
               <div className="relative z-10">
                  <h3 className="text-3xl font-black mb-2">{t('payrollCenterHeader')}</h3>
                  <p className="opacity-90 mb-8">{t('payrollReadyNotice').replace('{n}', String(activeEmployees.length))}</p>
                  <div className="flex items-center gap-8">
                     <div>
                        <p className="text-xs font-bold uppercase opacity-70 mb-1">{t('totalPayout')}</p>
                        <p className="text-4xl font-black"><span dir="ltr">${stats.totalSalary.toLocaleString()}</span></p>
                     </div>
                     <div>
                        <p className="text-xs font-bold uppercase opacity-70 mb-1">{t('nextPayDate')}</p>
                        <p className="text-4xl font-black">{isRTL ? '28 من الشهر' : '28th'}</p>
                     </div>
                  </div>
                  {canWriteCurrent && (
                     <Button onClick={() => setIsPayrollModalOpen(true)} className="mt-8 bg-white text-indigo-600 h-14 px-10 rounded-2xl font-black uppercase text-xs tracking-wider hover:bg-gray-50 shadow-lg border-none">
                        {t('initiatePayrollRun')}
                     </Button>
                  )}
               </div>
               <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-10 pointer-events-none`}><Wallet size={300} /></div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm p-8">
               <div className="flex justify-between items-center border-b dark:border-slate-700 pb-4 mb-6">
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('payrollHistoryHeader')}</h4>
                  <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                     <button onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2 group">
                        <TableProperties size={14} className="group-hover:rotate-12 transition-transform"/> {t('bulkImport')}
                     </button>
                     <div className="w-px bg-gray-200 dark:border-slate-700 mx-1"></div>
                     <div className="relative">
                        <button onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} className="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2">
                           <Download size={14} /> {t('exportLabel')} <ChevronDown size={12} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isExportMenuOpen && (
                           <div className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-2 w-40 bg-white dark:bg-slate-800 rounded-xl shadow-xl z-20 border border-gray-100 dark:border-slate-700 p-1`}>
                              <button onClick={handleExportCSV} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg`}>{t('exportCsv')}</button>
                              <button onClick={handleExportPDF} className={`w-full ${isRTL ? 'text-right' : 'text-left'} px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg`}>{t('exportPdf')}</button>
                           </div>
                        )}
                     </div>
                  </div>
               </div>
               
               {payrollHistory.length > 0 ? (
                  <div className="overflow-x-auto">
                     <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                        <thead className="bg-gray-50 dark:bg-slate-900/50 border-b dark:border-slate-700">
                           <tr>
                              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colDate')}</th>
                              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colBeneficiary')}</th>
                              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('colDescription')}</th>
                              <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('colAmount')}</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-slate-700">
                           {payrollHistory.map(p => (
                              <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/20">
                                 <td className="px-6 py-4 text-xs font-mono text-gray-500"><span dir="ltr">{p.date}</span></td>
                                 <td className="px-6 py-4 text-sm font-bold text-gray-900 dark:text-white">{p.relatedName}</td>
                                 <td className="px-6 py-4 text-xs text-gray-500">{p.description}</td>
                                 <td className={`px-6 py-4 ${isRTL ? 'text-left' : 'text-right'} font-black text-emerald-600 dark:text-emerald-400`}><span dir="ltr">${p.amount.toLocaleString()}</span></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               ) : (
                  <div className="text-center py-10 opacity-40">
                     <FileText size={48} className="mx-auto mb-3 text-gray-300"/>
                     <p className="text-sm font-bold text-gray-500">{t('noPayrollRecordsFound')}</p>
                  </div>
               )}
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

      {/* Add / Edit Staff Modal */}
      <Modal isOpen={isStaffModalOpen} onClose={() => { setIsStaffModalOpen(false); setEditingStaffId(null); }} title={editingStaffId ? t('updateEmployeeProfileTitle') : t('registerNewStaffTitle')}>
         <form onSubmit={handleAddStaffSubmit} dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-6 p-2 ${isRTL ? 'text-right' : 'text-left'}`}>
            {/* Profile Picture Upload Section */}
            <div className="flex flex-col sm:flex-row items-center gap-5 p-5 bg-slate-50 dark:bg-slate-900/60 rounded-3xl border border-dashed border-indigo-200 dark:border-slate-700">
               <div className="relative group shrink-0">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border-2 border-indigo-100 dark:border-slate-700 shadow-md flex items-center justify-center text-2xl font-black text-indigo-600">
                     {staffFormData.avatarUrl ? (
                        <img src={staffFormData.avatarUrl} alt="Employee Preview" className="w-full h-full object-cover" />
                     ) : (
                        <div className="flex flex-col items-center justify-center text-gray-400">
                           <Camera size={28} className="text-indigo-400 mb-1" />
                           <span className="text-[9px] font-black uppercase tracking-wider">{t('noPhotoBadge')}</span>
                        </div>
                     )}
                  </div>
                  <label className="absolute inset-0 flex flex-col items-center justify-center bg-indigo-600/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all cursor-pointer rounded-2xl text-white">
                     <Camera size={22} className="mb-0.5" />
                     <span className="text-[9px] font-black uppercase tracking-wider">{t('choosePhotoBtn')}</span>
                     <input type="file" className="hidden" accept="image/*" onChange={handleStaffAvatarUpload} />
                  </label>
               </div>
               <div className={`flex-1 text-center ${isRTL ? 'sm:text-right' : 'sm:text-left'} space-y-1.5`}>
                  <div className={`flex items-center justify-center ${isRTL ? 'sm:justify-start' : 'sm:justify-start'} gap-2`}>
                     <Camera size={14} className="text-indigo-600 dark:text-indigo-400" />
                     <span className="text-xs font-black uppercase text-gray-900 dark:text-white tracking-wider">{t('staffAvatarLabel')}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                     {t('staffAvatarDesc')}
                  </p>
                  <div className={`flex flex-wrap items-center justify-center ${isRTL ? 'sm:justify-start' : 'sm:justify-start'} gap-2 pt-1`}>
                     <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm active:scale-95">
                        <Upload size={12} />
                        <span>{t('choosePhotoBtn')}</span>
                        <input type="file" className="hidden" accept="image/*" onChange={handleStaffAvatarUpload} />
                     </label>
                     {staffFormData.avatarUrl && (
                        <button 
                           type="button" 
                           onClick={() => setStaffFormData(prev => ({ ...prev, avatarUrl: '' }))}
                           className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all"
                        >
                           {t('deletePhotoBtn')}
                        </button>
                     )}
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <Input label={t('firstNameLabel')} required value={staffFormData.firstName} onChange={e => setStaffFormData({...staffFormData, firstName: e.target.value})} />
                <Input label={t('lastNameLabel')} required value={staffFormData.lastName} onChange={e => setStaffFormData({...staffFormData, lastName: e.target.value})} />
            </div>
            <Input label={t('institutionalEmailLabel')} type="email" required value={staffFormData.email} onChange={e => setStaffFormData({...staffFormData, email: e.target.value})} />
            <div className="grid grid-cols-2 gap-4">
                <Select label={t('departmentLabel')} required value={staffFormData.faculty} onChange={e => setStaffFormData({...staffFormData, faculty: e.target.value, program: ''})} options={[{ value: '', label: t('selectEmployeePrompt') }, ...faculties.map(f => ({ value: f.name, label: getLocalizedDepartment(f.name) }))]} />
                <Input label={t('rolePositionLabel')} required value={staffFormData.subject} onChange={e => setStaffFormData({...staffFormData, subject: e.target.value})} placeholder={isRTL ? "مثال: طبيب استشاري / مترجم طبي" : "e.g. Senior Specialist / Medical Interpreter"} />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <Input label={t('monthlySalaryLabel')} type="number" required value={staffFormData.salary} onChange={e => setStaffFormData({...staffFormData, salary: parseFloat(e.target.value) || 0})} />
                <Select label={t('statusLabel')} value={staffFormData.status} onChange={e => setStaffFormData({...staffFormData, status: e.target.value as any})} options={[{value: 'Active', label: getStatusLabel('Active')}, {value: 'On Leave', label: getStatusLabel('On Leave')}]} />
            </div>
            <Input label={t('contactPhoneLabel')} value={staffFormData.phone || ''} onChange={e => setStaffFormData({...staffFormData, phone: e.target.value})} placeholder={isRTL ? "مثال: +252 61 2345678" : "e.g. +252 61 2345678"} />
            <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-700">
               <Button type="button" variant="ghost" onClick={() => { setIsStaffModalOpen(false); setEditingStaffId(null); }} className="rounded-xl px-8 h-12 text-[10px] font-black uppercase text-gray-400">{t('cancelBtn')}</Button>
               <Button type="submit" className="h-12 px-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/20 active:scale-95 transition-all">
                  {editingStaffId ? (isRTL ? 'تحديث الموظف' : 'Update Employee') : (isRTL ? 'تسجيل الموظف' : 'Register Employee')}
               </Button>
            </div>
         </form>
      </Modal>

      {/* Employee Profile Dossier Modal */}
      <Modal isOpen={!!viewingStaff} onClose={() => setViewingStaff(null)} title={t('employeeProfileDossierTitle')}>
         {viewingStaff && (
            <div dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-6 p-2 ${isRTL ? 'text-right' : 'text-left'}`}>
               <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 p-6 rounded-3xl text-white flex flex-col sm:flex-row items-center gap-6 shadow-xl relative overflow-hidden">
                  <div className="w-24 h-24 rounded-2xl border-4 border-white/20 bg-white/10 flex items-center justify-center text-3xl font-black shadow-inner overflow-hidden shrink-0">
                     {viewingStaff.avatarUrl ? (
                        <img src={viewingStaff.avatarUrl} alt="" className="w-full h-full object-cover" />
                     ) : (
                        <span>{viewingStaff.firstName[0]}{viewingStaff.lastName[0]}</span>
                     )}
                  </div>
                  <div className={`text-center ${isRTL ? 'sm:text-right' : 'sm:text-left'} flex-1`}>
                     <div className={`flex items-center justify-center ${isRTL ? 'sm:justify-start' : 'sm:justify-start'} gap-2 mb-2`}>
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/20 ${viewingStaff.status === 'Active' ? 'bg-emerald-500/80' : 'bg-rose-500/80'}`}>
                           {getStatusLabel(viewingStaff.status)}
                        </span>
                        {viewingStaff.avatarUrl && (
                           <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-white/20 border border-white/20 flex items-center gap-1">
                              <CheckCircle2 size={10} /> {t('photoVerifiedBadge')}
                           </span>
                        )}
                     </div>
                     <h3 className="text-2xl font-black">{viewingStaff.firstName} {viewingStaff.lastName}</h3>
                     <p className="text-indigo-200 text-sm font-bold">{viewingStaff.subject}</p>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                     <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-1">{t('departmentLabel')}</span>
                     <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{getLocalizedDepartment(viewingStaff.faculty)}</span>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                     <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-1">{t('monthlySalaryLabel')}</span>
                     <span className="text-sm font-black text-indigo-600 dark:text-indigo-400"><span dir="ltr">${(viewingStaff.salary || 0).toLocaleString()}</span></span>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                     <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-1">{t('emailAddressLabel')}</span>
                     <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate block">{viewingStaff.email}</span>
                  </div>
                  <div className="bg-gray-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                     <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-1">{t('phoneLabel')}</span>
                     <span className="text-xs font-bold text-gray-800 dark:text-gray-200"><span dir="ltr">{viewingStaff.phone || (isRTL ? 'غير متوفر' : 'N/A')}</span></span>
                  </div>
               </div>

               <div className="flex justify-between items-center pt-4 border-t dark:border-slate-700">
                  <Button variant="ghost" onClick={() => setViewingStaff(null)} className="rounded-xl px-6">{t('closeBtn')}</Button>
                  <Button onClick={() => { const s = viewingStaff; setViewingStaff(null); handleOpenEditStaff(s); }} className="rounded-xl px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-wider shadow-lg flex items-center gap-2">
                     <Pencil size={14} /> {t('editProfilePhotoBtn')}
                  </Button>
               </div>
            </div>
         )}
      </Modal>

      {/* Leave Request Modal */}
      <Modal isOpen={isLeaveModalOpen} onClose={() => setIsLeaveModalOpen(false)} title={editingLeaveId ? t('updateLeaveRequestTitle') : t('newLeaveRequestTitle')}>
         <form onSubmit={handleLeaveSubmit} dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-4 p-2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <Select label={t('colEmployee')} required value={leaveFormData.employeeId} onChange={e => setLeaveFormData({...leaveFormData, employeeId: e.target.value})} options={[{value:'', label: t('selectEmployeePrompt')}, ...instructors.map(i => ({value: i.id, label: `${i.firstName} ${i.lastName}`}))]} />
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
               <Select label={t('departmentLabel')} required value={vacancyFormData.department} onChange={e => setVacancyFormData({...vacancyFormData, department: e.target.value})} options={faculties.map(f => ({ value: f.name, label: getLocalizedDepartment(f.name) }))} />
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

    </div>
  );
};
