import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '../services/dataService';
import { HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { HeaderTabBar } from '../components/HeaderTabBar';
import { Transaction, Student, Instructor, SystemUser, AccountingPeriod, PaymentIntegration, IncomeCategoryConfig } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { DeletionAuditModal, DeletionAuditTarget } from '../components/DeletionAuditModal';
import { 
  Plus, Search, Download, Trash2, Landmark, 
  ArrowUpRight, ArrowDownRight, Scale, Loader2, 
  History as HistoryIcon, UserCircle, Truck, 
  Users, AlertCircle, FileSearch, CheckCircle2,
  TrendingUp, Wallet, Receipt, Calculator,
  Lock, CalendarCheck, BarChart3, ChevronRight, User,
  Info, Sparkles, CreditCard, Banknote,
  Calendar, Filter, FileBadge, FileText, Printer,
  ChevronDown, PieChart as PieChartIcon, FileArchive, 
  ArrowRight, Landmark as SchoolIcon, ShieldCheck,
  ShieldAlert, X, Copy,
  FileDown, BookOpen, PackageOpen, FolderLock,
  LayoutDashboard, ListOrdered, GraduationCap,
  DollarSign,
  CalendarDays,
  ArrowRightCircle,
  Eye,
  FilePieChart,
  ClipboardList,
  ArrowUp,
  ArrowDown,
  Settings,
  Save,
  Building,
  Smartphone,
  Key,
  Database,
  Code,
  Upload,
  Check,
  UserSearch,
  Briefcase,
  BarChart4,
  LineChart,
  Target,
  Clock,
  Activity,
  Layers,
  Mail,
  Phone,
  Percent,
  RotateCcw,
  Tag
} from 'lucide-react';
import { 
  AreaChart, Area, CartesianGrid as RechartsGrid, XAxis as RechartsXAxis, YAxis as RechartsYAxis,
  ResponsiveContainer, Tooltip as RechartsTooltip, PieChart, Pie, Cell, Legend as RechartsLegend,
  BarChart, Bar
} from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

type FinanceTab = 'Overview' | 'Payment List' | 'Search by Person' | 'Download Reports' | 'Finish Month' | 'Settings';
type ReportType = 'Full' | 'Income' | 'Expense' | 'Payroll';
type AccountingClassification = 'Income - Accounts Receivable' | 'Expense - Accounts Payable' | 'Payroll - Payroll Payable' | '';

const CATEGORY_MAP = {
  Income: [
    { value: 'Consultation & Referral', label: 'Specialist Consultation & Intake Fee' },
    { value: 'Diagnostic & Lab', label: 'Diagnostic Lab & Radiology Panel' },
    { value: 'International Referral', label: 'International Medical Evacuation & Dossier' },
    { value: 'Medical Translation', label: 'Certified Medical Translation Fee' },
    { value: 'Tuition', label: 'Patient Care Package' },
    { value: 'Services', label: 'Clinical Outpatient Services' },
    { value: 'Other', label: 'Other Medical Income' }
  ],
  Expense: [
    { value: 'Equipment', label: 'Medical & Lab Equipment' },
    { value: 'Supplies', label: 'Pharmaceuticals & Lab Reagents' },
    { value: 'Maintenance', label: 'Facility & Biomedical Maintenance' },
    { value: 'Utilities', label: 'Hospital Utilities (Power, Oxygen, Net)' },
    { value: 'Other', label: 'Other Clinical Expense' }
  ],
  Payroll: [
    { value: 'Salary', label: 'Specialist Doctor Retainer / Salary' },
    { value: 'Stipend', label: 'Medical Interpreter Payout (Per Case/Word)' },
    { value: 'Bonus', label: 'On-Call Emergency Allowance' },
    { value: 'Benefits', label: 'Medical Board Benefits' }
  ]
};

const PIE_COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const Finance = () => {
  const { 
    transactions, patients, doctors, translators, students, instructors, systemUsers, accountingPeriods,
    addTransaction, deletionRequests, 
    closeAccountingPeriod, canAccessTab, currentUser, financeSettings, updateFinanceSettings,
    logAction,
    theme, t
  } = useData();

  const isRTL = theme?.language === 'ar';
  const lang = theme?.language || 'en';
  const tr = (en: string, so: string, ar: string, am: string) => {
    if (lang === 'so') return so;
    if (lang === 'ar') return ar;
    if (lang === 'am') return am;
    return en;
  };

  // Navigation Logic
  const financeTabs: FinanceTab[] = ['Overview', 'Payment List', 'Search by Person', 'Download Reports', 'Finish Month', 'Settings'];
  const allowedTabs = financeTabs.filter(tab => {
    const permMap: Record<string, string> = {
      'Overview': 'Money Summary',
      'Payment List': 'Current Payments',
      'Search by Person': 'Find Trans History',
      'Download Reports': 'Money Summary',
      'Finish Month': 'Closing the Month',
      'Settings': 'Settings'
    };
    return canAccessTab('finance', permMap[tab]);
  });
  
  // State Logic for switching views
  const [activeView, setActiveView] = useState<FinanceTab>(allowedTabs[0] || 'Overview');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);
  const [txFormError, setTxFormError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'All' | string>('All');
  const [draftId, setDraftId] = useState('');
  
  // Search by Person States
  const [personSearchQuery, setPersonSearchQuery] = useState('');
  const [personRoleFilter, setPersonRoleFilter] = useState<'All' | 'Patient' | 'Doctor' | 'Interpreter' | 'Staff'>('All');
  const [personLedgerTypeFilter, setPersonLedgerTypeFilter] = useState<'All' | 'Income' | 'Payroll' | 'Expense'>('All');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  // Reporting Center States
  const [reportTimeframe, setReportTimeframe] = useState<string>('Monthly');
  const [reportType, setReportType] = useState<ReportType>('Full');
  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date(); d.setDate(1); return d.toISOString().split('T')[0];
  });
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);

  // Closing Period States
  const [closingStartDate, setClosingStartDate] = useState(() => {
    const d = new Date(); d.setDate(1); return d.toISOString().split('T')[0];
  });
  const [closingEndDate, setClosingEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [closingName, setClosingName] = useState(() => `Monthly Totals - ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`);
  const [isClosingModalOpen, setIsClosingModalOpen] = useState(false);

  // Settings State
  const [localSettings, setLocalSettings] = useState(financeSettings);
  const [settingsSavedToast, setSettingsSavedToast] = useState(false);
  const [customGatewayName, setCustomGatewayName] = useState('');
  const [newIncomeCatName, setNewIncomeCatName] = useState('');
  const [newIncomeCatAmount, setNewIncomeCatAmount] = useState('');
  const [incomeCatError, setIncomeCatError] = useState<string | null>(null);
  const [deleteAuditTarget, setDeleteAuditTarget] = useState<DeletionAuditTarget | null>(null);

  const pendingFinanceDeleteIds = useMemo(() => {
    const ids = new Set<string>();
    (deletionRequests || []).forEach(req => {
      if (req.status === 'Pending' && req.entityType === 'Finance') {
        ids.add(req.entityId);
      }
    });
    return ids;
  }, [deletionRequests]);

  const openFinanceDeletionAudit = (txItem: Transaction) => {
    setDeleteAuditTarget({
      entityType: 'Finance',
      entityId: txItem.id,
      entityName: `${txItem.relatedName || txItem.description || txItem.id.slice(0, 8)} (${formatCurrency(txItem.amount)})`,
      subtitle: `${txItem.date} · ${getTypeLabel(txItem.type)} · ${getCategoryLabel(txItem.category)} · #${txItem.id.slice(0, 8)}`
    });
  };

  useEffect(() => {
    setLocalSettings(financeSettings);
  }, [financeSettings]);

  const activePaymentGateways = useMemo(() => {
    const integrations = financeSettings.paymentIntegrations || [];
    const active = integrations.filter(p => p.status === 'Active');
    return active.length > 0
      ? active
      : [{ id: 'gw-cash', providerName: 'Cash', type: 'Other' as const, accountName: 'Main Treasury', accountNumber: 'CASH-DESK', status: 'Active' as const }];
  }, [financeSettings.paymentIntegrations]);

  const configuredIncomeCategories = useMemo<IncomeCategoryConfig[]>(() => {
    return Array.isArray(financeSettings.incomeCategories) ? financeSettings.incomeCategories : [];
  }, [financeSettings.incomeCategories]);

  const activeIncomeCategories = useMemo<IncomeCategoryConfig[]>(() => {
    return configuredIncomeCategories.filter(c => c.isActive !== false && c.name.trim().length > 0);
  }, [configuredIncomeCategories]);

  const CURRENCY_PRESETS = [
    { code: 'USD', symbol: '$', label: 'US Dollar' },
    { code: 'EUR', symbol: '€', label: 'Euro' },
    { code: 'GBP', symbol: '£', label: 'British Pound' },
    { code: 'SOS', symbol: 'Sh', label: 'Somali Shilling' },
    { code: 'KES', symbol: 'KSh', label: 'Kenyan Shilling' },
    { code: 'TRY', symbol: '₺', label: 'Turkish Lira' },
    { code: 'SAR', symbol: '﷼', label: 'Saudi Riyal' },
    { code: 'ETB', symbol: 'Br', label: 'Ethiopian Birr' }
  ];

  const initialFormData: Partial<Transaction> = {
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: 0,
    subtotalAmount: 0,
    taxAmount: 0,
    totalAmount: 0,
    balance: 0,
    type: 'Income',
    category: 'Consultation & Referral',
    relatedName: '',
    personId: '',
    paymentMethod: (activePaymentGateways[0]?.providerName as Transaction['paymentMethod']) || 'Cash',
    reference: '',
    status: 'Settled',
    agencyIntakeFee: 0,
    doctorReviewFee: 0,
    translationFee: 0,
    adminOverheadFee: 0
  };

  const [formData, setFormData] = useState<Partial<Transaction>>(initialFormData);

  const closePaymentModal = () => {
    setIsCategoryDropdownOpen(false);
    setIsModalOpen(false);
    setTxFormError(null);
  };

  useEffect(() => {
    if (!isCategoryDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCategoryDropdownOpen]);

  useEffect(() => {
    if (!isModalOpen && !viewingTransaction && !isClosingModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCategoryDropdownOpen) {
          setIsCategoryDropdownOpen(false);
        } else if (viewingTransaction) {
          setViewingTransaction(null);
        } else if (isModalOpen) {
          closePaymentModal();
        } else if (isClosingModalOpen) {
          setIsClosingModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, isCategoryDropdownOpen, viewingTransaction, isClosingModalOpen]);

  // Auto-Update Category when Type changes (only if current category doesn't belong to the new type)
  useEffect(() => {
    const defaultIncomeCat = activeIncomeCategories[0]?.name || 'Consultation & Referral';
    const defaults: Record<string, string> = {
      Income: defaultIncomeCat,
      Expense: 'Equipment',
      Payroll: 'Salary'
    };
    if (formData.type && defaults[formData.type]) {
      const validCats = formData.type === 'Income'
        ? activeIncomeCategories.map(c => c.name)
        : (CATEGORY_MAP[formData.type as keyof typeof CATEGORY_MAP]?.map(c => c.value) || []);
      setFormData(prev => (
        prev.category && validCats.includes(prev.category)
          ? prev
          : { ...prev, category: defaults[prev.type as string] }
      ));
    }
  }, [formData.type, activeIncomeCategories]);

  // Handle Report Timeframe Changes
  useEffect(() => {
    if (reportTimeframe === 'Custom') return;
    const now = new Date();
    const start = new Date();
    if (reportTimeframe === 'Weekly') {
      start.setDate(now.getDate() - now.getDay());
    } else if (reportTimeframe === 'Monthly') {
      start.setDate(1);
    } else if (reportTimeframe === 'Quarterly') {
      start.setMonth(now.getMonth() - 3);
    } else if (reportTimeframe === 'Annual') {
      start.setMonth(0); start.setDate(1);
    }
    setReportStartDate(start.toISOString().split('T')[0]);
    setReportEndDate(now.toISOString().split('T')[0]);
  }, [reportTimeframe]);

  // Localized helper functions
  const getTabLabel = (tab: FinanceTab) => {
    switch (tab) {
      case 'Overview': return t('tabOverview');
      case 'Payment List': return t('tabPaymentList');
      case 'Search by Person': return t('tabSearchPerson');
      case 'Download Reports': return t('tabDownloadReports');
      case 'Finish Month': return t('tabFinishMonth');
      case 'Settings': return t('tabSettings');
      default: return tab;
    }
  };

  const getTypeLabel = (type: string) => {
    if (type === 'Income') return t('filterIncome');
    if (type === 'Expense') return t('filterExpense');
    if (type === 'Payroll') return t('filterPayroll');
    return type;
  };

  const getCategoryLabel = (category: string) => {
    const arMap: Record<string, string> = {
      'Consultation & Referral': 'رسوم الاستشارة الطبية والملف',
      'Diagnostic & Lab': 'رسوم المختبر والأشعة التشخيصية',
      'International Referral': 'رسوم الإحالة الطبية الدولية',
      'Medical Translation': 'رسوم الترجمة الطبية المعتمدة',
      'Patient Care Package': 'باقة الرعاية الطبية للمريض',
      Tuition: 'باقة الرعاية الطبية للمريض',
      Grants: 'المنح والتمويل الطبي',
      Donation: 'التبرعات والهبات',
      Services: 'الخدمات الطبية للعيادات الخارجية',
      Maintenance: 'صيانة الأجهزة والمرافق الطبية',
      Supplies: 'الأدوية ومستلزمات المختبر',
      Utilities: 'مرافق المركز الطبي (كهرباء، أكسجين، شبكة)',
      Equipment: 'شراء الأجهزة والمعدات الطبية',
      Events: 'المؤتمرات والحملات الطبية',
      Marketing: 'التسويق والتوعية الصحية',
      Salary: 'مخصصات ورواتب الأطباء المختصين',
      Bonus: 'بدل المناوبة والطوارئ الطبية',
      Stipend: 'مستحقات المترجمين الطبيين',
      Benefits: 'التأمينات ومزايا الكادر الطبي',
      Other: 'أخرى'
    };
    const soMap: Record<string, string> = {
      'Consultation & Referral': 'Khidmadda La-talinta Dhakhtarka & Diiwaanka',
      'Diagnostic & Lab': 'Khidmadda Baadhitaanka Shaybaarka & Raajada',
      'International Referral': 'Khidmadda Gudbinta Caafimaadka Dibadda',
      'Medical Translation': 'Khidmadda Turjumaadda Warbixinta Caafimaadka',
      'Patient Care Package': 'Xirmada Daryeelka Bukaanka',
      Tuition: 'Xirmada Daryeelka Bukaanka',
      Grants: 'Deeqaha & Maalgelinta Caafimaadka',
      Donation: 'Tabarucaadka Caafimaadka',
      Services: 'Adeegyada Bukaan-socodka',
      Maintenance: 'Dayactirka Qalabka Caafimaadka',
      Supplies: 'Daawooyinka & Agabka Shaybaarka',
      Utilities: 'Adeegyada Guud ee Isbitaalka',
      Equipment: 'Qalabka Caafimaadka & Shaybaarka',
      Events: 'Ololayaasha Caafimaadka',
      Marketing: 'Wacyigelinta Caafimaadka',
      Salary: 'Mushaharka Dhakhaatiirta & Shaqaalaha',
      Bonus: 'Gunada Heeganka Degdegga ah',
      Stipend: 'Khidmadda Turjubaannada Caafimaadka',
      Benefits: 'Gunnooyinka Guddiga Caafimaadka',
      Other: 'Kale'
    };
    const amMap: Record<string, string> = {
      'Consultation & Referral': 'የስፔሻሊስት ምክክር እና ሪፈራል ክፍያ',
      'Diagnostic & Lab': 'የላብራቶሪ እና ራዲዮሎጂ ምርመራ ክፍያ',
      'International Referral': 'ዓለም አቀፍ የህክምና ሪፈራል ክፍያ',
      'Medical Translation': 'የህክምና ሰነድ ትርጉም ክፍያ',
      'Patient Care Package': 'የታካሚ ህክምና ጥቅል ክፍያ',
      Tuition: 'የታካሚ ህክምና ጥቅል ክፍያ',
      Grants: 'የህክምና ዕርዳታ እና ድጋፍ',
      Donation: 'ስጦታዎች',
      Services: 'የተመላላሽ ህክምና አገልግሎቶች',
      Maintenance: 'የህክምና መሳሪያዎች ጥገና',
      Supplies: 'መድኃኒቶች እና የላብራቶሪ ግብዓቶች',
      Utilities: 'መሰረታዊ የሆስፒታል አገልግሎቶች',
      Equipment: 'የህክምና መሳሪያዎች ግዢ',
      Events: 'የጤና ዝግጅቶች',
      Marketing: 'የጤና ግንዛቤ ማስታወቂያ',
      Salary: 'የሐኪሞች እና ባለሙያዎች ደመወዝ',
      Bonus: 'የድንገተኛ ጊዜ አበል',
      Stipend: 'የህክምና ተርጓሚዎች ክፍያ',
      Benefits: 'የህክምና ቦርድ ጥቅማጥቅሞች',
      Other: 'ሌላ'
    };
    if (isRTL && arMap[category]) return arMap[category];
    if (theme?.language === 'so' && soMap[category]) return soMap[category];
    if (theme?.language === 'am' && amMap[category]) return amMap[category];
    return category;
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'Cash': return t('methodCash');
      case 'Bank Transfer': return t('methodBankTransfer');
      case 'Mobile Money': return t('methodMobileMoney');
      case 'Zaad': return 'Zaad Mobile Money';
      case 'e-Dahab': return 'e-Dahab Mobile Money';
      case 'M-Pesa': return 'M-Pesa Mobile Money';
      case 'Credit Card': return tr('Card / Visa / MasterCard', 'Kaarka Bangiga (Card)', 'بطاقة ائتمان', 'ክሬዲት ካርድ');
      case 'Check':
      case 'Cheque': return t('methodCheque');
      default: return method;
    }
  };

  const formatCurrency = (amount: number, prefix: '+' | '-' | '' = '') => {
    const symbol = financeSettings.currencySymbol || '$';
    const num = Math.abs(amount).toLocaleString();
    if (isRTL) {
      return (
        <span dir="ltr" className="inline-flex items-center gap-1 font-mono font-black tabular-nums">
          {prefix && <span>{prefix}</span>}
          <span>{num}</span>
          <span className="text-[0.85em] font-sans opacity-90">{symbol}</span>
        </span>
      );
    }
    return (
      <span dir="ltr" className="inline-flex items-center gap-0.5 font-mono font-black tabular-nums">
        {prefix && <span>{prefix}</span>}
        <span className="text-[0.85em] font-sans opacity-90">{symbol}</span>
        <span>{num}</span>
      </span>
    );
  };

  const timeframeOptions = [
    { label: t('timeframeWeekly'), value: 'Weekly' },
    { label: t('timeframeMonthly'), value: 'Monthly' },
    { label: t('timeframeQuarterly'), value: 'Quarterly' },
    { label: t('timeframeAnnual'), value: 'Annual' },
    { label: t('timeframeCustom'), value: 'Custom' },
  ];

  const reportSectorOptions = [
    { value: 'Full', label: t('sectorFull') },
    { value: 'Income', label: t('sectorIncome') },
    { value: 'Expense', label: t('sectorExpense') },
    { value: 'Payroll', label: t('sectorPayroll') },
  ];

  // Global Stats & Executive Overview Telemetry
  const activeTransactions = useMemo(() => transactions.filter(t => !t.isArchived), [transactions]);
  const globalStats = useMemo(() => {
    const income = activeTransactions.filter(t => t.type === 'Income').reduce((sum, t) => sum + t.amount, 0);
    const expense = activeTransactions.filter(t => t.type !== 'Income').reduce((sum, t) => sum + t.amount, 0);
    return { income, expense, net: income - expense };
  }, [activeTransactions]);

  const overviewTelemetry = useMemo(() => {
    let operatingExpense = 0;
    let payrollExpense = 0;
    let incomeTxCount = 0;
    let outflowTxCount = 0;
    let pendingReceivables = 0;
    let pendingCount = 0;
    let settledCount = 0;
    const gatewayTotals: Record<string, { amount: number; count: number }> = {};

    activeTransactions.forEach(t => {
      const amt = Number(t.amount) || 0;
      if (t.type === 'Income') {
        incomeTxCount += 1;
      } else {
        outflowTxCount += 1;
        if (t.type === 'Payroll') payrollExpense += amt;
        else operatingExpense += amt;
      }

      const bal = Number(t.balance) || 0;
      if (bal > 0) pendingReceivables += bal;
      if (t.status === 'Pending' || bal > 0) pendingCount += 1;
      if (t.status === 'Settled' || (!t.status && bal <= 0)) settledCount += 1;

      const method = t.paymentMethod || 'Cash';
      if (!gatewayTotals[method]) gatewayTotals[method] = { amount: 0, count: 0 };
      gatewayTotals[method].amount += amt;
      gatewayTotals[method].count += 1;
    });

    const totalVolume = Object.values(gatewayTotals).reduce((s, g) => s + g.amount, 0) || 1;
    const gatewayBreakdown = Object.entries(gatewayTotals)
      .map(([method, info]) => ({
        method,
        amount: info.amount,
        count: info.count,
        sharePct: Math.round((info.amount / totalVolume) * 1000) / 10
      }))
      .sort((a, b) => b.amount - a.amount);

    const marginPct = globalStats.income > 0
      ? Math.round(((globalStats.income - globalStats.expense) / globalStats.income) * 1000) / 10
      : 0;
    const expenseRatioPct = globalStats.income > 0
      ? Math.min(100, Math.round((globalStats.expense / globalStats.income) * 1000) / 10)
      : 0;

    const recentTransactions = [...activeTransactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);

    return {
      operatingExpense,
      payrollExpense,
      incomeTxCount,
      outflowTxCount,
      pendingReceivables,
      pendingCount,
      settledCount,
      totalCount: activeTransactions.length,
      marginPct,
      expenseRatioPct,
      gatewayBreakdown,
      recentTransactions
    };
  }, [activeTransactions, globalStats]);

  // Unified Person Search Data (Patients, Specialist Doctors, Medical Interpreters, Agency Staff)
  const allPeople = useMemo(() => {
    const ptList = patients.map(p => ({
      id: p.id,
      code: p.patientCode || p.id,
      name: p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Patient',
      type: 'Student' as const,
      roleCategory: 'Patient' as const,
      subtext: `${p.patientCode || p.id} • ${p.requiredSpecialty || p.specialtyRequired || p.primaryCondition || 'General Consultation'}`,
      specialtyOrInfo: p.requiredSpecialty || p.specialtyRequired || p.primaryCondition || 'General Care',
      contact: p.phone || p.email || '',
      status: p.caseStatus || 'Active',
      avatarUrl: p.avatarUrl,
      raw: p
    }));
    const docList = doctors.map(d => ({
      id: d.id,
      code: d.doctorCode || d.id,
      name: d.fullName || `${d.title ? `${d.title} ` : 'Dr. '}${d.firstName || ''} ${d.lastName || ''}`.trim(),
      type: 'Staff' as const,
      roleCategory: 'Doctor' as const,
      subtext: `${d.doctorCode || d.id} • ${d.specialty}`,
      specialtyOrInfo: d.specialty || 'Specialist Physician',
      contact: d.phone || d.email || '',
      status: d.status || 'Active',
      avatarUrl: d.avatarUrl,
      raw: d
    }));
    const trList = translators.map(trItem => ({
      id: trItem.id,
      code: trItem.translatorCode || trItem.id,
      name: trItem.fullName || `${trItem.firstName || ''} ${trItem.lastName || ''}`.trim() || 'Interpreter',
      type: 'Staff' as const,
      roleCategory: 'Interpreter' as const,
      subtext: `${trItem.translatorCode || trItem.id} • ${(trItem.languagePairs || []).join(', ') || 'Medical Interpreting'}`,
      specialtyOrInfo: (trItem.languagePairs || []).join(', ') || 'Medical Interpreter',
      contact: trItem.phone || trItem.email || '',
      status: trItem.status || 'Available',
      avatarUrl: trItem.avatarUrl,
      raw: trItem
    }));
    const existingNames = new Set([...ptList, ...docList, ...trList].map(p => p.name.toLowerCase()));
    const staffList = systemUsers
      .filter(u => !existingNames.has((u.fullName || '').toLowerCase()))
      .map(u => ({
        id: u.id,
        code: u.username || u.id,
        name: u.fullName || u.username,
        type: 'Staff' as const,
        roleCategory: 'Staff' as const,
        subtext: `${u.username || u.id} • ${u.role}`,
        specialtyOrInfo: u.role || 'Agency Staff',
        contact: u.email || '',
        status: u.status || 'Active',
        avatarUrl: u.avatarUrl,
        raw: u
      }));
    return [...ptList, ...docList, ...trList, ...staffList];
  }, [patients, doctors, translators, systemUsers]);

  const selectedPerson = useMemo(
    () => allPeople.find(p => p.id === selectedPersonId) || null,
    [allPeople, selectedPersonId]
  );

  // Per-person financial summary cache for scannable directory cards
  const personSummaryMap = useMemo(() => {
    const map: Record<string, { count: number; totalBilled: number; totalPaid: number; balance: number; lastDate: string }> = {};
    const byName = new Map<string, typeof allPeople[number]>();
    allPeople.forEach(p => {
      map[p.id] = { count: 0, totalBilled: 0, totalPaid: 0, balance: 0, lastDate: '' };
      byName.set(p.name.toLowerCase(), p);
    });

    activeTransactions.forEach(tItem => {
      const target =
        (tItem.personId && map[tItem.personId] ? allPeople.find(p => p.id === tItem.personId) : undefined) ||
        (tItem.relatedName ? byName.get(tItem.relatedName.toLowerCase()) : undefined);
      if (!target) return;
      const entry = map[target.id];
      entry.count += 1;
      if (!entry.lastDate || tItem.date > entry.lastDate) entry.lastDate = tItem.date;
      if (target.roleCategory === 'Patient' && tItem.type === 'Income') {
        entry.totalBilled += Number(tItem.totalAmount) || Number(tItem.amount) || 0;
        entry.totalPaid += Number(tItem.amount) || 0;
        entry.balance += Number(tItem.balance) || 0;
      } else if (target.roleCategory !== 'Patient' && tItem.type === 'Payroll') {
        entry.totalPaid += Number(tItem.amount) || 0;
      } else {
        entry.totalPaid += Number(tItem.amount) || 0;
      }
    });
    return map;
  }, [allPeople, activeTransactions]);

  const filteredPeople = useMemo(() => {
    const term = personSearchQuery.trim().toLowerCase();
    return allPeople.filter(p => {
      if (personRoleFilter !== 'All' && p.roleCategory !== personRoleFilter) return false;
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        p.subtext.toLowerCase().includes(term) ||
        p.contact.toLowerCase().includes(term)
      );
    });
  }, [allPeople, personSearchQuery, personRoleFilter]);

  const personFinancials = useMemo(() => {
    if (!selectedPerson) return null;
    const personTrx = activeTransactions
      .filter(t => t.personId === selectedPerson.id || t.relatedName?.toLowerCase() === selectedPerson.name.toLowerCase())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let totalBilled = 0;
    let totalPaid = 0;
    let balance = 0;
    let pendingAmount = 0;
    personTrx.forEach(t => {
      if (selectedPerson.roleCategory === 'Patient' && t.type === 'Income') {
        totalBilled += Number(t.totalAmount) || Number(t.amount) || 0;
        totalPaid += Number(t.amount) || 0;
        balance += Number(t.balance) || 0;
      } else {
        totalPaid += Number(t.amount) || 0;
        if (t.status === 'Pending') pendingAmount += Number(t.amount) || 0;
      }
    });
    const avgAmount = personTrx.length > 0 ? Math.round(totalPaid / personTrx.length) : 0;
    const lastDate = personTrx[0]?.date || '—';
    const filteredHistory = personLedgerTypeFilter === 'All'
      ? personTrx
      : personTrx.filter(t => t.type === personLedgerTypeFilter);

    return {
      history: personTrx,
      filteredHistory,
      totalBilled,
      totalPaid,
      balance,
      pendingAmount,
      avgAmount,
      lastDate
    };
  }, [selectedPerson, activeTransactions, personLedgerTypeFilter]);

  // Payment List Filter
  const filteredLedger = useMemo(() => {
    return activeTransactions.filter(t => {
      const matchesSearch = !searchTerm || 
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
        t.relatedName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.reference?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = activeCategoryFilter === 'All' || t.type === activeCategoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [activeTransactions, searchTerm, activeCategoryFilter]);

  // Dynamic calculations for Report Preview
  const reportData = useMemo(() => {
    const start = new Date(reportStartDate);
    const end = new Date(reportEndDate);
    
    let items = transactions.filter(t => {
      const d = new Date(t.date);
      return d >= start && d <= end;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (reportType === 'Income') items = items.filter(t => t.type === 'Income');
    else if (reportType === 'Expense') items = items.filter(t => t.type === 'Expense');
    else if (reportType === 'Payroll') items = items.filter(t => t.type === 'Payroll');

    const totalMoneyIn = items.filter(t => t.type === 'Income').reduce((s, t) => s + t.amount, 0);
    const totalMoneyOut = items.filter(t => t.type !== 'Income').reduce((s, t) => s + t.amount, 0);
    
    const dailyMap: Record<string, {name: string, income: number, expense: number}> = {};
    items.forEach(t => {
      const d = t.date;
      if (!dailyMap[d]) dailyMap[d] = { name: d.slice(5), income: 0, expense: 0 };
      if (t.type === 'Income') dailyMap[d].income += t.amount;
      else dailyMap[d].expense += t.amount;
    });
    const chartData = Object.values(dailyMap).sort((a, b) => a.name.localeCompare(b.name)).slice(-14);

    return { items, totalMoneyIn, totalMoneyOut, net: totalMoneyIn - totalMoneyOut, chartData };
  }, [transactions, reportStartDate, reportEndDate, reportType]);

  // Dynamic Stats for Finish Month
  const closingStats = useMemo(() => {
    const start = new Date(closingStartDate);
    const end = new Date(closingEndDate);
    const rangeItems = activeTransactions.filter(t => {
      const d = new Date(t.date);
      return d >= start && d <= end;
    });
    const income = rangeItems.filter(t => t.type === 'Income').reduce((s, t) => s + t.amount, 0);
    const expense = rangeItems.filter(t => t.type !== 'Income').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense, count: rangeItems.length, items: rangeItems };
  }, [activeTransactions, closingStartDate, closingEndDate]);

  // Area Chart Data (Global Overview)
  const chartData = useMemo(() => {
    const last6Months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(); d.setMonth(d.getMonth() - (5 - i)); return d.toLocaleString('default', { month: 'short' });
    });
    const monthlyMap = last6Months.reduce((acc, month) => {
      acc[month] = { name: month, income: 0, expense: 0, net: 0 }; return acc;
    }, {} as Record<string, any>);
    activeTransactions.forEach(t => {
      const m = new Date(t.date).toLocaleString('default', { month: 'short' });
      if (monthlyMap[m]) {
        if (t.type === 'Income') monthlyMap[m].income += t.amount;
        else monthlyMap[m].expense += t.amount;
        monthlyMap[m].net = monthlyMap[m].income - monthlyMap[m].expense;
      }
    });
    return Object.values(monthlyMap);
  }, [activeTransactions]);

  // Pie Chart Data
  const incomeCategoryData = useMemo(() => {
    const totals: Record<string, number> = {};
    let grandTotal = 0;
    activeTransactions.filter(t => t.type === 'Income').forEach(t => { 
      totals[t.category] = (totals[t.category] || 0) + t.amount;
      grandTotal += t.amount;
    });
    return Object.entries(totals)
      .map(([rawKey, value]) => ({ 
        rawKey,
        name: getCategoryLabel(rawKey), 
        value,
        sharePct: grandTotal > 0 ? Math.round((value / grandTotal) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.value - a.value);
  }, [activeTransactions, isRTL, theme?.language]);

  const modalEntityOptions = useMemo(() => {
    if (formData.type === 'Income') {
      return patients.map(p => ({
        value: p.id,
        label: `${p.fullName || `${p.firstName} ${p.lastName}`} (${p.patientCode || p.id})`,
        amount: Number(p.totalBilled) || 0
      }));
    }
    if (formData.type === 'Payroll') {
      const docOptions = doctors.map(d => ({
        value: d.id,
        label: `${d.fullName} (${d.specialty})`,
        amount: (d.consultationFee || 180) * 10
      }));
      const translatorOptions = translators.map(tr => ({
        value: tr.id,
        label: `${tr.fullName} (Medical Interpreter)`,
        amount: 650
      }));
      const staff = systemUsers.map(u => ({ value: u.id, label: `${u.fullName} (${u.role})`, amount: 1800 }));
      return [...docOptions, ...translatorOptions, ...staff];
    }
    return [];
  }, [formData.type, patients, doctors, translators, systemUsers]);

  const computeTaxFields = (subtotal: number, txType: string) => {
    const rate = txType === 'Income' ? Math.max(0, Number(financeSettings.taxRate) || 0) : 0;
    const taxAmt = rate > 0 ? Math.round(subtotal * (rate / 100) * 100) / 100 : 0;
    const totalWithTax = Math.round((subtotal + taxAmt) * 100) / 100;
    return {
      subtotalAmount: subtotal,
      taxAmount: taxAmt,
      taxRateApplied: rate,
      taxNameApplied: financeSettings.taxName || 'VAT',
      totalAmount: totalWithTax
    };
  };

  const handleModalEntityChange = (id: string) => {
    const selected = modalEntityOptions.find(o => o.value === id);
    if (selected) {
      const cleanName = selected.label.split(' (')[0];
      const selectedCatCfg = activeIncomeCategories.find(c => c.name === formData.category) || configuredIncomeCategories.find(c => c.name === formData.category);
      const categoryDefaultAmt = selectedCatCfg ? Math.max(0, Number(selectedCatCfg.defaultAmount) || 0) : 0;
      const resolvedBaseAmt =
        formData.type === 'Income'
          ? (categoryDefaultAmt > 0 ? categoryDefaultAmt : (selected.amount > 0 ? selected.amount : (Number(formData.subtotalAmount) || 0)))
          : selected.amount;
      const taxCalc = computeTaxFields(resolvedBaseAmt, formData.type || 'Income');
      setFormData(prev => ({
        ...prev,
        personId: id,
        relatedName: cleanName,
        ...taxCalc,
        amount: taxCalc.totalAmount,
        balance: 0,
        description: `${getCategoryLabel(prev.category || '')} - ${cleanName}`
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        personId: '',
        relatedName: '',
        subtotalAmount: 0,
        taxAmount: 0,
        totalAmount: 0,
        amount: 0,
        balance: 0
      }));
    }
  };

  const handleGrossAmountChange = (val: number) => {
    const cleanVal = Math.max(0, val);
    setFormData(prev => {
      const txType = prev.type || 'Income';
      const taxCalc = computeTaxFields(cleanVal, txType);
      const wasFullyPaid =
        (Number(prev.amount) || 0) === (Number(prev.totalAmount) || 0) && (Number(prev.totalAmount) || 0) > 0;
      const nextPaid = wasFullyPaid ? taxCalc.totalAmount : (Number(prev.amount) || 0);
      return {
        ...prev,
        ...taxCalc,
        amount: nextPaid,
        balance: Math.max(0, Math.round((taxCalc.totalAmount - nextPaid) * 100) / 100)
      };
    });
  };

  const handlePaidAmountChange = (val: number) => {
    const cleanVal = Math.max(0, val);
    setFormData(prev => ({
      ...prev,
      amount: cleanVal,
      balance: Math.max(0, Math.round(((prev.totalAmount || 0) - cleanVal) * 100) / 100)
    }));
  };

  const handleItemizedFeeChange = (
    field: 'agencyIntakeFee' | 'doctorReviewFee' | 'translationFee' | 'adminOverheadFee',
    val: number
  ) => {
    setFormData(prev => {
      const next = { ...prev, [field]: Math.max(0, val) };
      const sum =
        (Number(next.agencyIntakeFee) || 0) +
        (Number(next.doctorReviewFee) || 0) +
        (Number(next.translationFee) || 0) +
        (Number(next.adminOverheadFee) || 0);
      const baseSubtotal = sum > 0 ? sum : (Number(prev.subtotalAmount) || Number(prev.totalAmount) || 0);
      const taxCalc = computeTaxFields(baseSubtotal, prev.type || 'Income');
      const wasFullyPaid =
        prev.amount && prev.amount > 0 && Math.abs((Number(prev.amount) || 0) - (Number(prev.totalAmount) || 0)) < 0.01;
      const nextPaid = wasFullyPaid ? taxCalc.totalAmount : (Number(prev.amount) || 0);
      return {
        ...next,
        ...taxCalc,
        amount: nextPaid,
        balance: Math.max(0, Math.round((taxCalc.totalAmount - nextPaid) * 100) / 100)
      };
    });
  };

  const generateProfessionalReceipt = (t: Partial<Transaction>, receiptId: string) => {
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a5' });
    const primaryColor: [number, number, number] = [63, 81, 181];
    const secondaryColor: [number, number, number] = [100, 116, 139];
    const sym = financeSettings.currencySymbol || '$';
    const currCode = financeSettings.currencyCode || 'USD';
    const orgName = (financeSettings.schoolName || 'Medi-Bridge Enterprise').toUpperCase();
    const orgContacts = [financeSettings.contactPhone, financeSettings.contactEmail].filter(Boolean).join(' · ');

    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]); doc.rect(0, 0, 148, 34, 'F');
    doc.setTextColor(255, 255, 255); doc.setFontSize(15); doc.setFont("helvetica", "bold"); doc.text("OFFICIAL RECEIPT", 74, 11, { align: "center" });
    doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.text(orgName, 74, 17, { align: "center" });
    doc.setFontSize(7.5); doc.setFont("helvetica", "normal");
    if (orgContacts) {
      doc.text(orgContacts, 74, 23, { align: "center" });
    }
    doc.text(`RECEIPT #: ${receiptId?.substring(0, 14).toUpperCase()} · ${currCode}`, 74, 29, { align: "center" });

    const startY = 42;
    doc.setTextColor(0, 0, 0); doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.text("DATE:", 95, startY); doc.setFont("helvetica", "normal"); doc.text(t.date || new Date().toISOString().split('T')[0], 110, startY);

    doc.setDrawColor(200, 200, 200); doc.setFillColor(250, 250, 250); doc.roundedRect(10, startY + 5, 128, 25, 2, 2, 'FD');
    doc.setFontSize(8); doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]); doc.text("RECEIVED FROM / ENTITY", 15, startY + 10);
    doc.setFontSize(11); doc.setTextColor(0, 0, 0); doc.setFont("helvetica", "bold"); doc.text(t.relatedName || 'Unknown Payer', 15, startY + 18);
    doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.text(`Payment Gateway: ${t.paymentMethod || 'Cash'}`, 15, startY + 24);

    autoTable(doc, {
      startY: startY + 35, head: [['Description', 'Category', `Amount (${currCode})`]],
      body: [[t.description || 'Payment', t.category || 'General', `${sym}${(t.amount || 0).toLocaleString()}`]],
      theme: 'grid', headStyles: { fillColor: primaryColor, textColor: 255, fontStyle: 'bold', halign: 'center' },
      bodyStyles: { textColor: 0, halign: 'center', cellPadding: 3 },
      columnStyles: { 0: { halign: 'left', cellWidth: 'auto' }, 2: { halign: 'right', fontStyle: 'bold' } }, styles: { fontSize: 9 }
    });

    let finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]); doc.setLineWidth(0.5); doc.line(10, finalY, 138, finalY); finalY += 8;
    const rightColX = 86; const valueColX = 138;

    const totalBill = Number(t.totalAmount) || 0;
    const hasSavedTax = typeof t.taxAmount === 'number' && t.taxAmount > 0;
    const subtotalVal = typeof t.subtotalAmount === 'number' && t.subtotalAmount > 0
      ? t.subtotalAmount
      : (hasSavedTax ? Math.max(0, totalBill - (t.taxAmount || 0)) : totalBill);
    const appliedTaxVal = hasSavedTax
      ? (t.taxAmount || 0)
      : (t.type === 'Income' && financeSettings.taxRate > 0 ? Math.round(subtotalVal * (financeSettings.taxRate / 100) * 100) / 100 : 0);
    const appliedTaxName = t.taxNameApplied || financeSettings.taxName || 'VAT';
    const appliedTaxRate = t.taxRateApplied ?? financeSettings.taxRate;

    doc.setFontSize(9); doc.setFont("helvetica", "normal");
    if (appliedTaxVal > 0) {
      doc.text("Subtotal:", rightColX, finalY); doc.text(`${sym}${subtotalVal.toLocaleString()}`, valueColX, finalY, { align: "right" });
      finalY += 6;
      doc.text(`${appliedTaxName} (${appliedTaxRate}%):`, rightColX, finalY); doc.text(`${sym}${appliedTaxVal.toLocaleString()}`, valueColX, finalY, { align: "right" });
      finalY += 6;
    }
    doc.text("Total Bill:", rightColX, finalY); doc.text(`${sym}${totalBill.toLocaleString()}`, valueColX, finalY, { align: "right" });
    finalY += 6; doc.text("Amount Paid:", rightColX, finalY); doc.setFont("helvetica", "bold"); doc.text(`${sym}${(t.amount || 0).toLocaleString()}`, valueColX, finalY, { align: "right" });
    finalY += 6; doc.setFont("helvetica", "normal"); doc.text("Balance Due:", rightColX, finalY); doc.setTextColor(220, 38, 38); doc.text(`${sym}${(t.balance || 0).toLocaleString()}`, valueColX, finalY, { align: "right" });

    const footerY = 180;
    doc.setTextColor(0, 0, 0); doc.setLineWidth(0.3); doc.setDrawColor(100, 100, 100); doc.line(15, footerY, 65, footerY); doc.setFontSize(7); doc.text("Authorized Signature", 40, footerY + 4, { align: "center" });
    doc.setFontSize(8); doc.setFont("helvetica", "italic"); doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]); doc.text(financeSettings.receiptFooter || 'Thank you for your payment', 74, 198, { align: "center" }); doc.text(`This receipt is system generated (${currCode}).`, 74, 203, { align: "center" });
    doc.save(`Receipt_${receiptId}.pdf`);
  };

  const handleSaveTransaction = (printReceipt: boolean = false) => {
    setTxFormError(null);
    if (!formData.description || !formData.description.trim()) {
      setTxFormError(
        tr(
          'Please enter a transaction description or select a client/staff member.',
          'Fadlan geli faahfaahinta lacag-bixinta ama dooro qofka ay khusayso.',
          'يرجى إدخال وصف المعاملة أو اختيار العميل/الموظف.',
          'እባክዎ የግብይት መግለጫ ያስገቡ ወይም ሰው ይምረጡ።'
        )
      );
      return;
    }

    const txType = (formData.type as 'Income' | 'Expense' | 'Payroll') || 'Income';
    const finalAmount = Number(formData.amount) || 0;
    const rawSubtotal = Number(formData.subtotalAmount) || Number(formData.totalAmount) || finalAmount;
    const taxCalc = computeTaxFields(rawSubtotal, txType);
    const finalTotal = Number(formData.totalAmount) || taxCalc.totalAmount || finalAmount;
    const finalBalance = Math.max(0, Math.round((finalTotal - finalAmount) * 100) / 100);
    const hasItemizedFees =
      txType === 'Income' &&
      ((Number(formData.agencyIntakeFee) || 0) > 0 ||
        (Number(formData.doctorReviewFee) || 0) > 0 ||
        (Number(formData.translationFee) || 0) > 0 ||
        (Number(formData.adminOverheadFee) || 0) > 0);

    const newTx: Transaction = {
      id: draftId || ('REC-' + Math.random().toString(36).substr(2, 6).toUpperCase()),
      date: formData.date || new Date().toISOString().split('T')[0],
      description: formData.description.trim(),
      amount: finalAmount,
      totalAmount: finalTotal,
      balance: finalBalance,
      type: txType,
      category: formData.category || (txType === 'Income' ? 'Consultation & Referral' : txType === 'Expense' ? 'Maintenance' : 'Salary'),
      relatedName: (formData.relatedName || '').trim() || tr('General Entity', 'Hay\'ad Guud', 'جهة عامة', 'አጠቃላይ አካል'),
      personId: formData.personId || '',
      accountingClassification:
        txType === 'Income' ? 'Accounts Receivable' : txType === 'Payroll' ? 'Payroll Payable' : 'Accounts Payable',
      paymentMethod: (formData.paymentMethod as Transaction['paymentMethod']) || (activePaymentGateways[0]?.providerName as Transaction['paymentMethod']) || 'Cash',
      reference: (formData.reference || '').trim() || draftId,
      status: formData.status || (finalBalance <= 0 ? 'Settled' : 'Pending'),
      isArchived: false,
      ...(txType === 'Income' && taxCalc.taxRateApplied > 0
        ? {
            subtotalAmount: taxCalc.subtotalAmount,
            taxAmount: taxCalc.taxAmount,
            taxRateApplied: taxCalc.taxRateApplied,
            taxNameApplied: taxCalc.taxNameApplied
          }
        : {}),
      ...(hasItemizedFees
        ? {
            agencyIntakeFee: Number(formData.agencyIntakeFee) || 0,
            doctorReviewFee: Number(formData.doctorReviewFee) || 0,
            translationFee: Number(formData.translationFee) || 0,
            adminOverheadFee: Number(formData.adminOverheadFee) || 0
          }
        : {})
    };

    addTransaction(newTx);
    if (logAction) {
      logAction('CREATE', 'Financial Record', `Created ${newTx.type} record ${newTx.id} of ${financeSettings.currencySymbol}${newTx.amount} (${financeSettings.currencyCode || 'USD'})`);
    }
    if (printReceipt) {
      generateProfessionalReceipt(newTx, newTx.id);
    }
    closePaymentModal();
    setViewingTransaction(newTx);
  };

  const generateTransactionReceipt = (t: Transaction) => generateProfessionalReceipt(t, t.id);

  const generatePersonStatement = () => {
    if (!selectedPerson || !personFinancials) return;
    const doc = new jsPDF(); const primary = [30, 64, 175] as [number, number, number];
    doc.setFillColor(primary[0], primary[1], primary[2]); doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255); doc.setFontSize(22); doc.text("STATEMENT OF ACCOUNT", 14, 20); doc.setFontSize(10); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30); doc.text(financeSettings.schoolName.toUpperCase(), 140, 20, { align: 'right' });
    doc.setTextColor(0, 0, 0); doc.setFontSize(14); doc.setFont('helvetica', 'bold'); doc.text(selectedPerson.name, 14, 55); doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.text(`${selectedPerson.roleCategory} • ${selectedPerson.subtext}`, 14, 62);
    doc.setDrawColor(200);
    doc.setFillColor(245, 245, 245);
    doc.rect(130, 50, 65, 25, 'FD');
    doc.setFontSize(9);
    doc.text(selectedPerson.roleCategory === 'Patient' ? "Total Paid:" : "Total Disbursed:", 135, 58);
    doc.text(`${financeSettings.currencySymbol}${personFinancials.totalPaid.toLocaleString()}`, 190, 58, { align: 'right' });
    if (selectedPerson.roleCategory === 'Patient') {
      doc.text("Outstanding Balance:", 135, 68);
      doc.setTextColor(220, 0, 0);
      doc.text(`${financeSettings.currencySymbol}${personFinancials.balance.toLocaleString()}`, 190, 68, { align: 'right' });
    }
    doc.setTextColor(0);
    autoTable(doc, {
      startY: 85,
      head: [['Date', 'Description', 'Category', 'Amount', 'Status']],
      body: personFinancials.history.map(t => [t.date, t.description, t.category, `${financeSettings.currencySymbol}${t.amount.toLocaleString()}`, t.status || '-']),
      theme: 'grid',
      headStyles: { fillColor: primary }
    });
    doc.save(`Statement_${selectedPerson.name.replace(/\s+/g, '_')}.pdf`);
  };

  const exportPersonCSV = () => {
    if (!selectedPerson || !personFinancials) return;
    const headers = ['Date', 'Reference', 'Type', 'Category', 'Description', 'Method', 'Status', 'Amount'];
    const rows = personFinancials.history.map(tItem => [
      tItem.date,
      tItem.reference || tItem.id,
      tItem.type,
      tItem.category,
      `"${(tItem.description || '').replace(/"/g, '""')}"`,
      tItem.paymentMethod || 'Cash',
      tItem.status || 'Settled',
      tItem.amount
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Account_Ledger_${selectedPerson.name.replace(/\s+/g, '_')}.csv`;
    link.click();
  };

  const openTransactionModalForPerson = (person: typeof allPeople[number]) => {
    const txType: Transaction['type'] = person.roleCategory === 'Patient' ? 'Income' : 'Payroll';
    const firstIncomeCat = activeIncomeCategories[0];
    const defaultCategory = person.roleCategory === 'Patient'
      ? (firstIncomeCat?.name || 'Consultation & Referral')
      : person.roleCategory === 'Interpreter'
        ? 'Stipend'
        : 'Salary';
    const catDefaultAmount = firstIncomeCat ? Math.max(0, Number(firstIncomeCat.defaultAmount) || 0) : 0;
    const suggestedAmount = person.roleCategory === 'Patient'
      ? (catDefaultAmount > 0 ? catDefaultAmount : (person.raw?.totalBilled || 450))
      : person.roleCategory === 'Doctor'
        ? ((person.raw?.consultationFee || 180) * 10)
        : person.roleCategory === 'Interpreter'
          ? 650
          : 1800;
    const taxCalc = computeTaxFields(suggestedAmount, txType);

    setDraftId('REC-' + Math.random().toString(36).substr(2, 6).toUpperCase());
    setFormData({
      ...initialFormData,
      type: txType,
      category: defaultCategory,
      personId: person.id,
      relatedName: person.name,
      ...taxCalc,
      amount: taxCalc.totalAmount,
      balance: 0,
      description: `${getCategoryLabel(defaultCategory)} - ${person.name}`
    });
    setIsModalOpen(true);
  };

  const exportReportCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Who', 'Description', 'Amount', 'Status'];
    const rows = reportData.items.map(t => [t.date, t.type, t.category, t.relatedName || 'External', `"${t.description}"`, t.amount, t.status || 'Settled']);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `Institutional_${reportType}_Report_${reportTimeframe}.csv`; link.click();
  };

  const exportReportPDF = () => {
    const doc = new jsPDF('landscape');
    const primary = [30, 64, 175] as [number, number, number];
    doc.setFillColor(primary[0], primary[1], primary[2]); doc.rect(0, 0, 297, 45, 'F');
    doc.setTextColor(255, 255, 255); doc.setFontSize(22); doc.text(`FINANCIAL INTELLIGENCE REPORT: ${reportType.toUpperCase()}`, 14, 22);
    doc.setFontSize(10); doc.text(`Range: ${reportStartDate} to ${reportEndDate} | Generated: ${new Date().toLocaleString()}`, 14, 32);
    doc.text(`${financeSettings.schoolName.toUpperCase()} - OFFICIAL AUDIT`, 14, 38);
    
    doc.setFontSize(11); doc.setFont("helvetica", "bold");
    doc.text(`Total Income: ${financeSettings.currencySymbol}${reportData.totalMoneyIn.toLocaleString()}`, 200, 22);
    doc.text(`Total Expense: ${financeSettings.currencySymbol}${reportData.totalMoneyOut.toLocaleString()}`, 200, 28);
    doc.text(`Net Position: ${financeSettings.currencySymbol}${reportData.net.toLocaleString()}`, 200, 34);

    autoTable(doc, {
      startY: 55, head: [['Date', 'Type', 'Category', 'Entity', 'Description', 'Amount']],
      body: reportData.items.map(t => [t.date, t.type, t.category, t.relatedName || 'External', t.description, `${financeSettings.currencySymbol}${t.amount.toLocaleString()}`]),
      theme: 'grid', headStyles: { fillColor: primary }
    });
    doc.save(`Institutional_${reportType}_Report.pdf`);
  };

  const exportClosingReportPDF = (periodData?: AccountingPeriod) => {
    const doc = new jsPDF();
    const primary: [number, number, number] = [79, 70, 229];
    const isHistorical = !!periodData;
    const income = isHistorical ? periodData.totalIncome : closingStats.income;
    const expense = isHistorical ? periodData.totalExpense : closingStats.expense;
    const name = isHistorical ? periodData.name : closingName;
    const start = isHistorical ? periodData.startDate : closingStartDate;
    const end = isHistorical ? periodData.endDate : closingEndDate;
    doc.setFillColor(primary[0], primary[1], primary[2]); doc.rect(0, 0, 210, 50, 'F');
    doc.setTextColor(255, 255, 255); doc.setFontSize(22); doc.text("PERIOD SUMMARY REPORT", 15, 25);
    doc.setFontSize(10); doc.text(`Dates: ${start} to ${end}`, 15, 35);
    doc.text(`Institutional Archive: ${name}`, 15, 41);
    autoTable(doc, {
      startY: 60,
      head: [['Metric', 'Value']],
      body: [['Total Money Received', `${financeSettings.currencySymbol}${income.toLocaleString()}`], ['Total Money Spent', `${financeSettings.currencySymbol}${expense.toLocaleString()}`], ['Net Position (Balance)', `${financeSettings.currencySymbol}${(income - expense).toLocaleString()}`], ['Authorization Signature', isHistorical ? periodData.closedBy : 'System Operator']],
      theme: 'grid', headStyles: { fillColor: primary }
    });
    doc.save(`Report_${name.replace(/\s/g, '_')}.pdf`);
  };

  const handleConfirmClose = () => {
    closeAccountingPeriod({
      name: closingName,
      startDate: closingStartDate,
      endDate: closingEndDate,
      archive: true, 
      link: true
    });
    setIsClosingModalOpen(false);
    const nextStart = new Date(closingEndDate);
    nextStart.setDate(nextStart.getDate() + 1);
    const nextEnd = new Date(nextStart);
    nextEnd.setMonth(nextEnd.getMonth() + 1);
    nextEnd.setDate(0);
    
    setClosingStartDate(nextStart.toISOString().split('T')[0]);
    setClosingEndDate(nextEnd.toISOString().split('T')[0]);
    setClosingName(`Monthly Totals - ${nextStart.toLocaleString('default', { month: 'long', year: 'numeric' })}`);
  };

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-500" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header Container */}
      <div className="bg-white dark:bg-slate-800 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm relative overflow-hidden flex flex-col gap-3.5 sm:gap-6">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 shrink-0 ring-2 sm:ring-4 ring-indigo-500/10 mt-0.5 sm:mt-0">
              <Wallet size={22} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{theme?.language === 'so' ? 'Qaybta Maaliyadda' : 'Financial Ledger & Invoicing'}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/60 border border-slate-200/60 dark:border-slate-600/60">
                  <ShieldCheck size={11} className="text-emerald-500" />
                  <span>Audit Certified</span>
                </span>
              </div>
              <h2 className="text-base sm:text-2xl lg:text-3xl font-black text-gray-900 dark:text-white tracking-tight leading-snug sm:leading-tight">{t('financeManagement')}</h2>
              <p className="text-[11px] sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-0.5 max-w-3xl line-clamp-2 sm:line-clamp-none">{t('financeSubtitle')}</p>
            </div>
          </div>
          
          <div className="shrink-0 self-start sm:self-center">
            <Button 
              onClick={() => { 
                const firstIncCat = activeIncomeCategories[0];
                const defaultAmt = firstIncCat ? Math.max(0, Number(firstIncCat.defaultAmount) || 0) : 0;
                const taxCalc = computeTaxFields(defaultAmt, 'Income');
                setFormData({
                  ...initialFormData,
                  category: firstIncCat?.name || 'Consultation & Referral',
                  ...(defaultAmt > 0 ? {
                    ...taxCalc,
                    amount: taxCalc.totalAmount,
                    balance: 0
                  } : {}),
                  paymentMethod: (activePaymentGateways[0]?.providerName as Transaction['paymentMethod']) || 'Cash'
                }); 
                setDraftId('REC-' + Math.random().toString(36).substr(2, 6).toUpperCase()); 
                setIsModalOpen(true); 
              }} 
              style={{ width: '300px' }}
              className="h-10 sm:h-12 px-4 sm:px-6 rounded-xl sm:rounded-2xl shadow-md sm:shadow-lg shadow-indigo-500/20 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-wider transition-all active:scale-95 group shrink-0 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus size={18} className="group-hover:rotate-90 transition-transform" />
              <span>{t('addNewRecord')}</span>
            </Button>
          </div>
        </div>

        {/* Navigation Bar */}
        <HeaderTabBar
          tabs={[
            { id: 'Overview' as FinanceTab, icon: LayoutDashboard, label: getTabLabel('Overview') },
            { id: 'Payment List' as FinanceTab, icon: ListOrdered, label: getTabLabel('Payment List') },
            { id: 'Search by Person' as FinanceTab, icon: User, label: getTabLabel('Search by Person') },
            { id: 'Download Reports' as FinanceTab, icon: PieChartIcon, label: getTabLabel('Download Reports') },
            { id: 'Finish Month' as FinanceTab, icon: CalendarCheck, label: getTabLabel('Finish Month') },
            { id: 'Settings' as FinanceTab, icon: Settings, label: getTabLabel('Settings') },
          ].filter(tab => allowedTabs.includes(tab.id))}
          activeTab={activeView}
          onChange={setActiveView}
          primaryColor={theme?.primaryColor}
        />
        <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-[0.03] pointer-events-none transition-transform`}>
          <Wallet size={400} />
        </div>
      </div>

      {/* Overview Tab */}
      {activeView === 'Overview' && (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500">
          {/* Executive Financial KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            {/* Gross Inflow */}
            <div className="bg-white dark:bg-slate-800/95 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 group relative overflow-hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5 truncate">
                    {t('moneyIn')}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                    {formatCurrency(globalStats.income)}
                  </h3>
                </div>
                <div className="p-2.5 sm:p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 shrink-0 group-hover:scale-105 transition-transform">
                  <ArrowUpRight size={20} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/70">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp size={11} />
                  {overviewTelemetry.incomeTxCount} {tr('Receipts', 'Rasiid', 'إيصالات', 'ደረሰኞች')}
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {tr('Patient & Referral Billing', 'Dakhliga Bukaannada', 'فواتير المرضى والإحالات', 'የታካሚ ክፍያዎች')}
                </span>
              </div>
            </div>

            {/* Total Outflow (Ops + Payroll) */}
            <div className="bg-white dark:bg-slate-800/95 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 group relative overflow-hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5 truncate">
                    {t('moneyOut')}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                    {formatCurrency(globalStats.expense)}
                  </h3>
                </div>
                <div className="p-2.5 sm:p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 shrink-0 group-hover:scale-105 transition-transform">
                  <ArrowDownRight size={20} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/70">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  {overviewTelemetry.expenseRatioPct}% {tr('of Inflow', 'Dakhliga', 'من الدخل', 'ከገቢው')}
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {tr('Payroll', 'Mushahar', 'الرواتب', 'ደመወዝ')}: {formatCurrency(overviewTelemetry.payrollExpense)}
                </span>
              </div>
            </div>

            {/* Net Reserve / Position */}
            <div className="bg-white dark:bg-slate-800/95 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 group relative overflow-hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5 truncate">
                    {t('moneyRemaining')}
                  </span>
                  <h3 className={`text-2xl sm:text-3xl font-black tracking-tight tabular-nums ${globalStats.net >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatCurrency(globalStats.net)}
                  </h3>
                </div>
                <div className="p-2.5 sm:p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 shrink-0 group-hover:scale-105 transition-transform">
                  <Scale size={20} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/70">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${overviewTelemetry.marginPct >= 0 ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'}`}>
                  {overviewTelemetry.marginPct >= 0 ? '+' : ''}{overviewTelemetry.marginPct}% {tr('Margin', 'Faa’iido', 'الهامش', 'ትርፍ')}
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {accountingPeriods.length} {tr('Closed Cycles', 'Bilood Xiran', 'فترات مغلقة', 'የተዘጉ ወራት')}
                </span>
              </div>
            </div>

            {/* Receivables & Settlement Status */}
            <div className="bg-white dark:bg-slate-800/95 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 group relative overflow-hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5 truncate">
                    {tr('Pending Receivables', 'Haraaga Sugaya', 'المستحقات المعلقة', 'ቀሪ ክፍያዎች')}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
                    {formatCurrency(overviewTelemetry.pendingReceivables)}
                  </h3>
                </div>
                <div className="p-2.5 sm:p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/50 shrink-0 group-hover:scale-105 transition-transform">
                  <Clock size={20} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/70">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={11} />
                  {overviewTelemetry.settledCount}/{overviewTelemetry.totalCount} {tr('Settled', 'La Bixiyay', 'مسددة', 'ተከፍሏል')}
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {overviewTelemetry.pendingCount} {tr('Pending', 'Sugaya', 'معلق', 'በመጠባበቅ')}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Financial Charts Row */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 sm:gap-8">
            {/* Cashflow & Revenue Trajectory */}
            <div className="xl:col-span-2 bg-white dark:bg-slate-800/95 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col h-[440px] sm:h-[490px] relative overflow-hidden">
              <div className="flex justify-between items-start gap-3 mb-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      <Activity size={11} />
                      {tr('6-Month Cashflow', 'Socodka 6-da Bilood', 'التدفق النقدي (6 أشهر)', 'የ6 ወር የገንዘብ ፍሰት')}
                    </span>
                  </div>
                  <h4 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                    {t('financialTrend')}
                  </h4>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {tr('Monthly Revenue Inflow vs. Clinician Payouts & Operating Costs', 'Isbarbardhigga Dakhliga Soo Gala iyo Kharashyada & Mushaharka', 'مقارنة الإيرادات الشهرية مع المصروفات ومستحقات الكادر الطبي', 'ወርሃዊ ገቢ ከወጪዎች እና ከሐኪሞች ክፍያ ጋር ሲነጻጸር')}
                  </p>
                </div>
                <div className="p-2.5 sm:p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl shrink-0">
                  <LineChart size={20} />
                </div>
              </div>

              {/* Inline Executive Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 mb-4 rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60">
                <div className="flex items-center gap-4 min-w-0">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {tr('Gross Inflow', 'Wadarta Dakhliga', 'إجمالي الدخل', 'ጠቅላላ ገቢ')}
                    </span>
                    <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(globalStats.income)}
                    </span>
                  </div>
                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {tr('Net Surplus', 'Saafiga Haraaga', 'صافي الرصيد', 'የተጣራ ቀሪ')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-sm sm:text-base font-black tabular-nums ${globalStats.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {formatCurrency(globalStats.net)}
                      </span>
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${overviewTelemetry.marginPct >= 0 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'}`}>
                        {overviewTelemetry.marginPct}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                    {t('filterIncome')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    {t('filterExpense')}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-h-0" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorFinanceIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="colorFinanceExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <RechartsGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.18} />
                    <RechartsXAxis 
                      dataKey="name" 
                      stroke="#94a3b8" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }} 
                      dy={8}
                    />
                    <RechartsYAxis 
                      stroke="#94a3b8" 
                      axisLine={false} 
                      tickLine={false} 
                      tickFormatter={(v) => {
                        const sym = financeSettings.currencySymbol || '$';
                        return v >= 1000 ? `${sym}${(v / 1000).toFixed(1).replace(/\.0$/, '')}k` : `${sym}${v}`;
                      }}
                      tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }} 
                    />
                    <RechartsTooltip 
                      cursor={{ stroke: '#6366f1', strokeWidth: 1.5, strokeDasharray: '4 4' }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload || !payload.length) return null;
                        const row = payload[0]?.payload;
                        const netVal = Number(row?.net || 0);
                        return (
                          <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl px-4 py-3 shadow-2xl text-white min-w-[190px]">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2 border-b border-slate-700/70 pb-1.5">
                              {label}
                            </p>
                            <div className="space-y-1.5">
                              {payload.map((entry: any) => (
                                <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs font-bold">
                                  <span className="flex items-center gap-2 text-slate-300">
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                    {entry.dataKey === 'income' ? t('filterIncome') : t('filterExpense')}
                                  </span>
                                  <span className="font-black text-white tabular-nums">
                                    {financeSettings.currencySymbol || '$'}{Number(entry.value).toLocaleString()}
                                  </span>
                                </div>
                              ))}
                              <div className="pt-1.5 mt-1.5 border-t border-slate-700/70 flex items-center justify-between gap-4 text-xs font-black">
                                <span className="text-slate-400">{tr('Net', 'Saafi', 'الصافي', 'የተጣራ')}</span>
                                <span className={`tabular-nums ${netVal >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  {netVal >= 0 ? '+' : '-'}{financeSettings.currencySymbol || '$'}{Math.abs(netVal).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="income" 
                      stroke="#6366f1" 
                      strokeWidth={3} 
                      fillOpacity={1} 
                      fill="url(#colorFinanceIncome)"
                      activeDot={{ r: 6, strokeWidth: 3, stroke: '#ffffff', fill: '#6366f1' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="expense" 
                      stroke="#f43f5e" 
                      strokeWidth={2.5} 
                      strokeDasharray="5 5"
                      fillOpacity={1} 
                      fill="url(#colorFinanceExpense)"
                      activeDot={{ r: 5, strokeWidth: 2.5, stroke: '#ffffff', fill: '#f43f5e' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Income by Category Donut + Breakdown List */}
            <div className="bg-white dark:bg-slate-800/95 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all flex flex-col h-[440px] sm:h-[490px] relative overflow-hidden">
              <div className="flex justify-between items-start gap-3 mb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Layers size={11} />
                      {tr('Revenue Mix', 'Ilaha Dakhliga', 'توزيع الإيرادات', 'የገቢ ምንጮች')}
                    </span>
                  </div>
                  <h4 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                    {t('incomeByCategory')}
                  </h4>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {incomeCategoryData.length} {tr('Active Revenue Streams', 'Qaybood oo Dakhli ah', 'مصادر دخل نشطة', 'ንቁ የገቢ ዘርፎች')}
                  </p>
                </div>
                <div className="p-2.5 sm:p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl shrink-0">
                  <PieChartIcon size={20} />
                </div>
              </div>

              {incomeCategoryData.length > 0 ? (
                <>
                  <div className="h-[195px] shrink-0 relative" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incomeCategoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={82}
                          paddingAngle={4}
                          dataKey="value"
                          stroke="none"
                        >
                          {incomeCategoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          content={({ active, payload }) => {
                            if (!active || !payload || !payload.length) return null;
                            const item = payload[0]?.payload;
                            return (
                              <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-2xl text-white max-w-[220px]">
                                <p className="text-[11px] font-bold text-slate-300 truncate mb-1">{item?.name}</p>
                                <div className="flex items-center justify-between gap-4 text-xs font-black">
                                  <span className="tabular-nums text-white">
                                    {financeSettings.currencySymbol || '$'}{Number(item?.value || 0).toLocaleString()}
                                  </span>
                                  <span className="text-emerald-400 tabular-nums">{item?.sharePct}%</span>
                                </div>
                              </div>
                            );
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                        {tr('Total', 'Wadar', 'الإجمالي', 'ጠቅላላ')}
                      </span>
                      <span className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                        {financeSettings.currencySymbol || '$'}{globalStats.income >= 1000 ? `${(globalStats.income / 1000).toFixed(1).replace(/\.0$/, '')}k` : globalStats.income.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Scrollable Category Share Breakdown */}
                  <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5 mt-2">
                    {incomeCategoryData.map((cat, idx) => {
                      const color = PIE_COLORS[idx % PIE_COLORS.length];
                      return (
                        <div key={cat.rawKey || cat.name} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="flex items-center gap-2 min-w-0 font-bold text-slate-700 dark:text-slate-200">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                              <span className="truncate">{cat.name}</span>
                            </span>
                            <span className="flex items-center gap-2 shrink-0 font-black tabular-nums text-slate-900 dark:text-white">
                              <span>{financeSettings.currencySymbol || '$'}{cat.value.toLocaleString()}</span>
                              <span className="text-[10px] font-bold text-slate-400 w-9 text-right">{cat.sharePct}%</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-900/70 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${Math.max(4, cat.sharePct)}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 gap-2">
                  <PieChartIcon size={32} className="opacity-40" />
                  <p className="text-xs font-bold">{t('noTransactionsFound')}</p>
                </div>
              )}
            </div>
          </div>

          {/* Operational Snapshot Row: Payment Gateways & Recent Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 sm:gap-8">
            {/* Payment Gateway Distribution */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-800/95 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 block mb-0.5">
                      {tr('Payment Channels', 'Hababka Lacag-bixinta', 'بوابات الدفع', 'የክፍያ መንገዶች')}
                    </span>
                    <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                      {tr('Gateway Volume & Mix', 'Qaybinta Lacagaha & Gateways', 'توزيع المدفوعات حسب الوسيلة', 'የክፍያ መንገዶች ስርጭት')}
                    </h4>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 shrink-0">
                    <CreditCard size={18} />
                  </div>
                </div>

                <div className="space-y-3.5">
                  {overviewTelemetry.gatewayBreakdown.length > 0 ? overviewTelemetry.gatewayBreakdown.map((gw, i) => {
                    const isMobileMoney = ['Zaad', 'e-Dahab', 'M-Pesa', 'Mobile Money'].includes(gw.method);
                    const isBank = ['Bank Transfer', 'Credit Card', 'Cheque', 'Check'].includes(gw.method);
                    const barColor = i === 0 ? 'bg-indigo-600' : i === 1 ? 'bg-emerald-500' : i === 2 ? 'bg-blue-500' : 'bg-amber-500';
                    return (
                      <div key={gw.method} className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 shrink-0">
                              {isMobileMoney ? <Smartphone size={14} /> : isBank ? <Landmark size={14} /> : <Banknote size={14} />}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                                {getPaymentMethodLabel(gw.method)}
                              </p>
                              <p className="text-[10px] font-bold text-slate-400">
                                {gw.count} {tr('txns', 'dhaqdhaqaaq', 'معاملات', 'ግብይቶች')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-black text-slate-900 dark:text-white tabular-nums">
                              {formatCurrency(gw.amount)}
                            </p>
                            <p className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                              {gw.sharePct}%
                            </p>
                          </div>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.max(5, gw.sharePct)}%` }} />
                        </div>
                      </div>
                    );
                  }) : (
                    <p className="text-xs font-bold text-slate-400 py-8 text-center">{t('noTransactionsFound')}</p>
                  )}
                </div>
              </div>

              {allowedTabs.includes('Download Reports') && (
                <button
                  onClick={() => setActiveView('Download Reports')}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-900/70 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-2 border border-slate-200/70 dark:border-slate-700/70"
                >
                  <FilePieChart size={15} />
                  <span>{tr('Open Audit Reports', 'Fur Warbixinta Maaliyadda', 'فتح تقارير التدقيق', 'የኦዲት ሪፖርቶችን ክፈት')}</span>
                  <ArrowRight size={14} className={isRTL ? 'rotate-180' : ''} />
                </button>
              )}
            </div>

            {/* Recent Financial Transactions Preview */}
            <div className="lg:col-span-3 bg-white dark:bg-slate-800/95 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">
                    {tr('Latest Activity', 'Dhaqdhaqaaqyadii Ugu Dambeeyay', 'أحدث العمليات المالية', 'የቅርብ ጊዜ እንቅስቃሴ')}
                  </span>
                  <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                    {tr('Recent Financial Entries', 'Xisaabaadka Ugu Dambeeyay', 'أحدث القيود المالية', 'የቅርብ ጊዜ የፋይናንስ መዝገቦች')}
                  </h4>
                </div>
                {allowedTabs.includes('Payment List') && (
                  <button
                    onClick={() => setActiveView('Payment List')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 text-xs font-black transition-colors border border-indigo-200/60 dark:border-indigo-800/60"
                  >
                    <span>{tr('View Full Ledger', 'Eeg Liiska Oo Dhan', 'عرض السجل الكامل', 'ሁሉንም መዝገብ ይመልከቱ')}</span>
                    <ChevronRight size={14} className={isRTL ? 'rotate-180' : ''} />
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-700/70">
                {overviewTelemetry.recentTransactions.length > 0 ? overviewTelemetry.recentTransactions.map((tx) => {
                  const isIncome = tx.type === 'Income';
                  return (
                    <div
                      key={tx.id}
                      onClick={() => setViewingTransaction(tx)}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-900/30 -mx-2 px-2 rounded-xl transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-xl shrink-0 ${isIncome ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'}`}>
                          {isIncome ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate transition-colors">
                            {tx.relatedName || tx.description}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            <span className="font-mono text-[10px] font-bold text-slate-400">{tx.date}</span>
                            <span>•</span>
                            <span className="truncate">{getCategoryLabel(tx.category)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:flex flex-col items-end">
                          <span className="text-[10px] font-bold text-slate-400">
                            {getPaymentMethodLabel(tx.paymentMethod || 'Cash')}
                          </span>
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            tx.status === 'Pending'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : tx.status === 'Flagged'
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          }`}>
                            {tx.status || 'Settled'}
                          </span>
                        </div>
                        <div className={`text-xs sm:text-sm font-black tabular-nums ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {formatCurrency(tx.amount, isIncome ? '+' : '-')}
                        </div>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); setViewingTransaction(tx); }}
                          aria-label={tr('View transaction', 'Eeg macaamilka', 'عرض المعاملة', 'ግብይት ይመልከቱ')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </div>
                  );
                }) : (
                  <div className="py-10 text-center text-xs font-bold text-slate-400">
                    {t('noTransactionsFound')}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment List Tab */}
      {activeView === 'Payment List' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-500">
          <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 lg:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/15 flex items-center justify-center shrink-0">
                <ListOrdered size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                    {t('transactionRegistry')}
                  </h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 tabular-nums shrink-0">
                    {t('recordsCountBadge').replace('{n}', filteredLedger.length.toString())}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {t('completeFinancialHistory')}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
              <div className="relative group w-full sm:w-64 xl:w-72">
                <Search className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none`} size={16} />
                <input 
                  type="text" 
                  placeholder={t('searchTransactionsPlaceholder')} 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-9' : 'pl-10 pr-9'} py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all`}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="Clear search"
                    className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer`}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80 min-h-[42px] shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveCategoryFilter('All')}
                  className={`min-h-[32px] px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                    activeCategoryFilter === 'All'
                      ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  {t('filterAll')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCategoryFilter('Income')}
                  className={`min-h-[32px] px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                    activeCategoryFilter === 'Income'
                      ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  {t('filterIncome')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCategoryFilter('Expense')}
                  className={`min-h-[32px] px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                    activeCategoryFilter === 'Expense'
                      ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  {t('filterExpense')}
                </button>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="bg-gray-50 dark:bg-slate-900/50 border-b border-gray-100 dark:border-slate-700">
                  <tr>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableIdDate')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableClientType')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableDescription')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('tableAmount')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('tableAction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-slate-700/50">
                  {filteredLedger
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map(tItem => {
                    const isPendingDelete = pendingFinanceDeleteIds.has(tItem.id);
                    return (
                    <tr
                      key={tItem.id}
                      onClick={() => setViewingTransaction(tItem)}
                      className="hover:bg-gray-50/70 dark:hover:bg-slate-700/30 transition-colors group cursor-pointer"
                    >
                      <td className={`px-6 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                        <div className="font-mono text-xs font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" dir="ltr">{tItem.id.substring(0, 8)}</div>
                        <div className="text-[10px] font-bold text-gray-400 mt-0.5">{tItem.date}</div>
                      </td>
                      <td className={`px-6 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                        <div className="text-sm font-bold text-gray-900 dark:text-white">{tItem.relatedName || (isRTL ? 'جهة عامة' : 'External Entity')}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${tItem.type === 'Income' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600'}`}>
                            {getTypeLabel(tItem.type)}
                          </span>
                          <span className="text-[10px] font-bold text-gray-400">{getCategoryLabel(tItem.category)}</span>
                          {isPendingDelete && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                              {tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className={`px-6 py-4 text-sm font-medium text-gray-500 dark:text-gray-400 max-w-xs truncate ${isRTL ? 'text-right' : 'text-left'}`}>
                        {tItem.description}
                      </td>
                      <td className={`px-6 py-4 text-sm font-black tabular-nums ${isRTL ? 'text-left' : 'text-right'} ${tItem.type === 'Income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatCurrency(tItem.amount, tItem.type === 'Income' ? '+' : '-')}
                      </td>
                      <td className={`px-6 py-4 ${isRTL ? 'text-left' : 'text-right'}`} onClick={e => e.stopPropagation()}>
                        <div className={`flex items-center ${isRTL ? 'justify-start' : 'justify-end'} gap-1.5`}>
                          <button
                            type="button"
                            onClick={() => setViewingTransaction(tItem)}
                            className="p-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 rounded-xl transition-colors cursor-pointer"
                            title={tr('View Transaction Details', 'Eeg Faahfaahinta Macaamilka', 'عرض تفاصيل المعاملة', 'የግብይት ዝርዝር ይመልከቱ')}
                          >
                            <Eye size={16} />
                          </button>
                          <button type="button" onClick={() => generateTransactionReceipt(tItem)} className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer" title="Print Receipt">
                            <Printer size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openFinanceDeletionAudit(tItem)}
                            className={`p-2 rounded-xl transition-colors cursor-pointer ${
                              isPendingDelete
                                ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 ring-1 ring-rose-300 dark:ring-rose-800'
                                : 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 hover:bg-rose-100'
                            }`}
                            title={
                              isPendingDelete
                                ? tr('Pending Deletion Audit Approval', 'Codsiga Tirtiridda Wuu Sugayaa Admin-ka', 'بانتظار موافقة الحذف', 'የመሰረዝ ማረጋገጫ በመጠባበቅ ላይ')
                                : tr('Request Deletion (Deletion Audit)', 'Codso Tirtir (Deletion Audit)', 'طلب الحذف (تدقيق الحذف)', 'መሰረዝ ጠይቅ')
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                  {filteredLedger.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-gray-400 italic font-medium">
                        {t('noTransactionsFound')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Search by Person Tab */}
      {activeView === 'Search by Person' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Executive Account Search & Role Filter Panel */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <UserSearch size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                    {tr('Individual Account Lookup & Statements', 'Raadinta Xisaabaadka & Bayaanka Shaqsiga', 'البحث عن الحسابات وكشوفات الأفراد', 'የግለሰብ ሂሳብ መፈለጊያ እና መግለጫ')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {tr(
                      'Inspect billing balances, specialist disbursements, and printable PDF statements across patients and medical staff.',
                      'Baadh lacag-bixinta bukaannada, mushaharka dhakhaatiirta iyo turjubaannada, kana soo saar warqad caddeyn ah.',
                      'استعراض الفواتير ومستحقات الأطباء والمترجمين واستخراج كشوفات الحساب الرسمية.',
                      'የታካሚ ክፍያዎችን፣ የሐኪሞችንና የተርጓሚዎችን ክፍያ እና ፒዲኤፍ መግለጫዎችን ይመልከቱ።'
                    )}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0 self-start sm:self-center tabular-nums">
                <Users size={13} className="text-indigo-500" />
                <span>{t('systemRegistryCount').replace('{n}', allPeople.length.toString())}</span>
              </span>
            </div>

            {/* Search Bar + Role Filter Controls */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} size={17} />
                <input
                  type="text"
                  placeholder={t('searchPersonPlaceholder')}
                  className={`w-full min-h-[44px] ${isRTL ? 'pr-10 pl-10' : 'pl-10 pr-10'} py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all`}
                  value={personSearchQuery}
                  onChange={e => {
                    setPersonSearchQuery(e.target.value);
                    if (selectedPersonId && e.target.value.trim()) {
                      setSelectedPersonId(null);
                    }
                  }}
                />
                {personSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setPersonSearchQuery('')}
                    aria-label="Clear search"
                    className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 cursor-pointer`}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {([
                  { id: 'All' as const, label: tr('All', 'Dhammaan', 'الكل', 'ሁሉም'), count: allPeople.length },
                  { id: 'Patient' as const, label: tr('Patients', 'Bukaannada', 'المرضى', 'ታካሚዎች'), count: allPeople.filter(p => p.roleCategory === 'Patient').length },
                  { id: 'Doctor' as const, label: tr('Doctors', 'Dhakhaatiirta', 'الأطباء', 'ሐኪሞች'), count: allPeople.filter(p => p.roleCategory === 'Doctor').length },
                  { id: 'Interpreter' as const, label: tr('Interpreters', 'Turjubaannada', 'المترجمون', 'ተርጓሚዎች'), count: allPeople.filter(p => p.roleCategory === 'Interpreter').length },
                  { id: 'Staff' as const, label: tr('Staff', 'Shaqaalaha', 'الموظفون', 'ሰራተኞች'), count: allPeople.filter(p => p.roleCategory === 'Staff').length }
                ]).filter(f => f.id === 'All' || f.count > 0).map(filter => {
                  const active = personRoleFilter === filter.id;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => {
                        setPersonRoleFilter(filter.id);
                        setSelectedPersonId(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span>{filter.label}</span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${active ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300' : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500'}`}>
                        {filter.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Account Directory Cards (Shown when no person is currently selected) */}
          {!selectedPerson && (
            <div className="space-y-3">
              {filteredPeople.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {filteredPeople.map(p => {
                    const summary = personSummaryMap[p.id] || { count: 0, totalBilled: 0, totalPaid: 0, balance: 0, lastDate: '' };
                    const roleBadgeStyle =
                      p.roleCategory === 'Patient'
                        ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60'
                        : p.roleCategory === 'Doctor'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60'
                          : p.roleCategory === 'Interpreter'
                            ? 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60'
                            : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

                    const roleLabel =
                      p.roleCategory === 'Patient'
                        ? tr('Patient', 'Bukaan', 'مريض', 'ታካሚ')
                        : p.roleCategory === 'Doctor'
                          ? tr('Doctor', 'Dhakhtar', 'طبيب', 'ሐኪም')
                          : p.roleCategory === 'Interpreter'
                            ? tr('Interpreter', 'Turjubaan', 'مترجم', 'ተርጓሚ')
                            : tr('Staff', 'Shaqaale', 'موظف', 'ሰራተኛ');

                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPersonId(p.id);
                          setPersonLedgerTypeFilter('All');
                        }}
                        className="group text-start bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md transition-all flex flex-col justify-between gap-3.5 cursor-pointer"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sm font-black text-slate-700 dark:text-slate-200 shrink-0 overflow-hidden">
                            {p.avatarUrl ? (
                              <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              p.name.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${roleBadgeStyle}`}>
                                {roleLabel}
                              </span>
                              <span className="text-[11px] font-mono font-semibold text-slate-400 truncate tabular-nums">
                                {p.code}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {p.name}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {p.specialtyOrInfo}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <div>
                              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                                {p.roleCategory === 'Patient' ? tr('Paid', 'La Bixiyay', 'المدفوع', 'የተከፈለ') : tr('Disbursed', 'La Siiyay', 'المصروف', 'የተከፈለ')}
                              </span>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatCurrency(summary.totalPaid)}
                              </span>
                            </div>
                            {p.roleCategory === 'Patient' && (
                              <div>
                                <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                                  {tr('Balance', 'Haraa', 'المتبقي', 'ቀሪ')}
                                </span>
                                <span className={`font-bold tabular-nums ${summary.balance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                  {formatCurrency(summary.balance)}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                            <span className="tabular-nums">{summary.count} {tr('tx', 'xog', 'حركة', 'መዝገብ')}</span>
                            <ChevronRight size={14} className={`group-hover:translate-x-0.5 transition-transform ${isRTL ? 'rotate-180' : ''}`} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-10 text-center">
                  <FileSearch size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-2.5" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{t('noMatchingRecordsRegistry')}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {tr('Try clearing filters or searching by full name or code.', 'Tijaabi inaad beddesho shaandhada ama ku raadi magaca oo buuxa.', 'جرّب تغيير الفلتر أو البحث بالاسم الكامل.', 'ማጣሪያውን ያጽዱ ወይም በሙሉ ስም ይፈልጉ።')}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Selected Person Executive Account Dossier */}
          {selectedPerson && personFinancials && (
            <div className="space-y-5 animate-in fade-in duration-300">
              {/* Back & Switch Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPersonId(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <ArrowRight size={14} className={isRTL ? '' : 'rotate-180'} />
                  <span>{tr('Back to Account Directory', 'Ku Noqo Liiska Xisaabaadka', 'العودة إلى دليل الحسابات', 'ወደ ሂሳብ ዝርዝር ተመለስ')}</span>
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {tr('Last Activity', 'Dhaqdhaqaaqii Ugu Dambeeyay', 'آخر حركة', 'የመጨረሻ እንቅስቃሴ')}: <strong className="text-slate-700 dark:text-slate-200 font-mono">{personFinancials.lastDate}</strong>
                </span>
              </div>

              {/* Executive Account Profile Banner */}
              <div className="bg-slate-900 dark:bg-slate-950 rounded-2xl border border-slate-800 p-5 sm:p-6 text-white relative overflow-hidden shadow-lg">
                <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl" />
                <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-xl font-black text-white shrink-0 overflow-hidden">
                      {selectedPerson.avatarUrl ? (
                        <img src={selectedPerson.avatarUrl} alt={selectedPerson.name} className="w-full h-full object-cover" />
                      ) : (
                        selectedPerson.name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-400/30 text-indigo-200">
                          {selectedPerson.roleCategory}
                        </span>
                        <span className="font-mono text-sky-300 tabular-nums">{selectedPerson.code}</span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200">
                          <CheckCircle2 size={11} />
                          <span>{selectedPerson.status}</span>
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-1.5 tracking-tight truncate">
                        {selectedPerson.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-0.5 truncate">
                        {selectedPerson.specialtyOrInfo}{selectedPerson.contact ? ` · ${selectedPerson.contact}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={exportPersonCSV}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileDown size={15} />
                      <span>{tr('Export CSV', 'Soo Degso CSV', 'تصدير CSV', 'CSV አውርድ')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={generatePersonStatement}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Printer size={15} />
                      <span>{t('printStatement')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openTransactionModalForPerson(selectedPerson)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus size={15} />
                      <span>{t('newTransaction')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Financial Summary KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                {selectedPerson.roleCategory === 'Patient' ? (
                  <>
                    <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{t('totalInvoiced')}</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{formatCurrency(personFinancials.totalBilled)}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0"><Receipt size={20} /></div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{t('totalPaid')}</p>
                        <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{formatCurrency(personFinancials.totalPaid)}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0"><CheckCircle2 size={20} /></div>
                    </div>
                    <div className={`bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border flex items-center justify-between gap-3 ${personFinancials.balance > 0 ? 'border-rose-200 dark:border-rose-900/60' : 'border-emerald-200 dark:border-emerald-900/60'}`}>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{t('outstandingBalance')}</p>
                        <p className={`text-2xl font-bold mt-1 tabular-nums ${personFinancials.balance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{formatCurrency(personFinancials.balance)}</p>
                      </div>
                      <div className={`p-2.5 rounded-xl shrink-0 ${personFinancials.balance > 0 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'}`}><Scale size={20} /></div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{tr('Transactions', 'Tirada Dhaqdhaqaaqa', 'عدد الحركات', 'የግብይት ብዛት')}</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">{personFinancials.history.length}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0"><HistoryIcon size={20} /></div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{tr('Total Disbursed', 'Wadarta La Siiyay', 'إجمالي المستحقات', 'ጠቅላላ የተከፈለ')}</p>
                        <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{formatCurrency(personFinancials.totalPaid)}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0"><Wallet size={20} /></div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{tr('Pending Payouts', 'Sugayaasha Bixinta', 'مستحقات معلقة', 'በመጠባበቅ ላይ')}</p>
                        <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{formatCurrency(personFinancials.pendingAmount)}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0"><Clock size={20} /></div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{tr('Average Entry', 'Celceliska Bixinta', 'متوسط الدفعة', 'አማካይ ክፍያ')}</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{formatCurrency(personFinancials.avgAmount)}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0"><Calculator size={20} /></div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{tr('Payout Count', 'Tirada Bixinnada', 'عدد الدفعات', 'የክፍያ ብዛት')}</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 font-mono tabular-nums">{personFinancials.history.length}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0"><HistoryIcon size={20} /></div>
                    </div>
                  </>
                )}
              </div>

              {/* Transaction Ledger Table */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <HistoryIcon size={16} className="text-indigo-500 shrink-0" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      {t('financialLedger')}
                    </h4>
                    <span className="text-[11px] font-bold bg-slate-100 dark:bg-slate-700 px-2.5 py-0.5 rounded-full text-slate-600 dark:text-slate-300 tabular-nums">
                      {t('recordsCountBadge').replace('{n}', personFinancials.filteredHistory.length.toString())}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl overflow-x-auto">
                    {(['All', 'Income', 'Payroll', 'Expense'] as const).map(typeOpt => (
                      <button
                        key={typeOpt}
                        type="button"
                        onClick={() => setPersonLedgerTypeFilter(typeOpt)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          personLedgerTypeFilter === typeOpt
                            ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                        }`}
                      >
                        {typeOpt === 'All' ? tr('All', 'Dhammaan', 'الكل', 'ሁሉም') : getTypeLabel(typeOpt)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto max-h-[440px] custom-scrollbar">
                  <table className="w-full border-collapse min-w-[680px]">
                    <thead className="bg-slate-50 dark:bg-slate-900/70 sticky top-0 z-10 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className={`px-5 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableDate')}</th>
                        <th className={`px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>{tr('Reference', 'Tixraac', 'المرجع', 'ማጣቀሻ')}</th>
                        <th className={`px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableCategory')}</th>
                        <th className={`px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableDescription')}</th>
                        <th className={`px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>{tr('Method', 'Habka', 'الطريقة', 'ዘዴ')}</th>
                        <th className={`px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : 'text-left'}`}>{tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}</th>
                        <th className={`px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-left' : 'text-right'}`}>{t('tableAmount')}</th>
                        <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-center">{tr('Receipt', 'Rasiidh', 'إيصال', 'ደረሰኝ')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                      {personFinancials.filteredHistory.map(tItem => (
                        <tr
                          key={tItem.id}
                          onClick={() => setViewingTransaction(tItem)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer group"
                        >
                          <td className={`px-5 py-3.5 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums ${isRTL ? 'text-right' : 'text-left'}`}>
                            {tItem.date}
                          </td>
                          <td className={`px-4 py-3.5 text-xs font-mono text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>
                            {tItem.reference || tItem.id}
                          </td>
                          <td className={`px-4 py-3.5 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 whitespace-nowrap">
                              {getCategoryLabel(tItem.category)}
                            </span>
                          </td>
                          <td className={`px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[240px] truncate ${isRTL ? 'text-right' : 'text-left'}`} title={tItem.description}>
                            {tItem.description}
                          </td>
                          <td className={`px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap ${isRTL ? 'text-right' : 'text-left'}`}>
                            {getPaymentMethodLabel(tItem.paymentMethod || 'Cash')}
                          </td>
                          <td className={`px-4 py-3.5 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tItem.status === 'Pending'
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            }`}>
                              {tItem.status || 'Settled'}
                            </span>
                          </td>
                          <td className={`px-4 py-3.5 text-xs font-bold tabular-nums whitespace-nowrap ${isRTL ? 'text-left' : 'text-right'} ${tItem.type === 'Income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                            {formatCurrency(tItem.amount, tItem.type === 'Income' ? '+' : '-')}
                          </td>
                          <td className="px-4 py-3.5 text-center" onClick={e => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewingTransaction(tItem)}
                                title={tr('View Transaction', 'Eeg Macaamilka', 'عرض المعاملة', 'ግብይት ይመልከቱ')}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => generateTransactionReceipt(tItem)}
                                title={tr('Download Receipt PDF', 'Soo Degso Rasiidh PDF', 'تحميل الإيصال', 'ደረሰኝ አውርድ')}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                              >
                                <Printer size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {personFinancials.filteredHistory.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-12 text-center">
                            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t('noHistoryFound')}</p>
                            <button
                              type="button"
                              onClick={() => openTransactionModalForPerson(selectedPerson)}
                              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <Plus size={14} />
                              <span>{t('newTransaction')}</span>
                            </button>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Download Reports Tab */}
      {activeView === 'Download Reports' && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4">
          <div className="bg-white dark:bg-slate-800 p-8 rounded-[3rem] border border-gray-100 dark:border-slate-700 shadow-sm">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 mb-8 border-b dark:border-slate-700 pb-8">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-indigo-600 text-white rounded-[1.5rem] shadow-xl shadow-indigo-600/20 shrink-0">
                  <BarChart4 size={32} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">{t('financialIntelligenceCenter')}</h2>
                  <p className="text-sm text-gray-500 font-medium italic mt-0.5">{t('financialIntelligenceSubtitle')}</p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-3">
                <Button onClick={exportReportPDF} className="h-12 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-wider shadow-xl shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2">
                  <FileBadge size={18} />
                  <span>{t('exportBoardPdf')}</span>
                </Button>
                <Button onClick={exportReportCSV} variant="secondary" className="h-12 px-6 rounded-2xl font-black uppercase text-xs tracking-wider border border-indigo-100 hover:bg-indigo-50 text-indigo-600 transition-all flex items-center gap-2">
                  <FileText size={18} />
                  <span>{t('exportDataCsv')}</span>
                </Button>
              </div>
            </div>

            {/* Filter Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 p-6 bg-gray-50 dark:bg-slate-900/50 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 shadow-inner">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 block">{t('reportScope')}</label>
                <Select 
                  value={reportTimeframe} 
                  onChange={e => setReportTimeframe(e.target.value)} 
                  options={timeframeOptions} 
                  className="mb-0 h-[52px] bg-white dark:bg-slate-800 font-bold" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 block">{t('dataSector')}</label>
                <Select 
                  value={reportType} 
                  onChange={e => setReportType(e.target.value as ReportType)} 
                  options={reportSectorOptions} 
                  className="mb-0 h-[52px] bg-white dark:bg-slate-800 font-bold" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 block">{t('startDateLabel')}</label>
                <input 
                  type="date" 
                  className="w-full h-[52px] px-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none" 
                  value={reportStartDate} 
                  onChange={e => { setReportStartDate(e.target.value); setReportTimeframe('Custom'); }} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 block">{t('endDateLabel')}</label>
                <input 
                  type="date" 
                  className="w-full h-[52px] px-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none" 
                  value={reportEndDate} 
                  onChange={e => { setReportEndDate(e.target.value); setReportTimeframe('Custom'); }} 
                />
              </div>
            </div>
          </div>

          {/* Visualization & Summary Block */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 bg-gradient-to-br from-indigo-900 to-slate-900 p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
              <div className="relative z-10 space-y-6">
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tight mb-1">{t('executiveSummary')}</h3>
                  <p className="text-xs text-indigo-200 font-mono font-medium opacity-80" dir="ltr">{reportStartDate} — {reportEndDate}</p>
                </div>
                
                <div className="space-y-4">
                  <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">{t('totalRevenue')}</p>
                    <p className="text-2xl font-black text-emerald-400 tabular-nums">
                      {formatCurrency(reportData.totalMoneyIn)}
                    </p>
                  </div>
                  <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md border border-white/10">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">{t('totalExpenditure')}</p>
                    <p className="text-2xl font-black text-rose-400 tabular-nums">
                      {formatCurrency(reportData.totalMoneyOut)}
                    </p>
                  </div>
                  <div className={`p-4 rounded-2xl backdrop-blur-md border border-white/10 ${reportData.net >= 0 ? 'bg-emerald-500/20 border-emerald-500/30' : 'bg-rose-500/20 border-rose-500/30'}`}>
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">{t('netPosition')}</p>
                    <p className="text-3xl font-black tabular-nums">
                      {formatCurrency(reportData.net)}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <p className="text-xs font-medium leading-relaxed opacity-90">
                    {reportData.net >= 0 ? t('surplusRecommendation') : t('deficitRecommendation')}
                  </p>
                </div>
              </div>
              <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-5 pointer-events-none`}>
                <Target size={200} />
              </div>
            </div>

            {/* Dynamic Chart */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col h-[500px]">
              <div className="flex justify-between items-center mb-6">
                <h4 className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                  <LineChart size={16} className="text-indigo-500"/> 
                  <span>{t('trendAnalysis')}</span>
                </h4>
                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">
                  {t('dataPointsBadge').replace('{n}', reportData.chartData.length.toString())}
                </span>
              </div>
              <div className="flex-1 min-h-0" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reportData.chartData}>
                    <RechartsGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <RechartsXAxis dataKey="name" stroke="#94a3b8" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                    <RechartsYAxis stroke="#94a3b8" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                    <RechartsTooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}} />
                    <RechartsLegend iconType="circle" />
                    <Bar name={t('filterIncome')} dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                    <Bar name={t('filterExpense')} dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Preview Table */}
          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/50 flex justify-between items-center">
              <h4 className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                <FileText size={16} /> 
                <span>{t('reportLedgerPreview')}</span>
              </h4>
              <span className="text-[11px] font-bold text-gray-500">
                {t('recordsFoundBadge').replace('{n}', reportData.items.length.toString())}
              </span>
            </div>
            <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
              <table className="w-full border-collapse">
                <thead className="bg-white dark:bg-slate-800 sticky top-0 z-10 border-b dark:border-slate-700">
                  <tr>
                    <th className={`px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableDate')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableEntityPayer')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableCategory')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'}`}>{t('tableDescription')}</th>
                    <th className={`px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('tableAmount')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-slate-700/50">
                  {reportData.items.map(tItem => (
                    <tr key={tItem.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors">
                      <td className={`px-8 py-4 text-xs font-mono font-bold text-gray-500 ${isRTL ? 'text-right' : 'text-left'}`}>{tItem.date}</td>
                      <td className={`px-6 py-4 text-xs font-bold text-gray-900 dark:text-white ${isRTL ? 'text-right' : 'text-left'}`}>{tItem.relatedName || (isRTL ? 'جهة عامة' : 'External')}</td>
                      <td className={`px-6 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                        <span className="px-2 py-1 rounded text-[9px] font-black uppercase bg-gray-100 dark:bg-slate-700 text-gray-500 border border-gray-200 dark:border-slate-600">
                          {getCategoryLabel(tItem.category)}
                        </span>
                      </td>
                      <td className={`px-6 py-4 text-xs font-medium text-gray-500 truncate max-w-[200px] ${isRTL ? 'text-right' : 'text-left'}`}>{tItem.description}</td>
                      <td className={`px-6 py-4 text-xs font-black tabular-nums ${isRTL ? 'text-left' : 'text-right'} ${tItem.type === 'Income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatCurrency(tItem.amount, tItem.type === 'Income' ? '+' : '-')}
                      </td>
                    </tr>
                  ))}
                  {reportData.items.length === 0 && (
                    <tr><td colSpan={5} className="py-20 text-center opacity-30 italic">{t('noTransactionsPeriod')}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Finish Month Tab */}
      {activeView === 'Finish Month' && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4">
          <div className="bg-white dark:bg-slate-800 p-8 rounded-[3rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-5">
              <div className="p-4 bg-indigo-600 text-white rounded-[1.5rem] shadow-xl shadow-indigo-600/20 shrink-0">
                <CalendarCheck size={32} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">{t('periodClosureProtocol')}</h2>
                <p className="text-sm text-gray-500 font-medium italic mt-0.5">{t('periodClosureSubtitle')}</p>
              </div>
            </div>
            <div className="px-6 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl font-black text-xs uppercase tracking-widest border border-indigo-100">
              {t('systemCycleActive')}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {/* Closing Action Panel */}
            <div className="bg-white dark:bg-slate-800 p-8 rounded-[3rem] border border-gray-100 dark:border-slate-700 shadow-sm space-y-8">
              <div className="flex items-center gap-3 border-b dark:border-slate-700 pb-4">
                <div className="p-2 bg-rose-50 dark:bg-rose-900/30 text-rose-600 rounded-xl"><Lock size={18} /></div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">{t('closeAndArchivePeriod')}</h3>
              </div>

              <div className="space-y-5">
                <Input label={t('periodDesignation')} placeholder="e.g. Fiscal Month - October 2024" value={closingName} onChange={e => setClosingName(e.target.value)} />
                <div className="grid grid-cols-2 gap-5">
                  <Input label={t('cycleStart')} type="date" value={closingStartDate} onChange={e => setClosingStartDate(e.target.value)} />
                  <Input label={t('cycleEnd')} type="date" value={closingEndDate} onChange={e => setClosingEndDate(e.target.value)} />
                </div>
              </div>

              {/* Real-time Preview Stats */}
              <div className="bg-slate-50 dark:bg-slate-900/50 rounded-[2rem] p-6 border border-slate-100 dark:border-slate-800 space-y-4">
                <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  <Eye size={14}/> 
                  <span>{t('preliminaryAuditPreview')}</span>
                </h4>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm">
                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block mb-1">{t('inflowMetric')}</span>
                    <span className="text-sm font-black text-gray-900 dark:text-white tabular-nums">{formatCurrency(closingStats.income)}</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm">
                    <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest block mb-1">{t('outflowMetric')}</span>
                    <span className="text-sm font-black text-gray-900 dark:text-white tabular-nums">{formatCurrency(closingStats.expense)}</span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-indigo-100 dark:border-slate-700">
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest block mb-1">{t('netMetric')}</span>
                    <span className="text-sm font-black text-gray-900 dark:text-white tabular-nums">{formatCurrency(closingStats.net)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-gray-400">
                  <FileText size={12} />
                  <span>{t('transactionsPendingArchive').replace('{n}', closingStats.count.toString())}</span>
                </div>
              </div>

              <div className="pt-4">
                <Button 
                  onClick={() => setIsClosingModalOpen(true)} 
                  disabled={closingStats.count === 0} 
                  className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-wider shadow-xl shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  <Lock size={18} />
                  <span>{t('sealAndArchivePeriod')}</span>
                </Button>
                <p className="text-[10px] text-gray-400 text-center mt-3 font-medium">{t('immutableSnapshotNote')}</p>
              </div>
            </div>

            {/* Historical Archives */}
            <div className="space-y-6">
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest px-4 flex items-center gap-2">
                <FolderLock size={16} className="text-indigo-500" />
                <span>{t('archivalVault')}</span>
              </h3>
              <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden min-h-[400px]">
                <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
                  {accountingPeriods.length > 0 ? (
                    <div className="divide-y divide-gray-50 dark:divide-slate-800">
                      {accountingPeriods.map(period => (
                        <div key={period.id} className="p-6 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors group">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h4 className="text-sm font-black text-gray-900 dark:text-white">{period.name}</h4>
                              <p className="text-[10px] font-mono font-bold text-gray-400 uppercase mt-0.5" dir="ltr">{period.startDate} — {period.endDate}</p>
                            </div>
                            <div className={`px-3 py-1 rounded-lg border text-xs font-black ${period.netBalance >= 0 ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                              {formatCurrency(period.netBalance)}
                            </div>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400">
                              <UserCircle size={12} />
                              <span>{t('closedByLabel').replace('{name}', period.closedBy)}</span>
                            </div>
                            <button onClick={() => exportClosingReportPDF(period)} className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-xl hover:scale-110 transition-transform opacity-0 group-hover:opacity-100">
                              <Download size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-[400px] text-center opacity-40">
                      <FolderLock size={48} className="mb-4 text-gray-300" />
                      <p className="text-sm font-black text-gray-400 uppercase tracking-widest">{t('vaultEmpty')}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {activeView === 'Settings' && (() => {
        const hasUnsavedChanges = JSON.stringify(localSettings) !== JSON.stringify(financeSettings);
        const integrations = localSettings.paymentIntegrations || [];
        const activeGwCount = integrations.filter(g => g.status === 'Active').length;
        const previewTaxRate = Math.max(0, Number(localSettings.taxRate) || 0);
        const previewSubtotal = 100;
        const previewTaxAmt = Math.round(previewSubtotal * (previewTaxRate / 100) * 100) / 100;
        const previewTotal = previewSubtotal + previewTaxAmt;
        const previewSym = localSettings.currencySymbol || '$';
        const previewCode = localSettings.currencyCode || 'USD';

        const handleToggleGateway = (gwId: string) => {
          const updated = integrations.map(gw =>
            gw.id === gwId
              ? { ...gw, status: (gw.status === 'Active' ? 'Inactive' : 'Active') as PaymentIntegration['status'] }
              : gw
          );
          setLocalSettings(prev => ({ ...prev, paymentIntegrations: updated }));
        };

        const handleUpdateGatewayField = (gwId: string, field: 'accountName' | 'accountNumber', val: string) => {
          const updated = integrations.map(gw => (gw.id === gwId ? { ...gw, [field]: val } : gw));
          setLocalSettings(prev => ({ ...prev, paymentIntegrations: updated }));
        };

        const handleAddCustomGateway = () => {
          const cleanName = customGatewayName.trim();
          if (!cleanName) return;
          if (integrations.some(g => g.providerName.toLowerCase() === cleanName.toLowerCase())) {
            setCustomGatewayName('');
            return;
          }
          const newGw: PaymentIntegration = {
            id: `gw-${Date.now()}`,
            providerName: cleanName,
            type: 'Other',
            accountName: cleanName,
            accountNumber: '',
            status: 'Active'
          };
          setLocalSettings(prev => ({
            ...prev,
            paymentIntegrations: [...(prev.paymentIntegrations || []), newGw]
          }));
          setCustomGatewayName('');
        };

        const handleSaveSettings = (overrideSettings?: typeof localSettings) => {
          const payload = {
            ...(overrideSettings || localSettings),
            incomeCategoriesConfigured: true,
          };
          updateFinanceSettings(payload);
          if (logAction) {
            logAction(
              'UPDATE',
              'Finance Settings',
              `Updated system-wide finance config (${payload.currencyCode} ${payload.currencySymbol}, Tax ${payload.taxRate}%, ${activeGwCount} active gateways, ${(payload.incomeCategories || []).length} income categories)`
            );
          }
          setSettingsSavedToast(true);
          setTimeout(() => setSettingsSavedToast(false), 3500);
        };

        const localIncomeCategories = localSettings.incomeCategories || [];
        const savedIncomeCategoriesJson = JSON.stringify(financeSettings.incomeCategories || []);
        const localIncomeCategoriesJson = JSON.stringify(localIncomeCategories);
        const hasIncomeCategoryChanges = savedIncomeCategoriesJson !== localIncomeCategoriesJson;

        const handleAddIncomeCategory = () => {
          setIncomeCatError(null);
          const cleanName = newIncomeCatName.trim();
          if (!cleanName) {
            setIncomeCatError(
              tr(
                'Enter a category name first.',
                'Fadlan geli magaca category-ga.',
                'يرجى إدخال اسم الفئة أولاً.',
                'እባክዎ መጀመሪያ የምድብ ስም ያስገቡ።'
              )
            );
            return;
          }
          if (localIncomeCategories.some(c => c.name.trim().toLowerCase() === cleanName.toLowerCase())) {
            setIncomeCatError(
              tr(
                'This income category already exists.',
                'Category-gan hore ayuu u jiraa.',
                'هذه الفئة موجودة بالفعل.',
                'ይህ የገቢ ምድብ አስቀድሞ አለ።'
              )
            );
            return;
          }
          const parsedAmount = Math.max(0, parseFloat(newIncomeCatAmount) || 0);
          const nextCategory: IncomeCategoryConfig = {
            id: `inc-cat-${Date.now()}`,
            name: cleanName,
            defaultAmount: parsedAmount,
            isActive: true
          };
          const updatedList = [...localIncomeCategories, nextCategory];
          const updatedSettings = {
            ...localSettings,
            incomeCategories: updatedList,
            incomeCategoriesConfigured: true
          };
          setLocalSettings(updatedSettings);
          handleSaveSettings(updatedSettings);
          setNewIncomeCatName('');
          setNewIncomeCatAmount('');
        };

        const handleUpdateIncomeCategory = (
          catId: string,
          patch: Partial<Pick<IncomeCategoryConfig, 'name' | 'defaultAmount' | 'isActive'>>
        ) => {
          setIncomeCatError(null);
          const updatedList = localIncomeCategories.map(c =>
            c.id === catId ? { ...c, ...patch } : c
          );
          setLocalSettings(prev => ({
            ...prev,
            incomeCategories: updatedList,
            incomeCategoriesConfigured: true
          }));
        };

        const handleToggleIncomeCategory = (catId: string) => {
          const updatedList = localIncomeCategories.map(c =>
            c.id === catId ? { ...c, isActive: c.isActive === false ? true : false } : c
          );
          const updatedSettings = {
            ...localSettings,
            incomeCategories: updatedList,
            incomeCategoriesConfigured: true
          };
          setLocalSettings(updatedSettings);
          handleSaveSettings(updatedSettings);
        };

        const handleDeleteIncomeCategory = (catId: string) => {
          const updatedList = localIncomeCategories.filter(c => c.id !== catId);
          const updatedSettings = {
            ...localSettings,
            incomeCategories: updatedList,
            incomeCategoriesConfigured: true
          };
          setLocalSettings(updatedSettings);
          handleSaveSettings(updatedSettings);
        };

        return (
          <div className="space-y-6 animate-in slide-in-from-bottom-6 duration-400 max-w-6xl mx-auto">
            {/* Header Strip */}
            <div className="bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                  <Settings size={24} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                      {t('financeConfigurations')}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>{previewCode} ({previewSym})</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {tr(
                      'System-wide billing currency, automated tax calculation, and active payment gateways synced across every module.',
                      'Dejinta lacagta, canshuurta otomaatiga ah, iyo kanaallada lacag-bixinta ee ka shaqeeya dhammaan qaybaha system-ka.',
                      'إعدادات العملة والضرائب التلقائية وبوابات الدفع المعتمدة على مستوى النظام بالكامل.',
                      'በመላው ሲስተም ውስጥ የሚሰሩ የገንዘብ፣ የታክስ እና የክፍያ ዘዴ ቅንብሮች።'
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
                {settingsSavedToast && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold animate-in fade-in">
                    <CheckCircle2 size={14} />
                    <span>{tr('Synced System-Wide', 'Waa la Keydiyay', 'تم الحفظ', 'ተቀምጧል')}</span>
                  </span>
                )}
                {hasUnsavedChanges && !settingsSavedToast && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold">
                    {tr('Unsaved Changes', 'Isbeddel aan la keydin', 'تغييرات غير محفوظة', 'ያልተቀመጠ ለውጥ')}
                  </span>
                )}
              </div>
            </div>

            {/* Main Enterprise Configuration Suite (Focused Section) */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              {/* Quick System Status Summary Bar */}
              <div className="px-5 sm:px-7 py-4 bg-slate-50/90 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Building size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {t('globalBillingInfo')}
                  </h4>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>
                    {tr('Active Currency', 'Lacagta Shaqaynaysa', 'العملة النشطة', 'ንቁ ምንዛሬ')}:{' '}
                    <strong className="text-slate-900 dark:text-white font-mono">{previewCode} ({previewSym})</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {tr('Tax Engine', 'Canshuurta', 'الضريبة', 'ታክስ')}:{' '}
                    <strong className="text-slate-900 dark:text-white font-mono">
                      {previewTaxRate > 0 ? `${localSettings.taxName || 'VAT'} ${previewTaxRate}%` : tr('0% (Exempt)', '0%', '0%', '0%')}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {tr('Active Gateways', 'Kanaallada Furan', 'بوابات الدفع', 'ንቁ መንገዶች')}:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{activeGwCount}/{integrations.length}</strong>
                  </span>
                </div>
              </div>

              <div className="p-5 sm:p-7 space-y-8">
                {/* 1. Institutional Billing Identity */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-black flex items-center justify-center">1</span>
                      <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr('Institutional Billing Identity & Receipts Contact', 'Magaca Hay\'adda & Xiriirka Rasiidhada', 'بيانات المؤسسة والتواصل للفواتير', 'የተቋም ክፍያ መለያ እና መገኛ')}
                      </h5>
                    </div>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      {tr('Printed on all PDF invoices & statements', 'Waxay ka muuqanaysaa dhammaan rasiidhada PDF', 'تظهر في جميع الفواتير الرسمية', 'በሁሉም PDF ደረሰኞች ላይ ይታያል')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {t('schoolBusinessName')}
                      </label>
                      <div className="relative">
                        <Building size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                        <input
                          type="text"
                          value={localSettings.schoolName || ''}
                          onChange={e => setLocalSettings({ ...localSettings, schoolName: e.target.value })}
                          placeholder="Medi-Bridge Medical Consultancy"
                          className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'} py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {t('contactPhoneReceipts')}
                      </label>
                      <div className="relative">
                        <Phone size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                        <input
                          type="text"
                          dir="ltr"
                          value={localSettings.contactPhone || ''}
                          onChange={e => setLocalSettings({ ...localSettings, contactPhone: e.target.value })}
                          placeholder="+252 61 500 0000"
                          className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5 text-right' : 'pl-10 pr-3.5'} py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {tr('Billing & Receipts Email', 'Email-ka Xisaabaadka', 'بريد الفواتير الرسمي', 'የክፍያ ኢሜይል')}
                      </label>
                      <div className="relative">
                        <Mail size={15} className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                        <input
                          type="email"
                          dir="ltr"
                          value={localSettings.contactEmail || ''}
                          onChange={e => setLocalSettings({ ...localSettings, contactEmail: e.target.value })}
                          placeholder="finance@medibridge.org"
                          className={`w-full min-h-[42px] ${isRTL ? 'pr-10 pl-3.5 text-right' : 'pl-10 pr-3.5'} py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2. Currency Standard & Tax Engine */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-black flex items-center justify-center">2</span>
                      <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr('System-Wide Currency & Automated Tax Engine', 'Lacagta Guud & Nidaamka Canshuurta', 'العملة الموحدة ومحرك الضرائب التلقائي', 'የስርዓት ምንዛሬ እና ታክስ ቅንብር')}
                      </h5>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {tr('Applies to Dashboard, Patients, HR, Appointments & Invoices', 'Wuxuu ku xiran yahay dhammaan qaybaha lacagta', 'ينطبق على جميع وحدات النظام', 'በሁሉም ክፍሎች ላይ ይተገበራል')}
                    </span>
                  </div>

                  {/* Quick Currency Presets */}
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      {tr('Quick Currency Presets', 'Doorasho Degdeg ah oo Lacagta ah', 'اختيار سريع للعملة', 'ፈጣን የምንዛሬ ምርጫ')}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {CURRENCY_PRESETS.map(preset => {
                        const isSelected = localSettings.currencyCode === preset.code && localSettings.currencySymbol === preset.symbol;
                        return (
                          <button
                            key={preset.code}
                            type="button"
                            onClick={() => setLocalSettings({ ...localSettings, currencyCode: preset.code, currencySymbol: preset.symbol })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            <span className="font-mono">{preset.symbol}</span>
                            <span>{preset.code}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {t('currencySymbolLabel')}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={localSettings.currencySymbol || ''}
                        onChange={e => setLocalSettings({ ...localSettings, currencySymbol: e.target.value })}
                        placeholder="$"
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {t('currencyCodeLabel')}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={localSettings.currencyCode || ''}
                        onChange={e => setLocalSettings({ ...localSettings, currencyCode: e.target.value.toUpperCase() })}
                        placeholder="USD"
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono font-bold uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {t('taxNameLabel')}
                      </label>
                      <input
                        type="text"
                        value={localSettings.taxName || ''}
                        onChange={e => setLocalSettings({ ...localSettings, taxName: e.target.value })}
                        placeholder="VAT / Service Tax"
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {t('taxRateLabel')}
                      </label>
                      <div className="relative">
                        <Percent size={14} className={`absolute ${isRTL ? 'left-3.5' : 'right-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          value={localSettings.taxRate ?? 0}
                          onChange={e => setLocalSettings({ ...localSettings, taxRate: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) })}
                          placeholder="0"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono font-bold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Live Tax Formula Strip */}
                  <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      {tr('Live Invoice Simulation (Example 100.00):', 'Tusaale Xisaabeed Toos ah:', 'معاينة احتساب الضريبة:', 'የቀጥታ ታክስ ስሌት ምሳሌ:')}
                    </span>
                    <div dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 tabular-nums">
                      <span>{previewSym}100</span>
                      <span className="text-slate-400">+</span>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {previewSym}{previewTaxAmt} ({localSettings.taxName || 'VAT'} {previewTaxRate}%)
                      </span>
                      <span className="text-slate-400">=</span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        {previewSym}{previewTotal} {previewCode}
                      </span>
                    </div>
                  </div>
                </section>

                {/* 3. Payment Gateways & Collection Accounts */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-black flex items-center justify-center">3</span>
                      <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr('Payment Gateways & Collection Accounts', 'Kanaallada Lacag-Bixinta & Akoonnada', 'بوابات الدفع وحسابات التحصيل', 'የክፍያ መንገዶች እና አካውንቶች')}
                      </h5>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tr('Only enabled gateways appear in payment intake forms', 'Kanaallada furan oo kaliya ayaa ka muuqda qaabilaadda lacagta', 'البوابات المفعلة فقط تظهر في نماذج الدفع', 'ንቁ የሆኑት ብቻ በክፍያ መመዝገቢያ ላይ ይታያሉ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {integrations.map(gw => {
                      const isActive = gw.status === 'Active';
                      return (
                        <div
                          key={gw.id}
                          className={`p-4 rounded-xl border transition-all space-y-3 ${
                            isActive
                              ? 'bg-white dark:bg-slate-900/90 border-indigo-200 dark:border-indigo-800/70 shadow-2xs'
                              : 'bg-slate-50/70 dark:bg-slate-900/30 border-slate-200 dark:border-slate-700/60 opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isActive
                                  ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-400'
                              }`}>
                                {gw.providerName.includes('Zaad') || gw.providerName.includes('Dahab') || gw.providerName.includes('Pesa')
                                  ? <Smartphone size={16} />
                                  : gw.providerName.includes('Card')
                                    ? <CreditCard size={16} />
                                    : gw.providerName.includes('Bank')
                                      ? <Landmark size={16} />
                                      : <Banknote size={16} />}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{gw.providerName}</p>
                                <p className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                                  {isActive ? tr('Enabled', 'Shaqaynaya', 'مفعل', 'ንቁ') : tr('Disabled', 'Xiran', 'معطل', 'ዝግ')}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={isActive}
                              onClick={() => handleToggleGateway(gw.id)}
                              className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                                isActive ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                              }`}
                            >
                              <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2">
                            <input
                              type="text"
                              value={gw.accountName || ''}
                              onChange={e => handleUpdateGatewayField(gw.id, 'accountName', e.target.value)}
                              placeholder={tr('Account / Wallet Name', 'Magaca Akoonka', 'اسم الحساب', 'የአካውንት ስም')}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={gw.accountNumber || ''}
                              onChange={e => handleUpdateGatewayField(gw.id, 'accountNumber', e.target.value)}
                              placeholder={tr('Merchant / Till / IBAN #', 'Lambarka Merchant / IBAN', 'رقم الحساب / التاجر', 'የነጋዴ / አካውንት ቁጥር')}
                              className={`w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 ${isRTL ? 'text-right' : ''}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add Custom Payment Gateway */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={customGatewayName}
                      onChange={e => setCustomGatewayName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomGateway();
                        }
                      }}
                      placeholder={tr('Add another gateway (e.g., Sahal, EvcPlus, Hormuud, Stripe)...', 'Ku dar hab cusub (tusaale: EvcPlus, Sahal)...', 'إضافة بوابة دفع أخرى...', 'ተጨማሪ የክፍያ መንገድ ያክሉ...')}
                      className="flex-1 min-h-[40px] px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomGateway}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-indigo-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus size={14} />
                      <span>{tr('Add Gateway', 'Ku Dar Kanaal', 'إضافة بوابة', 'መንገድ ጨምር')}</span>
                    </button>
                  </div>
                </section>

                {/* 4. Payment Income Categories & Fee Schedule */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-black flex items-center justify-center">4</span>
                      <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          'Payment Income Categories & Pricing',
                          'Noocyada Dakhliga & Qiimahooda (Income Categories)',
                          'فئات دخل المدفوعات وتسعيرها',
                          'የገቢ ክፍያ ምድቦች እና ዋጋዎች'
                        )}
                      </h5>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {tr(
                          'Directly linked to Payment Registry category & amount',
                          'Si toos ah ayay ugu xiran tahay qaybta diiwaangelinta lacagta',
                          'مرتبطة مباشرة بنموذج تسجيل الدفعات',
                          'ከክፍያ መመዝገቢያው ጋር በቀጥታ የተገናኘ'
                        )}
                      </span>
                      {hasIncomeCategoryChanges && (
                        <button
                          type="button"
                          onClick={() => handleSaveSettings()}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Save size={12} />
                          <span>{tr('Save', 'Keydi', 'حفظ', 'አስቀምጥ')}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Add New Income Category & Price Bar */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {tr('Income Category Name', 'Magaca Category-ga Dakhliga', 'اسم فئة الدخل', 'የገቢ ምድብ ስም')}
                        </label>
                        <div className="relative">
                          <Tag size={14} className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`} />
                          <input
                            type="text"
                            value={newIncomeCatName}
                            onChange={e => {
                              setIncomeCatError(null);
                              setNewIncomeCatName(e.target.value);
                            }}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddIncomeCategory();
                              }
                            }}
                            placeholder={tr('e.g., Cardiology Echo, Visa Medical Clearance...', 'Tusaale: La-talinta Wadnaha, Shaybaar...', 'مثال: تخطيط القلب، ملف الإحالة...', 'ለምሳሌ፡ የልብ ምርመራ...')}
                            className={`w-full min-h-[40px] ${isRTL ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {tr(`Amount (${previewCode})`, `Qiimaha Lacagta (${previewCode})`, `المبلغ (${previewCode})`, `መጠን (${previewCode})`)}
                        </label>
                        <div className="relative">
                          <span className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400 pointer-events-none`}>
                            {previewSym}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            dir="ltr"
                            value={newIncomeCatAmount}
                            onChange={e => setNewIncomeCatAmount(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddIncomeCategory();
                              }
                            }}
                            placeholder="0.00"
                            className={`w-full min-h-[40px] ${isRTL ? 'pr-8 pl-3 text-right' : 'pl-8 pr-3'} py-2 text-xs font-mono font-bold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-3">
                        <button
                          type="button"
                          onClick={handleAddIncomeCategory}
                          className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                        >
                          <Plus size={14} />
                          <span>{tr('Add Category', 'Ku Dar Category', 'إضافة فئة', 'ምድብ ጨምር')}</span>
                        </button>
                      </div>
                    </div>

                    {incomeCatError && (
                      <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                        <AlertCircle size={13} />
                        <span>{incomeCatError}</span>
                      </p>
                    )}
                  </div>

                  {/* Configured Income Categories Table / Responsive Cards */}
                  {localIncomeCategories.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {localIncomeCategories.map(cat => {
                        const isCatActive = cat.isActive !== false;
                        return (
                          <div
                            key={cat.id}
                            className={`p-3.5 rounded-xl border transition-all flex items-center gap-2.5 ${
                              isCatActive
                                ? 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 shadow-2xs'
                                : 'bg-slate-50/70 dark:bg-slate-900/30 border-slate-200/70 dark:border-slate-800 opacity-70'
                            }`}
                          >
                            <div className="flex-1 min-w-0">
                              <input
                                type="text"
                                value={cat.name}
                                onChange={e => handleUpdateIncomeCategory(cat.id, { name: e.target.value })}
                                aria-label={tr('Category Name', 'Magaca Category-ga', 'اسم الفئة', 'የምድብ ስም')}
                                className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            </div>

                            <div className="w-28 shrink-0 relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-mono font-bold text-slate-400 pointer-events-none">
                                {previewSym}
                              </span>
                              <input
                                type="number"
                                min={0}
                                step="any"
                                dir="ltr"
                                value={cat.defaultAmount}
                                onChange={e =>
                                  handleUpdateIncomeCategory(cat.id, {
                                    defaultAmount: Math.max(0, parseFloat(e.target.value) || 0)
                                  })
                                }
                                aria-label={tr('Category Amount', 'Qiimaha Lacagta', 'المبلغ', 'መጠን')}
                                className="w-full pl-6 pr-2 py-1.5 text-xs font-mono font-bold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            </div>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={isCatActive}
                              title={isCatActive ? tr('Active in Payment Modal', 'Wuu shaqaynayaa', 'مفعل', 'ንቁ') : tr('Hidden from Payment Modal', 'Wuu xiran yahay', 'معطل', 'ዝግ')}
                              onClick={() => handleToggleIncomeCategory(cat.id)}
                              className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                                isCatActive ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                              }`}
                            >
                              <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteIncomeCategory(cat.id)}
                              aria-label={tr('Delete category', 'Tirtir category-ga', 'حذف الفئة', 'ምድብ ሰርዝ')}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-5 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400">
                      {tr(
                        'No income categories configured yet. Add a category and its price above.',
                        'Weli laguma darin wax category ah. Kor ku dar magaca iyo lacagta.',
                        'لا توجد فئات دخل مضافة بعد. أضف فئة ومبلغها أعلاه.',
                        'ምንም የገቢ ምድቦች ገና አልተጨመሩም። ከላይ ምድብ እና ዋጋ ያክሉ።'
                      )}
                    </div>
                  )}
                </section>

                {/* 5. Receipt Footer & Live Official Receipt Preview */}
                <section className="space-y-4">
                  <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
                    <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center">5</span>
                    <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                      {tr('Receipt Footer & Live Receipt Preview', 'Qoraalka Hoose & Muuqaalka Rasiidhka', 'تذييل الإيصال والمعاينة الحية', 'የደረሰኝ ግርጌ እና ቀጥታ ቅድመ እይታ')}
                    </h5>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {t('receiptFooterText')}
                      </label>
                      <textarea
                        rows={4}
                        value={localSettings.receiptFooter || ''}
                        onChange={e => setLocalSettings({ ...localSettings, receiptFooter: e.target.value })}
                        placeholder="Thank you for choosing Medi-Bridge Medical Consultancy. Official electronic receipt."
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                      />
                      <p className="text-[11px] text-slate-400">
                        {tr(
                          'Changes take effect across Patient Invoices, HR Payroll Vouchers, Appointment Fees, and PDF Receipts immediately upon saving.',
                          'Markaad kaydiso, waxay si toos ah uga hawlgalaysaa dhammaan qaybaha lacagta, rasiidhada bukaanka, iyo mushaharka.',
                          'تُسري التغييرات فوراً على جميع الفواتير والرواتب والإيصالات عند الحفظ.',
                          'ሲያስቀምጡ ለውጦቹ በሁሉም የክፍያ እና የደረሰኝ ክፍሎች ላይ ወዲያውኑ ይተገበራሉ።'
                        )}
                      </p>
                    </div>

                    {/* Live Mini A5 Receipt Preview */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/90 overflow-hidden shadow-2xs">
                      <div className="bg-indigo-600 text-white px-4 py-3 text-center">
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-80">OFFICIAL RECEIPT PREVIEW</p>
                        <p className="text-sm font-black tracking-tight truncate mt-0.5">
                          {(localSettings.schoolName || 'MEDI-BRIDGE ENTERPRISE').toUpperCase()}
                        </p>
                        <p className="text-[10px] opacity-90 truncate mt-0.5 font-mono" dir="ltr">
                          {[localSettings.contactPhone, localSettings.contactEmail].filter(Boolean).join(' · ') || '+252 61 500 0000'}
                        </p>
                      </div>
                      <div className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
                          <span>{tr('Consultation & Dossier', 'La-talin & Diiwaan', 'استشارة وملف', 'ምክክር እና ሰነድ')}</span>
                          <span dir="ltr" className="font-mono font-bold text-slate-900 dark:text-white">{previewSym}100</span>
                        </div>
                        {previewTaxRate > 0 && (
                          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                            <span>{localSettings.taxName || 'VAT'} ({previewTaxRate}%)</span>
                            <span dir="ltr" className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">{previewSym}{previewTaxAmt}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between font-black text-slate-900 dark:text-white pt-1">
                          <span>{tr('Total Paid', 'Wadarta La Bixiyay', 'الإجمالي المدفوع', 'ጠቅላላ ክፍያ')} ({previewCode})</span>
                          <span dir="ltr" className="font-mono text-emerald-600 dark:text-emerald-400">{previewSym}{previewTotal}</span>
                        </div>
                        <p className="text-[11px] italic text-center text-slate-400 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
                          {localSettings.receiptFooter || 'Thank you for your payment'}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Action Footer */}
              <div className="px-5 sm:px-7 py-4 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLocalSettings(financeSettings);
                    setSettingsSavedToast(false);
                  }}
                  disabled={!hasUnsavedChanges}
                  className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>{t('discardChanges')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveSettings()}
                  className="min-h-[42px] px-7 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Save size={15} />
                  <span>{t('saveConfigurations')}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Payment Registry Modal (Portaled over Header & Sidebar) */}
      {isModalOpen && typeof document !== 'undefined' && createPortal((() => {
        const txType = (formData.type || 'Income') as 'Income' | 'Expense' | 'Payroll';
        const txRefPreview = (formData.reference || draftId || 'REC-NEW').toUpperCase();
        const txTotal = Number(formData.totalAmount) || 0;
        const txPaid = Number(formData.amount) || 0;
        const txBalance = Math.max(0, txTotal - txPaid);
        const txStatus = formData.status || (txBalance <= 0 ? 'Settled' : 'Pending');

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={closePaymentModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="payment-registry-modal-title"
              className={`bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden ${isRTL ? 'text-right' : 'text-left'}`}
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Header */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-slate-800 border border-white/15 flex items-center justify-center shrink-0 shadow-md text-indigo-300">
                    <Receipt size={24} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span dir="ltr" className="font-mono font-semibold text-indigo-300 tabular-nums">
                        {txRefPreview}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getTypeLabel(txType)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300 font-semibold">
                        {formatCurrency(txPaid)}
                      </span>
                      {txBalance > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300 font-semibold">
                            {tr('Due', 'Haraaga', 'المتبقي', 'ቀሪ')}: {formatCurrency(txBalance)}
                          </span>
                        </>
                      )}
                    </div>
                    <h3
                      id="payment-registry-modal-title"
                      className="text-base sm:text-xl font-bold text-white tracking-tight truncate mt-0.5"
                    >
                      {t('addNewFinancialRecord') || tr('Payment Registry & Transaction Entry', 'Diiwaanka Lacag-Bixinta (Payment Registry)', 'تسجيل معاملة مالية جديدة', 'የክፍያ ምዝገባ')}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {formData.relatedName || getCategoryLabel(formData.category || 'Consultation & Referral')}
                      {' · '}
                      {getPaymentMethodLabel(formData.paymentMethod || 'Cash')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closePaymentModal}
                  aria-label={t('cancelBtn') || 'Close'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Registry Form Body */}
              <form
                onSubmit={e => {
                  e.preventDefault();
                  handleSaveTransaction(false);
                }}
                className="flex-1 min-h-0 flex flex-col"
              >
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                  {txFormError && (
                    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center gap-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{txFormError}</span>
                    </div>
                  )}

                  {/* Section 1: Transaction Type, Category & Counterparty */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Layers size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '1. Classification & Counterparty',
                          '1. Nooca Macaamilka & Qofka / Hay\'adda',
                          '1. تصنيف المعاملة والطرف المعني',
                          '1. የግብይት አይነት እና ተሳታፊ አካል'
                        )}
                      </h4>
                    </div>

                    {/* Transaction Type Segmented Switcher */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {t('transactionTypeLabel')} *
                      </label>
                      <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80">
                        {(['Income', 'Expense', 'Payroll'] as const).map(typeKey => {
                          const active = txType === typeKey;
                          return (
                            <button
                              key={typeKey}
                              type="button"
                              onClick={() => {
                                setTxFormError(null);
                                setIsCategoryDropdownOpen(false);
                                if (typeKey === 'Income') {
                                  const firstCat = activeIncomeCategories[0];
                                  const catAmt = firstCat ? Math.max(0, Number(firstCat.defaultAmount) || 0) : 0;
                                  const taxCalc = computeTaxFields(catAmt, 'Income');
                                  setFormData(prev => ({
                                    ...prev,
                                    type: typeKey,
                                    category: firstCat?.name || 'Consultation & Referral',
                                    personId: '',
                                    relatedName: '',
                                    ...(catAmt > 0 ? { ...taxCalc, amount: taxCalc.totalAmount, balance: 0 } : {})
                                  }));
                                } else {
                                  setFormData(prev => ({ ...prev, type: typeKey, personId: '', relatedName: '' }));
                                }
                              }}
                              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap truncate ${
                                active
                                  ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {getTypeLabel(typeKey)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div ref={categoryDropdownRef} className="relative">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {t('categoryLabel')} *
                          </label>
                          {txType === 'Income' && (
                            <div className="flex items-center gap-1.5">
                              {(() => {
                                const currentCatCfg = activeIncomeCategories.find(c => c.name === formData.category) || configuredIncomeCategories.find(c => c.name === formData.category);
                                return currentCatCfg && Number(currentCatCfg.defaultAmount) > 0 ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold tabular-nums">
                                    {formatCurrency(Number(currentCatCfg.defaultAmount))}
                                  </span>
                                ) : null;
                              })()}
                              {allowedTabs.includes('Settings') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    closePaymentModal();
                                    setActiveView('Settings');
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                >
                                  <Settings size={11} />
                                  <span>{tr('Settings', 'Settings', 'الإعدادات', 'ቅንብሮች')}</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {(() => {
                          const sym = financeSettings.currencySymbol || '$';
                          const symPrefix = sym.length > 1 ? `${sym} ` : sym;
                          const handleSelectCategory = (newCategory: string) => {
                            if (txType === 'Income') {
                              const matchedCat =
                                activeIncomeCategories.find(c => c.name === newCategory) ||
                                configuredIncomeCategories.find(c => c.name === newCategory);
                              const catAmt = matchedCat ? Math.max(0, Number(matchedCat.defaultAmount) || 0) : 0;
                              const taxCalc = computeTaxFields(catAmt, 'Income');
                              setFormData(prev => ({
                                ...prev,
                                category: newCategory,
                                ...(matchedCat
                                  ? {
                                      ...taxCalc,
                                      amount: taxCalc.totalAmount,
                                      balance: 0
                                    }
                                  : {}),
                                description: prev.relatedName
                                  ? `${getCategoryLabel(newCategory)} - ${prev.relatedName}`
                                  : (!prev.description || configuredIncomeCategories.some(c => getCategoryLabel(c.name) === prev.description || c.name === prev.description))
                                    ? getCategoryLabel(newCategory)
                                    : prev.description
                              }));
                            } else {
                              setFormData(prev => ({ ...prev, category: newCategory }));
                            }
                            setIsCategoryDropdownOpen(false);
                          };

                          const dropdownOptions =
                            txType === 'Income'
                              ? [
                                  ...activeIncomeCategories.map(cat => ({
                                    id: cat.id,
                                    value: cat.name,
                                    label: getCategoryLabel(cat.name),
                                    defaultAmount: Number(cat.defaultAmount) || 0
                                  })),
                                  ...(formData.category && !activeIncomeCategories.some(c => c.name === formData.category)
                                    ? [{
                                        id: 'cat-current-fallback',
                                        value: formData.category,
                                        label: getCategoryLabel(formData.category),
                                        defaultAmount: 0
                                      }]
                                    : [])
                                ]
                              : (CATEGORY_MAP[txType] || []).map(cat => ({
                                  id: cat.value,
                                  value: cat.value,
                                  label: getCategoryLabel(cat.value),
                                  defaultAmount: 0
                                }));

                          const selectedOption = dropdownOptions.find(opt => opt.value === formData.category);

                          return (
                            <>
                              <button
                                type="button"
                                aria-haspopup="listbox"
                                aria-expanded={isCategoryDropdownOpen}
                                onClick={() => setIsCategoryDropdownOpen(prev => !prev)}
                                className={`w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                  isCategoryDropdownOpen
                                    ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white hover:border-slate-300 dark:hover:border-slate-600'
                                }`}
                              >
                                <span className="truncate font-medium">
                                  {selectedOption
                                    ? selectedOption.label
                                    : getCategoryLabel(formData.category || '') || tr('Select category...', 'Dooro qaybta...', 'اختر الفئة...', 'ምድብ ይምረጡ...')}
                                </span>
                                <span className="flex items-center gap-2 shrink-0">
                                  {txType === 'Income' && selectedOption && selectedOption.defaultAmount > 0 && (
                                    <span dir="ltr" className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono font-bold tabular-nums">
                                      {symPrefix}{selectedOption.defaultAmount.toLocaleString()}
                                    </span>
                                  )}
                                  <ChevronDown
                                    size={16}
                                    className={`text-slate-400 transition-transform duration-200 ${isCategoryDropdownOpen ? 'rotate-180 text-indigo-500' : ''}`}
                                  />
                                </span>
                              </button>

                              {isCategoryDropdownOpen && (
                                <div
                                  role="listbox"
                                  className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150"
                                >
                                  <div className="px-3.5 py-2 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    <span>
                                      {txType === 'Income'
                                        ? tr('Select Income Category', 'Dooro Nooca Dakhliga', 'اختر فئة الدخل', 'የገቢ ምድብ ይምረጡ')
                                        : tr('Select Category', 'Dooro Qaybta', 'اختر الفئة', 'ምድብ ይምረጡ')}
                                    </span>
                                    <span className="font-mono">{dropdownOptions.length}</span>
                                  </div>

                                  <div className="max-h-60 overflow-y-auto p-1.5 space-y-1">
                                    {dropdownOptions.map(opt => {
                                      const isSelected = opt.value === formData.category;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          role="option"
                                          aria-selected={isSelected}
                                          onClick={() => handleSelectCategory(opt.value)}
                                          className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                                            isRTL ? 'text-right' : 'text-left'
                                          } ${
                                            isSelected
                                              ? 'bg-indigo-600 text-white shadow-xs'
                                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <span
                                              className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                                                isSelected
                                                  ? 'bg-white/20 text-white'
                                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                              }`}
                                            >
                                              {isSelected ? <Check size={12} /> : <Tag size={11} />}
                                            </span>
                                            <span className="text-xs font-semibold truncate">{opt.label}</span>
                                          </div>

                                          {txType === 'Income' && (
                                            <span
                                              dir="ltr"
                                              className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                                                isSelected
                                                  ? 'bg-white/20 text-white'
                                                  : opt.defaultAmount > 0
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/50'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                              }`}
                                            >
                                              {opt.defaultAmount > 0
                                                ? `${symPrefix}${opt.defaultAmount.toLocaleString()}`
                                                : tr('Open', 'Furan', 'مفتوح', 'ክፍት')}
                                            </span>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('tableDate')} *
                        </label>
                        <input
                          type="date"
                          required
                          value={formData.date || ''}
                          onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('clientOrEntityLabel')}
                        </label>
                        {modalEntityOptions.length > 0 ? (
                          <select
                            value={formData.personId || ''}
                            onChange={e => handleModalEntityChange(e.target.value)}
                            className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="">{t('selectStudentOrStaffPrompt')}</option>
                            {modalEntityOptions.map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={formData.relatedName || ''}
                            onChange={e => setFormData(prev => ({ ...prev, relatedName: e.target.value }))}
                            placeholder={t('externalEntityPlaceholder')}
                            className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('tableDescription')} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.description || ''}
                          onChange={e => {
                            setTxFormError(null);
                            setFormData(prev => ({ ...prev, description: e.target.value }));
                          }}
                          placeholder={tr(
                            'e.g., Cardiology Consultation & Somali-Turkish Dossier Translation',
                            'Tusaale: La-talinta Wadnaha & Turjumaadda Warbixinta Caafimaadka',
                            'مثال: استشارة قلبية وترجمة الملف الطبي',
                            'ለምሳሌ፡ የልብ ህክምና ምክክር እና የሰነድ ትርጉም'
                          )}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Amounts & Medical Invoice Breakdown */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Calculator size={15} />
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr(
                            '2. Billing Amounts & Itemization',
                            '2. Qaddarka Lacagta & Faahfaahinta Khidmadaha',
                            '2. المبالغ المالية وتفصيل الرسوم',
                            '2. የክፍያ መጠኖች እና ዝርዝር'
                          )}
                        </h4>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {financeSettings.currencyCode || 'USD'}
                      </span>
                    </div>

                    {txType === 'Income' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 truncate">
                            {tr('Intake Fee', 'Khidmadda Qaabilaadda', 'رسوم التسجيل', 'የመግቢያ ክፍያ')}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.agencyIntakeFee || ''}
                            onChange={e => handleItemizedFeeChange('agencyIntakeFee', parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 truncate">
                            {tr('Doctor Fee', 'Khidmadda Dhakhtarka', 'رسوم الطبيب', 'የሐኪም ክፍያ')}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.doctorReviewFee || ''}
                            onChange={e => handleItemizedFeeChange('doctorReviewFee', parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 truncate">
                            {tr('Translation Fee', 'Khidmadda Turjumaadda', 'رسوم الترجمة', 'የትርጉም ክፍያ')}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.translationFee || ''}
                            onChange={e => handleItemizedFeeChange('translationFee', parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 truncate">
                            {tr('Admin Overhead', 'Khidmadda Maamulka', 'الرسوم الإدارية', 'የአስተዳደር ክፍያ')}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.adminOverheadFee || ''}
                            onChange={e => handleItemizedFeeChange('adminOverheadFee', parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {txType === 'Income' && (Number(financeSettings.taxRate) || 0) > 0
                            ? tr('Subtotal (Pre-Tax)', 'Wadarta Kahor Canshuurta', 'المجموع قبل الضريبة', 'ከታክስ በፊት ድምር')
                            : t('totalBillAmountLabel')}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={
                            txType === 'Income' && (Number(financeSettings.taxRate) || 0) > 0
                              ? (formData.subtotalAmount || '')
                              : (formData.totalAmount || '')
                          }
                          onChange={e => handleGrossAmountChange(parseFloat(e.target.value) || 0)}
                          placeholder="0"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono font-bold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        {txType === 'Income' && (Number(financeSettings.taxRate) || 0) > 0 && (
                          <p className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
                            +{financeSettings.taxName || 'VAT'} ({financeSettings.taxRate}%): {formatCurrency(Number(formData.taxAmount) || 0)} → {formatCurrency(txTotal)}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                          {t('amountPaidNowLabel')} *
                        </label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={formData.amount || ''}
                          onChange={e => handlePaidAmountChange(parseFloat(e.target.value) || 0)}
                          placeholder="0"
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono font-bold tabular-nums rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('remainingBalanceLabel')}
                        </label>
                        <div className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl border flex items-center text-sm font-mono font-bold tabular-nums ${
                          txBalance > 0
                            ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}>
                          {formatCurrency(txBalance)}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Payment Gateway, Reference & Transaction Preview */}
                  <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <CreditCard size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '3. Payment Gateway, Reference & Ledger Preview',
                          '3. Habka Lacag-Bixinta, Tixraaca & Eegista Macaamilka',
                          '3. بوابة الدفع والمرجع ومعاينة القيد',
                          '3. የክፍያ መንገድ፣ ማጣቀሻ እና ቅድመ እይታ'
                        )}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('paymentMethodLabel')}
                        </label>
                        <select
                          value={formData.paymentMethod || activePaymentGateways[0]?.providerName || 'Cash'}
                          onChange={e => setFormData(prev => ({ ...prev, paymentMethod: e.target.value as Transaction['paymentMethod'] }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {activePaymentGateways.map(gw => (
                            <option key={gw.id} value={gw.providerName}>
                              {getPaymentMethodLabel(gw.providerName)}
                            </option>
                          ))}
                          {formData.paymentMethod && !activePaymentGateways.some(g => g.providerName === formData.paymentMethod) && (
                            <option value={formData.paymentMethod}>{getPaymentMethodLabel(formData.paymentMethod)}</option>
                          )}
                        </select>
                        {(() => {
                          const selGw = activePaymentGateways.find(g => g.providerName === (formData.paymentMethod || activePaymentGateways[0]?.providerName));
                          if (!selGw || !selGw.accountNumber) return null;
                          return (
                            <p dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 truncate">
                              {selGw.accountName}: {selGw.accountNumber}
                            </p>
                          );
                        })()}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {t('paymentReferenceLabel')}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={formData.reference || draftId}
                          onChange={e => setFormData(prev => ({ ...prev, reference: e.target.value }))}
                          placeholder="REC-001"
                          className={`w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isRTL ? 'text-right' : ''}`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                          {tr('Settlement Status', 'Xaaladda Xisaabta', 'حالة التسوية', 'የክፍያ ሁኔታ')}
                        </label>
                        <select
                          value={txStatus}
                          onChange={e => setFormData(prev => ({ ...prev, status: e.target.value as Transaction['status'] }))}
                          className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="Settled">{tr('Settled', 'La Bixiyay', 'مدفوع', 'ተከፍሏል')}</option>
                          <option value="Pending">{tr('Pending Balance', 'Sugitaan', 'معلق', 'በመጠባበቅ ላይ')}</option>
                          <option value="Flagged">{tr('Flagged Review', 'Baaritaan', 'مراجعة', 'ክትትል')}</option>
                        </select>
                      </div>
                    </div>

                    {/* Transaction View Preview Strip */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="block text-[11px] text-slate-400">{tr('Reference', 'Tixraaca', 'المرجع', 'ማጣቀሻ')}</span>
                        <span dir="ltr" className="font-mono font-semibold text-slate-800 dark:text-slate-200">{txRefPreview}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-400">{tr('Total Bill', 'Wadarta Biilka', 'إجمالي الفاتورة', 'ጠቅላላ ክፍያ')}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">{formatCurrency(txTotal)}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-400">{tr('Paid Now', 'Hadda La Bixiyay', 'المدفوع الآن', 'አሁን የተከፈለ')}</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{formatCurrency(txPaid)}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-400">{tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}</span>
                        <span className={`font-semibold ${txStatus === 'Settled' ? 'text-emerald-600 dark:text-emerald-400' : txStatus === 'Pending' ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {txStatus}
                        </span>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Sticky Footer */}
                <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={closePaymentModal}
                    className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {t('cancelBtn')}
                  </button>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSaveTransaction(true)}
                      className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Printer size={15} />
                      <span>{t('recordAndGenerateReceiptBtn')}</span>
                    </button>
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 size={15} />
                      <span>{t('recordTransactionBtn')}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })(), document.body)}

      {/* TRANSACTION VIEW SECTION / DOSSIER MODAL (Portaled over Header & Sidebar) */}
      {viewingTransaction && typeof document !== 'undefined' && createPortal((() => {
        const tx = viewingTransaction;
        const isIncome = tx.type === 'Income';
        const txTotal = Number(tx.totalAmount ?? tx.amount) || 0;
        const txPaid = Number(tx.amount) || 0;
        const txBalance = Math.max(0, Number(tx.balance ?? (txTotal - txPaid)) || 0);
        const linkedPerson = allPeople.find(p => p.id === tx.personId);
        const hasItemizedFees =
          (Number(tx.agencyIntakeFee) || 0) > 0 ||
          (Number(tx.doctorReviewFee) || 0) > 0 ||
          (Number(tx.translationFee) || 0) > 0 ||
          (Number(tx.adminOverheadFee) || 0) > 0;
        const txStatus = tx.status || 'Settled';

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6"
            onClick={() => setViewingTransaction(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="transaction-view-modal-title"
              className={`bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[94dvh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden ${isRTL ? 'text-right' : 'text-left'}`}
              onClick={e => e.stopPropagation()}
            >
              {/* Sticky Executive Header */}
              <div className="shrink-0 bg-slate-900 text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-white/15 flex items-center justify-center shrink-0 shadow-md ${
                    isIncome ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                  }`}>
                    {isIncome ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-300">
                      <span dir="ltr" className="font-mono font-semibold text-indigo-300 tabular-nums">
                        {tx.reference || tx.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getTypeLabel(tx.type)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={
                        txStatus === 'Settled' ? 'text-emerald-300 font-semibold' :
                        txStatus === 'Pending' ? 'text-amber-300 font-semibold' :
                        'text-rose-300 font-semibold'
                      }>
                        {txStatus}
                      </span>
                    </div>
                    <h3
                      id="transaction-view-modal-title"
                      className="text-base sm:text-xl font-bold text-white tracking-tight truncate mt-0.5"
                    >
                      {tr('Transaction View & Receipt Summary', 'Faahfaahinta Macaamilka & Rasiidhka', 'عرض تفاصيل المعاملة والإيصال', 'የግብይት ዝርዝር እና ደረሰኝ')}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {tx.relatedName || tr('External Entity', 'Hay\'ad Dibadda ah', 'جهة خارجية', 'ውጫዊ አካል')}
                      {' · '}
                      <span dir="ltr" className="font-mono">{tx.date}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setViewingTransaction(null)}
                  aria-label={tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable Transaction View Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70 dark:bg-slate-950/40">
                {/* Section 1: Financial Summary & Ledger Metadata */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Receipt size={15} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tr(
                          '1. Financial Summary & Settlement',
                          '1. Xogta Lacag-Bixinta & Xisaab-Xirka',
                          '1. الملخص المالي وحالة التسوية',
                          '1. የፋይናንስ ማጠቃለያ'
                        )}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tx.reference || tx.id);
                        setCopiedTxId(tx.id);
                        setTimeout(() => setCopiedTxId(null), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                    >
                      {copiedTxId === tx.id ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                      <span dir="ltr">{tx.id}</span>
                    </button>
                  </div>

                  {/* Three-Metric Summary Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('totalBillAmountLabel')}
                      </span>
                      <span className="text-xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(txTotal)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('amountPaidNowLabel')}
                      </span>
                      <span className={`text-xl font-mono font-bold tabular-nums ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {formatCurrency(txPaid, isIncome ? '+' : '-')}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('remainingBalanceLabel')}
                      </span>
                      <span className={`text-xl font-mono font-bold tabular-nums ${txBalance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-700 dark:text-slate-300'}`}>
                        {formatCurrency(txBalance)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('tableDate')}
                      </span>
                      <span dir="ltr" className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {tx.date}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('categoryLabel')}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {getCategoryLabel(tx.category)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('paymentMethodLabel')}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {getPaymentMethodLabel(tx.paymentMethod || 'Cash')}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {tr('Classification', 'Qaybta Xisaabta', 'التصنيف المحاسبي', 'የሂሳብ ምድብ')}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {tx.accountingClassification || (isIncome ? 'Accounts Receivable' : tx.type === 'Payroll' ? 'Payroll Payable' : 'Accounts Payable')}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Section 2: Counterparty Profile & Description / Itemized Breakdown */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <FileText size={15} />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {tr(
                        '2. Counterparty Dossier & Fee Breakdown',
                        '2. Faahfaahinta Qofka & Khidmadaha',
                        '2. تفاصيل الطرف والرسوم المفصلة',
                        '2. የተሳታፊ መረጃ እና የክፍያ ዝርዝር'
                      )}
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('clientOrEntityLabel')}
                      </span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {tx.relatedName || linkedPerson?.name || tr('External Entity', 'Hay\'ad Dibadda ah', 'جهة خارجية', 'ውጫዊ አካል')}
                      </p>
                      {linkedPerson && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {linkedPerson.roleCategory} · {linkedPerson.code}
                        </p>
                      )}
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        {t('tableDescription')}
                      </span>
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                        {tx.description}
                      </p>
                    </div>
                  </div>

                  {((hasItemizedFees) || (Number(tx.taxAmount) > 0)) && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        {tr('Itemized Medical Invoice & Tax Breakdown', 'Kala-qaadka Khidmadaha & Canshuurta', 'تفصيل بنود الفاتورة والضريبة', 'የህክምና ደረሰኝ እና ታክስ ዝርዝር')}
                      </span>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {Number(tx.agencyIntakeFee) > 0 && (
                          <div className="py-2 flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">{tr('Agency Intake Fee', 'Khidmadda Qaabilaadda', 'رسوم التسجيل', 'የመግቢያ ክፍያ')}</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{formatCurrency(Number(tx.agencyIntakeFee))}</span>
                          </div>
                        )}
                        {Number(tx.doctorReviewFee) > 0 && (
                          <div className="py-2 flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">{tr('Doctor Review / Consultation Fee', 'Khidmadda Dhakhtarka', 'رسوم استشارة الطبيب', 'የሐኪም ምክክር ክፍያ')}</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{formatCurrency(Number(tx.doctorReviewFee))}</span>
                          </div>
                        )}
                        {Number(tx.translationFee) > 0 && (
                          <div className="py-2 flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">{tr('Medical Translation Fee', 'Khidmadda Turjumaadda', 'رسوم الترجمة الطبية', 'የትርጉም ክፍያ')}</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{formatCurrency(Number(tx.translationFee))}</span>
                          </div>
                        )}
                        {Number(tx.adminOverheadFee) > 0 && (
                          <div className="py-2 flex items-center justify-between">
                            <span className="text-slate-600 dark:text-slate-300">{tr('Administrative Overhead', 'Khidmadda Maamulka', 'المصاريف الإدارية', 'የአስተዳደር ክፍያ')}</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{formatCurrency(Number(tx.adminOverheadFee))}</span>
                          </div>
                        )}
                        {Number(tx.taxAmount) > 0 && (
                          <div className="py-2 flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                            <span>
                              {tx.taxNameApplied || financeSettings.taxName || 'VAT'} ({tx.taxRateApplied ?? financeSettings.taxRate}%)
                            </span>
                            <span className="font-mono font-semibold tabular-nums">{formatCurrency(Number(tx.taxAmount))}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* Sticky Footer */}
              <div className="shrink-0 bg-white dark:bg-slate-900 px-5 py-3.5 sm:px-7 sm:py-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => openFinanceDeletionAudit(tx)}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-900/60 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>
                    {pendingFinanceDeleteIds.has(tx.id)
                      ? tr('Pending Delete Audit', 'Sugaya Tirtir (Audit)', 'بانتظار موافقة الحذف', 'ስረዛ በመጠባበቅ ላይ')
                      : tr('Request Deletion', 'Codso Tirtir', 'طلب الحذف', 'መሰረዝ ጠይቅ')}
                  </span>
                </button>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setViewingTransaction(null)}
                    className="flex-1 sm:flex-initial min-h-[40px] px-5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {tr('Close', 'Xir', 'إغلاق', 'ዝጋ')}
                  </button>
                  <button
                    type="button"
                    onClick={() => generateTransactionReceipt(tx)}
                    className="flex-1 sm:flex-initial min-h-[40px] px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer size={14} />
                    <span>{tr('Download PDF Receipt', 'Soo Degso Rasiidh PDF', 'طباعة الإيصال PDF', 'PDF ደረሰኝ አውርድ')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* Confirm Period Closure Modal */}
      <Modal
        isOpen={isClosingModalOpen}
        onClose={() => setIsClosingModalOpen(false)}
        title={t('confirmClosePeriodTitle')}
      >
        <div className="space-y-6 pt-2" dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-start gap-4">
            <AlertCircle size={24} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800 dark:text-amber-200 leading-relaxed font-medium">
              {t('confirmClosePeriodDesc')}
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-slate-900/60 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-gray-500">{t('periodDesignation')}:</span>
              <span className="font-black text-gray-900 dark:text-white">{closingName}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-gray-500">{t('cycleStart')} — {t('cycleEnd')}:</span>
              <span className="font-mono font-bold text-gray-700 dark:text-gray-300" dir="ltr">{closingStartDate} → {closingEndDate}</span>
            </div>
            <div className="flex justify-between items-center text-sm border-t border-gray-200 dark:border-slate-700 pt-2">
              <span className="font-bold text-emerald-600">{t('inflowMetric')}:</span>
              <span className="font-black text-emerald-600 tabular-nums">{formatCurrency(closingStats.income)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="font-bold text-rose-600">{t('outflowMetric')}:</span>
              <span className="font-black text-rose-600 tabular-nums">{formatCurrency(closingStats.expense)}</span>
            </div>
            <div className="flex justify-between items-center text-base border-t border-gray-200 dark:border-slate-700 pt-2 font-black">
              <span className="text-indigo-600">{t('netMetric')}:</span>
              <span className="tabular-nums">{formatCurrency(closingStats.net)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsClosingModalOpen(false)}
              className="h-12 px-6 rounded-xl font-bold"
            >
              {t('cancelBtn')}
            </Button>
            <Button
              type="button"
              onClick={handleConfirmClose}
              className="h-12 px-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black shadow-lg shadow-indigo-600/20 flex items-center gap-2"
            >
              <Lock size={16} />
              <span>{t('confirmCloseBtn')}</span>
            </Button>
          </div>
        </div>
      </Modal>

      <DeletionAuditModal
        target={deleteAuditTarget}
        onClose={() => setDeleteAuditTarget(null)}
        onSubmitted={submitted => {
          if (viewingTransaction && viewingTransaction.id === submitted.entityId) {
            setViewingTransaction(null);
          }
        }}
      />
    </div>
  );
};
