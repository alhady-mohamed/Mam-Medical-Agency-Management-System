import React, { useMemo, useState } from 'react';
import { useData } from '../services/dataService';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FlaskConical,
  HeartPulse,
  Languages,
  NotebookPen,
  Pin,
  ShieldAlert,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type DashboardTargetView =
  | 'dashboard'
  | 'notes'
  | 'patients'
  | 'appointments'
  | 'doctors-translators'
  | 'hospitals'
  | 'finance'
  | 'settings'
  | 'management'
  | 'notifications'
  | 'hr';

interface DashboardProps {
  onNavigate?: (view: DashboardTargetView) => void;
}

const CHART_COLORS = ['#2563eb', '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e'];

const getTodayIso = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const {
    patients,
    doctors,
    translators,
    hospitals,
    appointments,
    diagnosticReports,
    transactions,
    notes,
    auditLogs,
    currentUser,
    userProfile,
    canAccessPage,
    canAccessTab,
    t,
    theme,
    financeSettings,
  } = useData();

  const currSym = financeSettings?.currencySymbol || '$';
  const lang = theme.language || 'en';
  const isRTL = lang === 'ar';
  const isSo = lang === 'so';
  const isAm = lang === 'am';
  const primaryColor = theme.primaryColor || '#1e40af';

  const tr = (en: string, so: string, ar: string, am: string) => {
    if (isSo) return so;
    if (isRTL) return ar;
    if (isAm) return am;
    return en;
  };

  const [caseBreakdownMode, setCaseBreakdownMode] = useState<'status' | 'specialty'>('status');
  const [queueTab, setQueueTab] = useState<'schedule' | 'triage'>('schedule');
  const [sideTab, setSideTab] = useState<'notes' | 'audit'>('notes');

  if (!canAccessTab('dashboard', 'Summary')) {
    return (
      <div className="h-full flex items-center justify-center opacity-50 text-center flex-col gap-4 py-24">
        <div className="p-6 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-3xl border border-rose-200 dark:border-rose-900/40">
          <ShieldAlert size={52} />
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          {t('restrictedSummaryNode')}
        </h3>
      </div>
    );
  }

  const todayIso = getTodayIso();
  const currentUserId = currentUser?.id || currentUser?.username || 'current-user';
  const displayName = currentUser?.fullName || userProfile?.name || tr('Clinical Team', 'Kooxda Caafimaadka', 'الفريق الطبي', 'የህክምና ቡድን');

  const navigateIfAllowed = (target: DashboardTargetView) => {
    if (!onNavigate) return;
    if (target !== 'settings' && target !== 'notifications' && !canAccessPage(target)) return;
    onNavigate(target);
  };

  const canGoPatients = canAccessPage('patients') && Boolean(onNavigate);
  const canGoAppointments = canAccessPage('appointments') && Boolean(onNavigate);
  const canGoDoctors = canAccessPage('doctors-translators') && Boolean(onNavigate);
  const canGoFinance = canAccessPage('finance') && Boolean(onNavigate);
  const canGoNotes = canAccessPage('notes') && Boolean(onNavigate);
  const canGoManagement = canAccessPage('management') && Boolean(onNavigate);

  // 1. Live Operational Metrics
  const patientMetrics = useMemo(() => {
    const pendingTriage = patients.filter((p) => p.caseStatus === 'Pending Triage').length;
    const activeCare = patients.filter((p) =>
      ['Assigned', 'In Translation', 'Under Medical Review', 'Consultation Scheduled'].includes(p.caseStatus)
    ).length;
    const completed = patients.filter((p) => p.caseStatus === 'Completed').length;
    const urgentCount = patients.filter(
      (p) => (p.triagePriority || p.priority) === 'Urgent' || (p.triagePriority || p.priority) === 'Emergency'
    ).length;
    return { pendingTriage, activeCare, completed, urgentCount };
  }, [patients]);

  const appointmentMetrics = useMemo(() => {
    const todayCount = appointments.filter((a) => a.date === todayIso && a.status !== 'Cancelled').length;
    const activeCount = appointments.filter((a) =>
      ['Scheduled', 'Checked-In', 'In Consultation', 'In Treatment / Surgery'].includes(a.status)
    ).length;
    const completedCount = appointments.filter((a) => a.status === 'Completed').length;
    return { todayCount, activeCount, completedCount };
  }, [appointments, todayIso]);

  const criticalReportsCount = useMemo(
    () => diagnosticReports.filter((r) => r.status === 'Critical Alert').length,
    [diagnosticReports]
  );

  // 2. Real Live Monthly Financial Flow (last 6 calendar months from actual transactions)
  const financialTrend = useMemo(() => {
    const activeTx = transactions.filter((tx) => !tx.isArchived);
    const months: Array<{ key: string; name: string; income: number; payouts: number }> = [];
    const now = new Date();
    const locale = isRTL ? 'ar' : isSo ? 'so' : isAm ? 'am' : 'en-US';

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const ym = `${y}-${m}`;
      let label = '';
      try {
        label = d.toLocaleDateString(locale, { month: 'short' });
      } catch {
        label = ym;
      }
      months.push({ key: ym, name: label, income: 0, payouts: 0 });
    }

    let totalIncome = 0;
    let totalOutflow = 0;
    let settledCount = 0;

    activeTx.forEach((tx) => {
      const amt = Number(tx.amount || 0);
      if (!Number.isFinite(amt) || amt <= 0) return;
      if (tx.status === 'Settled' || !tx.status) settledCount++;

      const ym = (tx.date || '').slice(0, 7);
      const bucket = months.find((m) => m.key === ym);

      if (tx.type === 'Income') {
        totalIncome += amt;
        if (bucket) bucket.income += amt;
      } else if (tx.type === 'Expense' || tx.type === 'Payroll') {
        totalOutflow += amt;
        if (bucket) bucket.payouts += amt;
      }
    });

    const latestBucket = months[months.length - 1];
    const netBalance = totalIncome - totalOutflow;

    return {
      series: months,
      totalIncome,
      totalOutflow,
      netBalance,
      settledCount,
      latestIncome: latestBucket?.income || 0,
      hasData: activeTx.length > 0,
    };
  }, [transactions, isRTL, isSo, isAm]);

  // 3. Live Case Pipeline Status & Specialty Breakdown
  const statusChartData = useMemo(() => {
    const stages = [
      { key: 'Pending Triage', label: tr('Pending', 'Sugaya', 'انتظار', 'በመጠባበቅ'), color: '#f59e0b' },
      { key: 'Assigned', label: tr('Assigned', 'La Xilay', 'معين', 'ተመድቧል'), color: '#0ea5e9' },
      { key: 'In Translation', label: tr('Translation', 'Turjumaan', 'ترجمة', 'ትርጉም'), color: '#6366f1' },
      { key: 'Under Medical Review', label: tr('Review', 'Baadhis', 'مراجعة', 'ግምገማ'), color: '#2563eb' },
      { key: 'Consultation Scheduled', label: tr('Scheduled', 'Ballansan', 'مجدول', 'ቀጠሮ'), color: '#8b5cf6' },
      { key: 'Completed', label: tr('Completed', 'Dhammaaday', 'مكتمل', 'ተጠናቋል'), color: '#10b981' },
    ];
    const total = patients.length;
    return stages.map((st) => {
      const count = patients.filter((p) => p.caseStatus === st.key).length;
      return {
        name: st.label,
        count,
        color: st.color,
        share: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });
  }, [patients, lang]);

  const specialtyChartData = useMemo(() => {
    const map = new Map<string, number>();
    patients.forEach((p) => {
      const sp = (p.requiredSpecialty || p.specialtyRequired || '').trim();
      if (!sp) return;
      map.set(sp, (map.get(sp) || 0) + 1);
    });
    if (map.size === 0) {
      appointments.forEach((a) => {
        const sp = (a.specialty || '').trim();
        if (!sp) return;
        map.set(sp, (map.get(sp) || 0) + 1);
      });
    }
    const entries = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    return entries.map(([name, count], idx) => ({
      name,
      count,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      share: total > 0 ? Math.round((count / total) * 100) : 0,
    }));
  }, [patients, appointments]);

  const activeChartData = caseBreakdownMode === 'status' ? statusChartData : specialtyChartData;

  // 4. Upcoming Appointments & Triage Queue
  const upcomingAppointments = useMemo(() => {
    return appointments
      .filter((a) => a.status !== 'Completed' && a.status !== 'Cancelled')
      .sort((a, b) => `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`))
      .slice(0, 6);
  }, [appointments]);

  const triageQueue = useMemo(() => {
    const rank = (p: string | undefined) =>
      p === 'Emergency' ? 0 : p === 'Urgent' ? 1 : 2;
    return patients
      .filter((p) => p.caseStatus !== 'Completed' && p.caseStatus !== 'Archived')
      .sort((a, b) => rank(a.triagePriority || a.priority) - rank(b.triagePriority || b.priority))
      .slice(0, 6);
  }, [patients]);

  // 5. Personal + Team Reminders & Notes (Privacy-scoped)
  const myActiveNotes = useMemo(() => {
    return notes
      .filter((n) => (n.userId === currentUserId || n.visibility === 'Team') && !n.isCompleted)
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        if (a.reminderDate && b.reminderDate && a.reminderDate !== b.reminderDate) {
          return a.reminderDate.localeCompare(b.reminderDate);
        }
        if (a.reminderDate && !b.reminderDate) return -1;
        if (!a.reminderDate && b.reminderDate) return 1;
        return (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt);
      })
      .slice(0, 5);
  }, [notes, currentUserId]);

  const recentActivities = useMemo(() => {
    return [...auditLogs]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 6);
  }, [auditLogs]);

  const getAppointmentStatusStyle = (status: string) => {
    switch (status) {
      case 'In Consultation':
      case 'In Treatment / Surgery':
        return 'text-blue-600 dark:text-blue-400';
      case 'Checked-In':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'Post-Procedure Recovery':
        return 'text-indigo-600 dark:text-indigo-400';
      default:
        return 'text-slate-600 dark:text-slate-300';
    }
  };

  const getActionTextColor = (action: string) => {
    switch (action) {
      case 'CREATE':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'UPDATE':
        return 'text-blue-600 dark:text-blue-400';
      case 'DELETE':
        return 'text-rose-600 dark:text-rose-400';
      case 'SECURITY_EVENT':
        return 'text-amber-600 dark:text-amber-400';
      default:
        return 'text-slate-600 dark:text-slate-300';
    }
  };

  const formattedHeaderDate = useMemo(() => {
    const locale = isRTL ? 'ar' : isSo ? 'so' : isAm ? 'am' : 'en-US';
    try {
      return new Date().toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return todayIso;
    }
  }, [isRTL, isSo, isAm, todayIso]);

  return (
    <div className="max-w-[1440px] mx-auto w-full space-y-5 sm:space-y-6 pb-8" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Section 1: System Executive Header Banner */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
            <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0 border border-blue-500/15 mt-0.5 sm:mt-0">
              <HeartPulse size={22} className="sm:w-7 sm:h-7" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1">
                <span>
                  {tr(
                    'Executive Care Overview',
                    'Guudmarka Hawlaha Caafimaadka',
                    'نظرة عامة على العمليات السريرية',
                    'የህክምና ስራዎች አጠቃላይ እይታ'
                  )}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                  {formattedHeaderDate}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-600 dark:text-slate-300 font-semibold truncate max-w-[200px]">
                  {displayName}
                </span>
              </p>

              <h1 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
                {tr(
                  'Clinical Care & Referral Hub',
                  'Xarunta Daryeelka & Isku-xirka Caafimaadka',
                  'مركز الرعاية والتنسيق الطبي',
                  'የህክምና እና ሪፈራል ማስተባበሪያ'
                )}
              </h1>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
                {tr(
                  'Unified oversight of patient referrals, specialist consultations, bilingual interpretation, hospital partners, and clinical finance.',
                  'Kormeerka guud ee diiwaanka bukaannada, ballamaha dhakhaatiirta, turjubaannada, isbitaallada, iyo maaliyadda caafimaadka.',
                  'إشراف موحد على إحالات المرضى، مواعيد الأطباء الاستشاريين، الترجمة الطبية، المستشفيات، والإدارة المالية.',
                  'የታካሚ ሪፈራሎች፣ የስፔሻሊስት ቀጠሮዎች፣ የህክምና ትርጉም፣ አጋር ሆስፒታሎች እና የፋይናንስ አስተዳደር የተቀናጀ መቆጣጠሪያ።'
                )}
              </p>

              {/* Quick Module Navigation Shortcuts (RBAC Scoped) */}
              {(canGoPatients || canGoAppointments || canGoNotes) && (
                <div className="flex flex-wrap items-center gap-2 pt-3">
                  {canGoPatients && (
                    <button
                      type="button"
                      onClick={() => navigateIfAllowed('patients')}
                      style={{ backgroundColor: primaryColor }}
                      className="h-9 px-3.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                    >
                      <Users size={14} />
                      <span>{tr('Patient Registry', 'Diiwaanka Bukaannada', 'سجل المرضى', 'የታካሚዎች መዝገብ')}</span>
                    </button>
                  )}
                  {canGoAppointments && (
                    <button
                      type="button"
                      onClick={() => navigateIfAllowed('appointments')}
                      className="h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Calendar size={14} />
                      <span>{tr('Appointments', 'Ballamaha', 'المواعيد', 'ቀጠሮዎች')}</span>
                    </button>
                  )}
                  {canGoNotes && (
                    <button
                      type="button"
                      onClick={() => navigateIfAllowed('notes')}
                      className="h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <NotebookPen size={14} />
                      <span>{tr('Notes & Reminders', 'Xusuus-qor & Xasuusin', 'الملاحظات والتذكيرات', 'ማስታወሻዎች')}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <HeaderBannerImage
            badgeText={tr('Specialist Board', 'Golaha Dhakhaatiirta', 'الهيئة الاستشارية', 'የስፔሻሊስት ቦርድ')}
          />
        </div>
      </div>

      {/* Section 2: Single-Elevation 4-Metric KPI Summary Strip */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          {/* KPI 1: Patients */}
          <button
            type="button"
            disabled={!canGoPatients}
            onClick={() => navigateIfAllowed('patients')}
            className={`p-4 sm:p-5 text-start transition-colors flex flex-col justify-between ${
              canGoPatients
                ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 cursor-pointer'
                : 'cursor-default'
            }`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {tr('Registered Patients', 'Bukaannada Diiwaangashan', 'المرضى المسجلون', 'የተመዘገቡ ታካሚዎች')}
              </span>
              <Users size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 w-full">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {patients.length}
              </span>
              {canGoPatients && (
                <ArrowUpRight size={15} className="text-slate-400 shrink-0" />
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="text-blue-600 dark:text-blue-400 font-semibold">
                {patientMetrics.activeCare} {tr('active', 'firfircoon', 'نشط', 'ንቁ')}
              </span>
              <span aria-hidden="true">·</span>
              <span className={patientMetrics.pendingTriage > 0 ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''}>
                {patientMetrics.pendingTriage} {tr('pending triage', 'sugaya', 'انتظار', 'በመጠባበቅ')}
              </span>
            </div>
          </button>

          {/* KPI 2: Medical Network */}
          <button
            type="button"
            disabled={!canGoDoctors}
            onClick={() => navigateIfAllowed('doctors-translators')}
            className={`p-4 sm:p-5 text-start transition-colors flex flex-col justify-between ${
              canGoDoctors
                ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 cursor-pointer'
                : 'cursor-default'
            }`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {tr('Clinical Network', 'Shabakadda Caafimaadka', 'الشبكة الطبية', 'የህክምና አውታር')}
              </span>
              <Stethoscope size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 w-full">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {doctors.length}
              </span>
              {canGoDoctors && (
                <ArrowUpRight size={15} className="text-slate-400 shrink-0" />
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Languages size={11} className="text-slate-400" />
                {translators.length} {tr('interpreters', 'turjubaan', 'مترجم', 'ተርጓሚ')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Building2 size={11} className="text-slate-400" />
                {hospitals.length} {tr('hospitals', 'isbitaal', 'مستشفى', 'ሆስፒታል')}
              </span>
            </div>
          </button>

          {/* KPI 3: Consultations & Labs */}
          <button
            type="button"
            disabled={!canGoAppointments}
            onClick={() => navigateIfAllowed('appointments')}
            className={`p-4 sm:p-5 text-start transition-colors flex flex-col justify-between ${
              canGoAppointments
                ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 cursor-pointer'
                : 'cursor-default'
            }`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {tr('Appointments & Labs', 'Ballamaha & Shaybaarka', 'المواعيد والفحوصات', 'ቀጠሮዎች እና ምርመራ')}
              </span>
              <Calendar size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 w-full">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {appointments.length}
              </span>
              {canGoAppointments && (
                <ArrowUpRight size={15} className="text-slate-400 shrink-0" />
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                {appointmentMetrics.todayCount} {tr('today', 'maanta', 'اليوم', 'ዛሬ')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {diagnosticReports.length} {tr('labs', 'shaybaar', 'فحص', 'ምርመራ')}
              </span>
              {criticalReportsCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                    {criticalReportsCount} {tr('critical', 'degdeg', 'حرج', 'አስቸኳይ')}
                  </span>
                </>
              )}
            </div>
          </button>

          {/* KPI 4: Financial Ledger */}
          <button
            type="button"
            disabled={!canGoFinance}
            onClick={() => navigateIfAllowed('finance')}
            className={`p-4 sm:p-5 text-start transition-colors flex flex-col justify-between ${
              canGoFinance
                ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 cursor-pointer'
                : 'cursor-default'
            }`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {tr('Financial Revenue', 'Dakhliga Maaliyadda', 'الإيرادات المالية', 'የፋይናንስ ገቢ')}
              </span>
              <DollarSign size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 w-full">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {currSym}{financialTrend.totalIncome.toLocaleString()}
              </span>
              {canGoFinance && (
                <ArrowUpRight size={15} className="text-slate-400 shrink-0" />
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {currSym}{financialTrend.totalOutflow.toLocaleString()} {tr('payouts', 'bixinta', 'مصروفات', 'ክፍያዎች')}
              </span>
              <span aria-hidden="true">·</span>
              <span className={financialTrend.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                {tr('Net', 'Safi', 'الصافي', 'ተጣራ')}: {currSym}{financialTrend.netBalance.toLocaleString()}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Section 3: Analytics Visualizers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        {/* Card A: Financial Flow Overview */}
        <section className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col h-[390px] sm:h-[430px]">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {tr('Financial Flow · Last 6 Months', 'Socodka Maaliyadda · 6-dii Bilood', 'التدفق المالي · آخر 6 أشهر', 'የፋይናንስ ፍሰት · የ6 ወር')}
              </p>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate mt-0.5">
                {tr('Revenue vs Clinician Payouts', 'Dakhliga & Bixinta Adeegyada', 'الإيرادات مقابل المدفوعات', 'ገቢ እና የሐኪም ክፍያዎች')}
              </h2>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: primaryColor }} />
                <span>{tr('Income', 'Dakhli', 'دخل', 'ገቢ')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span>{tr('Payouts', 'Bixin', 'مدفوعات', 'ክፍያ')}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800 text-xs tabular-nums">
            <div>
              <span className="text-slate-400 dark:text-slate-500 font-medium">{tr('Collected', 'La Ururiyay', 'المحصل', 'የተሰበሰበ')}: </span>
              <strong className="text-slate-900 dark:text-white font-black">{currSym}{financialTrend.totalIncome.toLocaleString()}</strong>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 font-medium">{tr('Outflow', 'Baxay', 'المنصرف', 'ወጪ')}: </span>
              <strong className="text-slate-900 dark:text-white font-black">{currSym}{financialTrend.totalOutflow.toLocaleString()}</strong>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 font-medium">{tr('This Month', 'Bishan', 'هذا الشهر', 'ይህ ወር')}: </span>
              <strong className="text-blue-600 dark:text-blue-400 font-black">{currSym}{financialTrend.latestIncome.toLocaleString()}</strong>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            {financialTrend.hasData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financialTrend.series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashIncomeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={primaryColor} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={primaryColor} stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="dashPayoutFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.18} />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                    dy={8}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      v >= 1000 ? `${currSym}${(v / 1000).toFixed(1).replace(/\.0$/, '')}k` : `${currSym}${v}`
                    }
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    cursor={{ stroke: primaryColor, strokeWidth: 1.5, strokeDasharray: '4 4' }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      return (
                        <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-white min-w-[165px]">
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5 border-b border-slate-700/70 pb-1">
                            {label}
                          </p>
                          <div className="space-y-1">
                            {payload.map((entry: any) => (
                              <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs font-bold">
                                <span className="flex items-center gap-1.5 text-slate-300">
                                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                  {entry.dataKey === 'income'
                                    ? tr('Income', 'Dakhli', 'الإيرادات', 'ገቢ')
                                    : tr('Payouts', 'Bixinta', 'المدفوعات', 'ክፍያ')}
                                </span>
                                <span className="font-black text-white tabular-nums">
                                  {currSym}{Number(entry.value).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    stroke={primaryColor}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#dashIncomeFill)"
                    activeDot={{ r: 5, strokeWidth: 2, stroke: '#ffffff', fill: primaryColor }}
                  />
                  <Area
                    type="monotone"
                    dataKey="payouts"
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    fillOpacity={1}
                    fill="url(#dashPayoutFill)"
                    activeDot={{ r: 4, strokeWidth: 2, stroke: '#ffffff', fill: '#10b981' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4">
                <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400">
                  <DollarSign size={20} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {tr('No financial records yet', 'Weli diiwaan maaliyadeed ma jiro', 'لا توجد معاملات مالية بعد', 'ገና ምንም የፋይናንስ መዝገብ የለም')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                    {tr(
                      'Recorded invoices, receipts, and clinician payouts will appear here.',
                      'Biilasha, dakhliga, iyo mushaharka dhakhaatiirta ayaa halkan ka soo muuqan doona.',
                      'ستظهر الفواتير والمدفوعات المسجلة هنا تلقائياً.',
                      'የተመዘገቡ ደረሰኞች እና ክፍያዎች እዚህ ይታያሉ።'
                    )}
                  </p>
                </div>
                {canGoFinance && (
                  <button
                    type="button"
                    onClick={() => navigateIfAllowed('finance')}
                    className="h-9 px-3.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <span>{tr('Open Finance', 'Fur Maaliyadda', 'فتح المالية', 'ፋይናንስ ክፈት')}</span>
                    <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Card B: Case Pipeline & Specialty Distribution */}
        <section className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col h-[390px] sm:h-[430px]">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {tr('Case Breakdown', 'Falanqaynta Kiisaska', 'توزيع الحالات', 'የታካሚ ጉዳዮች')}
              </p>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate mt-0.5">
                {caseBreakdownMode === 'status'
                  ? tr('Referral Pipeline by Stage', 'Heerarka Daryeelka Bukaannada', 'مراحل مسار الإحالات', 'የህክምና ሂደት ደረጃዎች')
                  : tr('Active Cases by Specialty', 'Takhasusyada Caafimaadka', 'الحالات حسب التخصص الطبي', 'ጉዳዮች በህክምና ስፔሻሊቲ')}
              </h2>
            </div>

            {/* Segmented Mode Toggle */}
            <div
              role="group"
              aria-label={tr('Chart grouping', 'Habka qaybinta', 'تجميع الرسم', 'የግራፍ ምድብ')}
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shrink-0"
            >
              <button
                type="button"
                aria-pressed={caseBreakdownMode === 'status'}
                onClick={() => setCaseBreakdownMode('status')}
                className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  caseBreakdownMode === 'status'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}
              </button>
              <button
                type="button"
                aria-pressed={caseBreakdownMode === 'specialty'}
                onClick={() => setCaseBreakdownMode('specialty')}
                className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  caseBreakdownMode === 'specialty'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tr('Specialty', 'Takhasus', 'التخصص', 'ስፔሻሊቲ')}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800 text-xs tabular-nums">
            <div>
              <span className="text-slate-400 dark:text-slate-500 font-medium">{tr('Total Cases', 'Wadarta', 'إجمالي الحالات', 'ጠቅላላ')}: </span>
              <strong className="text-slate-900 dark:text-white font-black">{patients.length}</strong>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 font-medium">{tr('Completed', 'Dhammaaday', 'مكتمل', 'ተጠናቋል')}: </span>
              <strong className="text-emerald-600 dark:text-emerald-400 font-black">{patientMetrics.completed}</strong>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 font-medium">{tr('Urgent / Priority', 'Degdeg ah', 'عاجل', 'አስቸኳይ')}: </span>
              <strong className={patientMetrics.urgentCount > 0 ? 'text-rose-600 dark:text-rose-400 font-black' : 'text-slate-900 dark:text-white font-black'}>
                {patientMetrics.urgentCount}
              </strong>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            {activeChartData.length > 0 && activeChartData.some((d) => d.count > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeChartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.18} />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                    dy={8}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#94a3b8', fillOpacity: 0.08, radius: 10 }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0].payload;
                      return (
                        <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-white min-w-[155px]">
                          <div className="flex items-center gap-2 mb-1.5 pb-1 border-b border-slate-700/70">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="text-xs font-black tracking-tight">{item.name}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-xs">
                            <span className="text-slate-300 font-semibold">{tr('Cases', 'Kiis', 'الحالات', 'ጉዳዮች')}</span>
                            <span className="font-black text-white tabular-nums">{item.count}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-xs mt-1">
                            <span className="text-slate-300 font-semibold">{tr('Share', 'Saamiga', 'النسبة', 'ድርሻ')}</span>
                            <span className="font-black text-emerald-400 tabular-nums">{item.share}%</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 3, 3]} maxBarSize={44}>
                    {activeChartData.map((entry, idx) => (
                      <Cell key={`bar-${idx}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4">
                <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400">
                  <Activity size={20} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {tr('No patient cases recorded yet', 'Weli kiis bukaan ah lama diiwaangelin', 'لا توجد حالات مرضى مسجلة بعد', 'ገና የተመዘገቡ ታካሚዎች የሉም')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                    {tr(
                      'Register a patient case to track triage status and medical specialty demand.',
                      'Diiwaangeli bukaan si aad ula socoto xaaladda iyo baahida takhasuska.',
                      'سجّل حالة مريض لمتابعة مراحل الفرز والتخصصات المطلوبة.',
                      'የታካሚ ጉዳይ ሲመዘገብ እዚህ በግራፍ ይታያል።'
                    )}
                  </p>
                </div>
                {canGoPatients && (
                  <button
                    type="button"
                    onClick={() => navigateIfAllowed('patients')}
                    className="h-9 px-3.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <span>{tr('Open Patient Registry', 'Fur Diiwaanka Bukaanka', 'فتح سجل المرضى', 'የታካሚ መዝገብ ክፈት')}</span>
                    <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Section 4: Operational Workspace & Activity Split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 sm:gap-6">
        {/* Left (2/3): Live Schedule & Triage Queue */}
        <section className="xl:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
              <button
                type="button"
                aria-pressed={queueTab === 'schedule'}
                onClick={() => setQueueTab('schedule')}
                className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  queueTab === 'schedule'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Calendar size={13} />
                <span>{tr('Upcoming Appointments', 'Ballamaha Soo Socda', 'المواعيد القادمة', 'የሚመጡ ቀጠሮዎች')}</span>
                <span className="tabular-nums text-[11px] text-slate-400">({upcomingAppointments.length})</span>
              </button>
              <button
                type="button"
                aria-pressed={queueTab === 'triage'}
                onClick={() => setQueueTab('triage')}
                className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  queueTab === 'triage'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <HeartPulse size={13} />
                <span>{tr('Active Care Queue', 'Safka Bukaannada', 'قائمة متابعة الحالات', 'የታካሚዎች ተራ')}</span>
                <span className="tabular-nums text-[11px] text-slate-400">({triageQueue.length})</span>
              </button>
            </div>

            {queueTab === 'schedule' && canGoAppointments && (
              <button
                type="button"
                onClick={() => navigateIfAllowed('appointments')}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>{tr('View All Appointments', 'Eeg Dhammaan Ballamaha', 'عرض كل المواعيد', 'ሁሉንም ቀጠሮዎች ይመልከቱ')}</span>
                <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
              </button>
            )}
            {queueTab === 'triage' && canGoPatients && (
              <button
                type="button"
                onClick={() => navigateIfAllowed('patients')}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>{tr('Open Patient Registry', 'Fur Diiwaanka Bukaanka', 'فتح سجل المرضى', 'የታካሚ መዝገብ ክፈት')}</span>
                <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
              </button>
            )}
          </div>

          {queueTab === 'schedule' ? (
            upcomingAppointments.length === 0 ? (
              <div className="p-10 text-center flex-1 flex flex-col items-center justify-center gap-2.5">
                <Calendar size={26} className="text-slate-400" />
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {tr('No upcoming consultations scheduled', 'Ma jiraan ballamo diyaar ah hadda', 'لا توجد مواعيد قادمة مجدولة', 'ምንም የሚመጡ ቀጠሮዎች የሉም')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                  {tr(
                    'Scheduled consultations and active clinic encounters will list here.',
                    'Ballamaha dhakhaatiirta iyo wada-tashiyada firfircoon halkan ayay ka muuqanayaan.',
                    'ستظهر الاستشارات المجدولة والمواعيد النشطة هنا.',
                    'የተመዘገቡ ቀጠሮዎች እዚህ ይታያሉ።'
                  )}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                        {tr('Patient', 'Bukaanka', 'المريض', 'ታካሚ')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                        {tr('Specialist & Department', 'Dhakhtarka & Qaybta', 'الطبيب والتخصص', 'ሐኪም እና ክፍል')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                        {tr('Schedule', 'Jadwalka', 'الموعد', 'ቀን እና ሰዓት')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-end whitespace-nowrap">
                        {tr('Status', 'Xaaladda', 'الحالة', 'ሁኔታ')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                    {upcomingAppointments.map((apt) => (
                      <tr
                        key={apt.id}
                        onClick={() => canGoAppointments && navigateIfAllowed('appointments')}
                        className={`transition-colors ${
                          canGoAppointments
                            ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40 cursor-pointer'
                            : ''
                        }`}
                      >
                        <td className="px-4 py-3 align-middle">
                          <p className="font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                            {apt.patientName}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {apt.appointmentCode}
                            {apt.hospitalName ? ` · ${apt.hospitalName}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle">
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                            {apt.doctorName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                            {apt.specialty}
                            {apt.translatorName ? ` · ${apt.translatorName}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap tabular-nums">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {apt.date}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {apt.time}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle text-end whitespace-nowrap">
                          <span className={`text-xs font-bold ${getAppointmentStatusStyle(apt.status)}`}>
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : triageQueue.length === 0 ? (
            <div className="p-10 text-center flex-1 flex flex-col items-center justify-center gap-2.5">
              <CheckCircle2 size={26} className="text-emerald-500" />
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {tr('Care queue is all caught up', 'Safka bukaannada wax sugaya ma jiraan', 'لا توجد حالات معلقة في قائمة الانتظار', 'በመጠባበቅ ላይ ያሉ ታካሚዎች የሉም')}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                      {tr('Patient', 'Bukaanka', 'المريض', 'ታካሚ')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                      {tr('Specialty & Condition', 'Takhasuska & Xaaladda', 'التخصص والحالة', 'ስፔሻሊቲ')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                      {tr('Priority', 'Muhiimadda', 'الأولوية', 'ቅድሚያ')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-end whitespace-nowrap">
                      {tr('Stage', 'Heerka', 'المرحلة', 'ደረጃ')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                  {triageQueue.map((pt) => {
                    const name = pt.fullName || `${pt.firstName || ''} ${pt.lastName || ''}`.trim() || pt.patientCode;
                    const prio = pt.triagePriority || pt.priority || 'Routine';
                    const isUrgent = prio === 'Urgent' || prio === 'Emergency';
                    return (
                      <tr
                        key={pt.id}
                        onClick={() => canGoPatients && navigateIfAllowed('patients')}
                        className={`transition-colors ${
                          canGoPatients
                            ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40 cursor-pointer'
                            : ''
                        }`}
                      >
                        <td className="px-4 py-3 align-middle">
                          <p className="font-bold text-slate-900 dark:text-white truncate max-w-[180px]">{name}</p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {pt.patientCode}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle">
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                            {pt.requiredSpecialty || pt.specialtyRequired || tr('General Medicine', 'Guud', 'طب عام', 'ጠቅላላ ህክምና')}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                            {pt.primaryCondition || pt.chiefComplaint || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 text-xs font-bold ${isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'}`}>
                            {isUrgent && <AlertTriangle size={12} />}
                            <span>{prio}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 align-middle text-end whitespace-nowrap">
                          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                            {pt.caseStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right (1/3): Reminders & Notes + Recent Audit Trail */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
              <button
                type="button"
                aria-pressed={sideTab === 'notes'}
                onClick={() => setSideTab('notes')}
                className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  sideTab === 'notes'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <NotebookPen size={13} />
                <span>{tr('Reminders', 'Xasuusin', 'التذكيرات', 'አስታዋሾች')}</span>
              </button>
              <button
                type="button"
                aria-pressed={sideTab === 'audit'}
                onClick={() => setSideTab('audit')}
                className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  sideTab === 'audit'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Clock size={13} />
                <span>{tr('Activity', 'Dhaqdhaqaaq', 'النشاط', 'እንቅስቃሴ')}</span>
              </button>
            </div>

            {sideTab === 'notes' && canGoNotes && (
              <button
                type="button"
                onClick={() => navigateIfAllowed('notes')}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>{tr('Open Workspace', 'Fur', 'فتح', 'ክፈት')}</span>
                <ArrowRight size={12} className={isRTL ? 'rotate-180' : ''} />
              </button>
            )}
            {sideTab === 'audit' && canGoManagement && (
              <button
                type="button"
                onClick={() => navigateIfAllowed('management')}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>{tr('Audit Log', 'Diiwaanka', 'السجل', 'መዝገብ')}</span>
                <ArrowRight size={12} className={isRTL ? 'rotate-180' : ''} />
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {sideTab === 'notes' ? (
              myActiveNotes.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center gap-2.5 h-full">
                  <NotebookPen size={24} className="text-slate-400" />
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {tr('No active notes or reminders', 'Ma jiraan xusuusin firfircoon', 'لا توجد ملاحظات نشطة', 'ምንም ንቁ ማስታወሻ የለም')}
                  </p>
                  {canGoNotes && (
                    <button
                      type="button"
                      onClick={() => navigateIfAllowed('notes')}
                      className="h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      {tr('Add Note or Reminder', 'Ku dar Xusuusin', 'إضافة تذكير', 'ማስታወሻ ጨምር')}
                    </button>
                  )}
                </div>
              ) : (
                myActiveNotes.map((note) => {
                  const isOverdue = Boolean(note.reminderDate && note.reminderDate < todayIso);
                  const isToday = note.reminderDate === todayIso;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      disabled={!canGoNotes}
                      onClick={() => navigateIfAllowed('notes')}
                      className={`w-full text-start p-4 transition-colors flex items-start justify-between gap-3 ${
                        canGoNotes ? 'hover:bg-slate-50/90 dark:hover:bg-slate-800/50 cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {note.isPinned && <Pin size={11} className="text-blue-600 dark:text-blue-400 fill-current shrink-0" />}
                          <span>{note.type}</span>
                          {note.priority !== 'Normal' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className={note.priority === 'Urgent' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}>
                                {note.priority}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {note.title}
                        </p>
                        {note.content && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {note.content}
                          </p>
                        )}
                      </div>

                      {note.reminderDate && (
                        <span
                          className={`text-[11px] font-bold tabular-nums shrink-0 inline-flex items-center gap-1 ${
                            isOverdue
                              ? 'text-rose-600 dark:text-rose-400'
                              : isToday
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {isOverdue && <AlertCircle size={12} />}
                          <span>
                            {isToday ? tr('Today', 'Maanta', 'اليوم', 'ዛሬ') : note.reminderDate}
                          </span>
                        </span>
                      )}
                    </button>
                  );
                })
              )
            ) : recentActivities.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center justify-center gap-2 h-full">
                <Clock size={24} className="text-slate-400" />
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {tr('No recent audit events', 'Weli dhaqdhaqaaq lama diiwaangelin', 'لا توجد سجلات نشاط حديثة', 'ምንም የቅርብ ጊዜ እንቅስቃሴ የለም')}
                </p>
              </div>
            ) : (
              recentActivities.map((log) => (
                <div key={log.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px]">
                      <span className={`font-black uppercase tracking-wide ${getActionTextColor(log.action)}`}>
                        {log.action}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[140px]">
                        {log.affectedNode || log.entity}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">
                      {log.details}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {log.username}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
                    {log.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
