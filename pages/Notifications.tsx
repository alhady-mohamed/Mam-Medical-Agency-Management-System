import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../services/dataService';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { HeaderTabBar } from '../components/HeaderTabBar';
import { Notification } from '../types';
import { Button } from '../components/ui';
import {
  Bell,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  Search,
  CheckCheck,
  FilterX,
  History,
  Zap,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  UserX,
  FileSearch,
  Check,
  Layers,
  Lock,
  Sliders,
  Mail,
  Clock,
  Volume2,
  Radio,
  Save,
  CheckCircle,
  Moon,
  FileText,
  HeartPulse,
  Languages,
  Building2
} from 'lucide-react';

type MainTab = 'alerts' | 'audit' | 'preferences';
type AlertTypeFilter = 'all' | Notification['type'];
type AuditStatusFilter = 'all' | 'Pending' | 'Approved' | 'Rejected';

interface NotificationPrefsState {
  desktopPush: boolean;
  emailDigest: boolean;
  soundAlerts: boolean;
  auditAlerts: boolean;
  academicAlerts: boolean;
  financeAlerts: boolean;
  frequency: 'instant' | 'hourly' | 'daily';
  retention: '7' | '30' | '90';
  quietHours: boolean;
}

export const Notifications: React.FC = () => {
  const {
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    clearAllNotifications,
    deletionRequests,
    approveDeletionRequest,
    rejectDeletionRequest,
    currentUser,
    roleDefinitions,
    hasPower,
    theme,
    t
  } = useData();

  const lang = theme?.language || 'en';
  const isRTL = lang === 'ar';
  const tr = (en: string, so: string, ar: string, am: string) =>
    lang === 'so' ? so : lang === 'ar' ? ar : lang === 'am' ? am : en;

  const [mainTab, setMainTab] = useState<MainTab>('alerts');
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [typeFilter, setTypeFilter] = useState<AlertTypeFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditStatusFilter, setAuditStatusFilter] = useState<AuditStatusFilter>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Live relative clock ticker for real-time timestamps
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const [prefs, setPrefs] = useState<NotificationPrefsState>(() => {
    const saved = localStorage.getItem('edubahsane_notification_prefs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          desktopPush: parsed.desktopPush ?? true,
          emailDigest: parsed.emailDigest ?? true,
          soundAlerts: parsed.soundAlerts ?? true,
          auditAlerts: parsed.auditAlerts ?? true,
          academicAlerts: parsed.academicAlerts ?? true,
          financeAlerts: parsed.financeAlerts ?? true,
          frequency: parsed.frequency || 'instant',
          retention: parsed.retention || '30',
          quietHours: parsed.quietHours ?? false,
        };
      } catch {
        // fallback to defaults
      }
    }
    return {
      desktopPush: true,
      emailDigest: true,
      soundAlerts: true,
      auditAlerts: true,
      academicAlerts: true,
      financeAlerts: true,
      frequency: 'instant',
      retention: '30',
      quietHours: false,
    };
  });

  const [isPrefsSaved, setIsPrefsSaved] = useState(false);
  const isAdminApprover = useMemo(() => {
    if (!currentUser) return false;
    if (['Admin', 'System Administrator', 'Super Admin'].includes(currentUser.role)) return true;
    const roleDef = roleDefinitions.find(r => r.name === currentUser.role);
    return Array.isArray(roleDef?.capabilities?.management) && roleDef.capabilities.management.length > 0;
  }, [currentUser, roleDefinitions]);
  const canAccessAudit = Boolean(currentUser);

  const getTimestampMs = (createdAt?: number, timestamp?: string): number => {
    if (typeof createdAt === 'number' && Number.isFinite(createdAt)) return createdAt;
    const parsed = Date.parse(timestamp || '');
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const formatRelativeTime = (createdAt?: number, timestamp?: string): string => {
    const ms = getTimestampMs(createdAt, timestamp);
    if (!ms) return timestamp || '—';
    const diffSec = Math.max(0, Math.floor((nowMs - ms) / 1000));
    if (diffSec < 60) return tr('Just now', 'Hadda', 'الآن', 'አሁን');
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return tr(`${diffMin}m ago`, `${diffMin}d ka hor`, `منذ ${diffMin} د`, `ከ${diffMin} ደቂቃ በፊት`);
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return tr(`${diffHr}h ago`, `${diffHr}s ka hor`, `منذ ${diffHr} س`, `ከ${diffHr} ሰዓት በፊት`);
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return tr(`${diffDay}d ago`, `${diffDay}m ka hor`, `منذ ${diffDay} ي`, `ከ${diffDay} ቀን በፊት`);
    return timestamp || new Date(ms).toLocaleDateString();
  };

  const formatDeletionStatus = (status: string) => {
    switch (status) {
      case 'Pending': return t('statusPending') || 'Pending';
      case 'Approved': return t('statusApproved') || 'Approved';
      case 'Rejected': return t('statusRejected') || 'Rejected';
      default: return status;
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const clearFilters = () => {
    setFilter('all');
    setTypeFilter('all');
    setSearchTerm('');
  };

  const handleMarkAllRead = () => {
    markAllNotificationsAsRead();
    showToast(t('allMarkedReadToast'));
  };

  const handleClearAll = () => {
    clearAllNotifications();
    showToast(t('allClearedToast'));
  };

  const handleSavePreferences = () => {
    localStorage.setItem('edubahsane_notification_prefs', JSON.stringify(prefs));
    setIsPrefsSaved(true);
    showToast(t('preferencesSavedSuccess'));
    window.setTimeout(() => setIsPrefsSaved(false), 3000);
  };

  // Strictly ordered newest-first
  const orderedNotifications = useMemo(() => {
    return [...notifications].sort((a, b) => {
      const aMs = getTimestampMs(a.createdAt, a.timestamp);
      const bMs = getTimestampMs(b.createdAt, b.timestamp);
      return bMs - aMs;
    });
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    let result = orderedNotifications;
    if (filter === 'unread') result = result.filter(n => !n.isRead);
    if (filter === 'read') result = result.filter(n => n.isRead);
    if (typeFilter !== 'all') result = result.filter(n => n.type === typeFilter);

    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      result = result.filter(
        n =>
          n.title.toLowerCase().includes(term) ||
          n.message.toLowerCase().includes(term) ||
          n.type.toLowerCase().includes(term)
      );
    }
    return result;
  }, [orderedNotifications, filter, typeFilter, searchTerm]);

  const orderedDeletionRequests = useMemo(() => {
    return [...deletionRequests].sort((a, b) => {
      const aMs = getTimestampMs(a.createdAt, a.timestamp);
      const bMs = getTimestampMs(b.createdAt, b.timestamp);
      return bMs - aMs;
    });
  }, [deletionRequests]);

  const filteredDeletionRequests = useMemo(() => {
    let result = orderedDeletionRequests;
    if (auditStatusFilter !== 'all') {
      result = result.filter(r => r.status === auditStatusFilter);
    }
    if (auditSearch.trim()) {
      const term = auditSearch.trim().toLowerCase();
      result = result.filter(
        r =>
          r.entityName.toLowerCase().includes(term) ||
          r.entityType.toLowerCase().includes(term) ||
          r.requestedBy.toLowerCase().includes(term) ||
          r.reason.toLowerCase().includes(term) ||
          r.entityId.toLowerCase().includes(term)
      );
    }
    return result;
  }, [orderedDeletionRequests, auditStatusFilter, auditSearch]);

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const criticalCount = notifications.filter(n => n.type === 'warning' || n.type === 'error').length;
  const pendingDeletions = deletionRequests.filter(r => r.status === 'Pending').length;
  const latestNotification = orderedNotifications[0];

  const getTypeStyle = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60';
      case 'warning':
        return 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/60';
      case 'error':
        return 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/60';
      default:
        return 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/60';
    }
  };

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} />;
      case 'warning':
      case 'error':
        return <AlertCircle size={18} />;
      default:
        return <Info size={18} />;
    }
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case 'Patient':
        return <HeartPulse size={14} className="text-rose-500 shrink-0" />;
      case 'PatientCaseGroup':
      case 'PatientAttachment':
        return <FileText size={14} className="text-purple-500 shrink-0" />;
      case 'Doctor':
      case 'Student':
      case 'Instructor':
        return <UserCheck size={14} className="text-blue-500 shrink-0" />;
      case 'Translator':
        return <Languages size={14} className="text-teal-500 shrink-0" />;
      case 'Hospital':
        return <Building2 size={14} className="text-indigo-500 shrink-0" />;
      case 'Finance':
        return <Zap size={14} className="text-emerald-500 shrink-0" />;
      case 'StaffAttendance':
      case 'LeaveRequest':
        return <Clock size={14} className="text-amber-500 shrink-0" />;
      case 'JobVacancy':
        return <FileText size={14} className="text-indigo-500 shrink-0" />;
      case 'Course':
        return <History size={14} className="text-amber-500 shrink-0" />;
      default:
        return <Layers size={14} className="text-slate-500 shrink-0" />;
    }
  };

  const getEntityTypeName = (type: string) => {
    switch (type) {
      case 'Patient':
        return tr('Patient Record', 'Diiwaanka Bukaanka', 'سجل المريض', 'የታካሚ መዝገብ');
      case 'PatientCaseGroup':
        return tr('Patient Case Files', 'Faylasha Kiiska Bukaanka', 'ملفات حالة المريض', 'የታካሚ ጉዳይ ፋይሎች');
      case 'PatientAttachment':
        return tr('Clinical Document', 'Dukumeentiga Bukaanka', 'مستند سريري', 'የህክምና ሰነድ');
      case 'Doctor':
        return tr('Medical Doctor', 'Dhakhtar', 'طبيب', 'ሐኪም');
      case 'Translator':
        return tr('Medical Interpreter', 'Turjubaan Caafimaad', 'مترجم طبي', 'የህክምና አስተርጓሚ');
      case 'Hospital':
        return tr('Hospital Record', 'Cisbitaal', 'مستشفى', 'ሆስፒታል');
      case 'Appointment':
        return tr('Appointment', 'Ballan', 'موعد', 'ቀጠሮ');
      case 'DiagnosticReport':
        return tr('Diagnostic Report', 'Warbixinta Baadhitaanka', 'تقرير تشخيصي', 'የምርመራ ሪፖርት');
      case 'Student':
        return t('auditEntityTypeStudent');
      case 'Instructor':
        return tr('HR Employee', 'Shaqaale HR', 'موظف موارد بشرية', 'የHR ሰራተኛ');
      case 'StaffAttendance':
        return tr('Staff Attendance Log', 'Diiwaanka Joogitaanka', 'سجل الحضور', 'የመገኘት መዝገብ');
      case 'LeaveRequest':
        return tr('Leave Request', 'Codsiga Fasaxa', 'طلب إجازة', 'የእረፍት ጥያቄ');
      case 'JobVacancy':
        return tr('Job Vacancy', 'Boos Shaqo', 'وظيفة شاغرة', 'የስራ ማስታወቂያ');
      case 'Finance':
        return tr('Finance / Payroll Voucher', 'Diiwaanka Maaliyadda / Mushaharka', 'قيد مالي / رواتب', 'የፋይናንስ / የደመወዝ ሰነድ');
      case 'Course':
        return t('auditEntityTypeCourse');
      default:
        return type || t('auditEntityTypeOther');
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-5 sm:space-y-6 pb-16 animate-in fade-in duration-500 max-w-6xl mx-auto ${isRTL ? 'text-right' : 'text-left'}`}>

      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 ${isRTL ? 'left-4 sm:left-6' : 'right-4 sm:right-6'} z-50 flex items-center gap-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-5 py-3.5 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-5 duration-300 font-bold text-xs sm:text-sm border border-slate-800 dark:border-slate-200`}>
          <CheckCircle size={17} className="text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Master Header Banner */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-800 p-4 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 sm:gap-5 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl text-white relative transition-colors duration-300 shrink-0 ring-2 sm:ring-4 mt-0.5 sm:mt-0 shadow-md ${
              mainTab === 'alerts'
                ? 'bg-blue-600 ring-blue-500/15 shadow-blue-600/20'
                : mainTab === 'audit'
                  ? 'bg-indigo-600 ring-indigo-500/15 shadow-indigo-600/20'
                  : 'bg-emerald-600 ring-emerald-500/15 shadow-emerald-600/20'
            }`}>
              {mainTab === 'alerts' && <Bell size={22} className="sm:w-7 sm:h-7" />}
              {mainTab === 'audit' && <ShieldAlert size={22} className="sm:w-7 sm:h-7" />}
              {mainTab === 'preferences' && <Sliders size={22} className="sm:w-7 sm:h-7" />}

              {mainTab === 'alerts' && unreadCount > 0 && (
                <span className={`absolute -top-1.5 ${isRTL ? '-left-1.5' : '-right-1.5'} min-w-[20px] h-5 px-1 bg-rose-500 text-white rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center text-[10px] font-bold font-mono tabular-nums`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
              {mainTab === 'audit' && pendingDeletions > 0 && (
                <span className={`absolute -top-1.5 ${isRTL ? '-left-1.5' : '-right-1.5'} min-w-[20px] h-5 px-1 bg-rose-500 text-white rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center text-[10px] font-bold font-mono tabular-nums`}>
                  {pendingDeletions > 99 ? '99+' : pendingDeletions}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{tr('Real-Time Feed', 'Ogeysiisyada Tooska ah', 'تحديث فوري', 'ቀጥታ ማሳወቂያ')}</span>
                </span>
              </div>

              <h1 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug" style={{ textWrap: 'balance' }}>
                {mainTab === 'alerts' && t('notificationHubTitle')}
                {mainTab === 'audit' && t('deletionAuditTitle')}
                {mainTab === 'preferences' && t('notificationPreferencesTitle')}
              </h1>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 max-w-2xl line-clamp-2 sm:line-clamp-none">
                {mainTab === 'alerts' && t('notificationHubSubtitle')}
                {mainTab === 'audit' && t('deletionAuditSubtitle')}
                {mainTab === 'preferences' && t('notificationPreferencesSubtitle')}
              </p>
            </div>
          </div>

          <HeaderBannerImage
            badgeText={tr('Alerts & Audit', 'Ogeysiisyada & Baaritaanka', 'الإشعارات وسجل التدقيق', 'ማሳወቂያዎች እና ኦዲት')}
          />
        </div>

        {/* Navigation Tabs */}
        <HeaderTabBar
          tabs={[
            { id: 'alerts' as MainTab, label: t('alertsTabLabel'), icon: Bell, badge: unreadCount },
            ...(canAccessAudit
              ? [{ id: 'audit' as MainTab, label: t('auditTabLabel'), icon: ShieldCheck, badge: pendingDeletions }]
              : []),
            { id: 'preferences' as MainTab, label: t('preferencesTabLabel'), icon: Sliders },
          ]}
          activeTab={mainTab}
          onChange={setMainTab}
          primaryColor={theme?.primaryColor}
        />
      </div>

      {/* TAB 1: ALERTS */}
      {mainTab === 'alerts' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Unified 4-Metric KPI Strip */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-700/80">
              <div className="p-4 sm:p-5 flex flex-col justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {tr('Total Alerts', 'Wadarta Ogeysiisyada', 'إجمالي التنبيهات', 'ጠቅላላ ማሳወቂያዎች')}
                </span>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
                    {notifications.length}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {tr('Newest first', 'Ugu cusub kor', 'الأحدث أولاً', 'አዲሱ መጀመሪያ')}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5 flex flex-col justify-between border-l lg:border-l-0 border-slate-100 dark:border-slate-700/80">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {t('filterUnread')}
                </span>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className={`text-2xl sm:text-3xl font-black font-mono tabular-nums ${unreadCount > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white'}`}>
                    {unreadCount}
                  </span>
                  <span className={`text-[11px] font-semibold truncate ${unreadCount > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}>
                    {unreadCount > 0 ? tr('Needs review', 'Sugaya akhris', 'بانتظار المراجعة', 'ግምገማ ይፈልጋል') : tr('All caught up', 'Dhammaan akhriyay', 'تمت القراءة', 'ሁሉም ተነቧል')}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5 flex flex-col justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {tr('Warnings & Critical', 'Digniin & Degdeg', 'تحذيرات وحرجة', 'ማስጠንቀቂያዎች')}
                </span>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className={`text-2xl sm:text-3xl font-black font-mono tabular-nums ${criticalCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
                    {criticalCount}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                    {tr('Priority flags', 'Muhiimad gaar ah', 'أولوية عالية', 'ቅድሚያ')}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5 flex flex-col justify-between border-l lg:border-l-0 border-slate-100 dark:border-slate-700/80">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {tr('Latest Activity', 'Ogeysiiskii Ugu Dambeeyay', 'آخر نشاط', 'የቅርብ እንቅስቃሴ')}
                </span>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 truncate">
                    {latestNotification ? formatRelativeTime(latestNotification.createdAt, latestNotification.timestamp) : '—'}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 truncate">
                    {tr('Live', 'Toos', 'مباشر', 'ቀጥታ')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Unified 2-Row Search, Filter & Action Toolbar */}
          <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              <div className="relative flex-1 group">
                <Search
                  className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none`}
                  size={17}
                />
                <input
                  type="text"
                  placeholder={t('searchAlertsPlaceholder')}
                  className={`w-full h-10 ${isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4 text-left'} rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all`}
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
                <select
                  aria-label={tr('Filter by severity', 'Kala shaandhee nooca', 'تصفية حسب النوع', 'በአይነት አጣራ')}
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value as AlertTypeFilter)}
                  className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                >
                  <option value="all">{tr('All Types', 'Dhammaan Noocyada', 'جميع الأنواع', 'ሁሉም አይነቶች')}</option>
                  <option value="info">{tr('Info', 'Macluumaad', 'معلومات', 'መረጃ')}</option>
                  <option value="success">{tr('Success', 'Guul', 'نجاح', 'ስኬት')}</option>
                  <option value="warning">{tr('Warning', 'Digniin', 'تحذير', 'ማስጠንቀቂያ')}</option>
                  <option value="error">{tr('Critical / Error', 'Cilad / Degdeg', 'خطأ / حرج', 'ስህተት')}</option>
                </select>

                <button
                  type="button"
                  disabled={unreadCount === 0}
                  onClick={handleMarkAllRead}
                  className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-blue-400 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <CheckCheck size={15} />
                  <span>{t('markAllReadBtn')}</span>
                </button>

                <button
                  type="button"
                  disabled={notifications.length === 0}
                  onClick={handleClearAll}
                  className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-rose-400 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Trash2 size={15} />
                  <span>{t('clearAllBtn')}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/80">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'unread', 'read'] as const).map(f => {
                  const active = filter === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFilter(f)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {f === 'all' && t('filterAll')}
                      {f === 'unread' && `${t('filterUnread')} (${unreadCount})`}
                      {f === 'read' && t('filterRead')}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {tr(
                  `Showing ${filteredNotifications.length} of ${notifications.length} alerts`,
                  `Muujinaya ${filteredNotifications.length} ka mid ah ${notifications.length}`,
                  `عرض ${filteredNotifications.length} من أصل ${notifications.length}`,
                  `ከ${notifications.length} ውስጥ ${filteredNotifications.length} በማሳየት ላይ`
                )}
              </span>
            </div>
          </div>

          {/* Notifications Feed (Newest First) */}
          <div className="space-y-3">
            {filteredNotifications.map(notification => (
              <div
                key={notification.id}
                onClick={() => !notification.isRead && markNotificationAsRead(notification.id)}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${
                  notification.isRead
                    ? 'bg-white dark:bg-slate-800/80 border-slate-200/70 dark:border-slate-700/70 opacity-75 hover:opacity-100'
                    : 'bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800/70 shadow-xs hover:shadow-md cursor-pointer ring-1 ring-blue-500/10'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${getTypeStyle(notification.type)}`}>
                    {getIcon(notification.type)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notification.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
                      )}
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {notification.title}
                      </h4>
                      {!notification.isRead && (
                        <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider rounded-md">
                          {t('newBadge')}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 flex items-center gap-1 sm:ms-auto tabular-nums">
                        <Clock size={12} className="shrink-0" />
                        <span title={notification.timestamp}>
                          {formatRelativeTime(notification.createdAt, notification.timestamp)}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {notification.message}
                    </p>

                    <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                      {notification.timestamp}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0 sm:ps-2">
                  {!notification.isRead && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markNotificationAsRead(notification.id);
                      }}
                      className="h-8 px-3 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                      title={tr('Mark as read', 'U calaamadee akhris', 'تحديد كمقروء', 'እንደተነበበ ምልክት አድርግ')}
                    >
                      <Check size={14} />
                      <span className="sm:hidden">{tr('Read', 'Akhri', 'مقروء', 'ተነቧል')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(notification.id);
                    }}
                    className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors flex items-center justify-center cursor-pointer"
                    title={t('dismissNotificationTooltip')}
                    aria-label={t('dismissNotificationTooltip')}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}

            {filteredNotifications.length === 0 && (
              <div className="bg-white dark:bg-slate-800 p-12 sm:p-16 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs text-center">
                <div className="max-w-xs mx-auto space-y-4">
                  <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900/70 rounded-2xl flex items-center justify-center mx-auto border border-slate-200/70 dark:border-slate-700/70">
                    <Bell size={28} className="text-slate-300 dark:text-slate-600" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                      {t('silentArchivesTitle')}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {t('silentArchivesDesc')}
                    </p>
                  </div>
                  {(filter !== 'all' || typeFilter !== 'all' || searchTerm) && (
                    <Button
                      variant="secondary"
                      onClick={clearFilters}
                      className="rounded-xl px-5 h-9 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <FilterX size={14} />
                      <span>{t('resetViewBtn')}</span>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AUDIT & DELETION APPROVAL */}
      {mainTab === 'audit' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {!canAccessAudit ? (
            <div className="bg-white dark:bg-slate-800 p-12 sm:p-16 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs text-center">
              <div className="max-w-xs mx-auto space-y-4">
                <div className="w-16 h-16 bg-rose-50 dark:bg-rose-950/50 rounded-2xl flex items-center justify-center mx-auto border border-rose-200/70 dark:border-rose-800/60">
                  <Lock size={28} className="text-rose-500" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                    {t('accessRestrictedTitle')}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {t('accessRestrictedDesc')}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Audit Search & Filter Toolbar */}
              <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                  <div className="relative flex-1 group">
                    <Search
                      className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none`}
                      size={17}
                    />
                    <input
                      type="text"
                      placeholder={tr('Search deletion requests by record, user, or reason...', 'Raadi codsiyada tirtiridda...', 'ابحث في طلبات الحذف...', 'የመሰረዝ ጥያቄዎችን ይፈልጉ...')}
                      className={`w-full h-10 ${isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4 text-left'} rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all`}
                      value={auditSearch}
                      onChange={e => setAuditSearch(e.target.value)}
                    />
                  </div>

                  <div className="flex items-center gap-2 px-3.5 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/60 text-xs font-bold text-indigo-700 dark:text-indigo-300 shrink-0 tabular-nums">
                    <ShieldAlert size={15} className="shrink-0" />
                    <span>{pendingDeletions} {t('auditRequestsCount')}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'Pending', 'Approved', 'Rejected'] as const).map(status => {
                      const active = auditStatusFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setAuditStatusFilter(status)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {status === 'all' ? t('filterAll') : formatDeletionStatus(status)}
                        </button>
                      );
                    })}
                  </div>

                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {tr(
                      `Showing ${filteredDeletionRequests.length} of ${deletionRequests.length} requests`,
                      `Muujinaya ${filteredDeletionRequests.length} ka mid ah ${deletionRequests.length}`,
                      `عرض ${filteredDeletionRequests.length} من أصل ${deletionRequests.length}`,
                      `ከ${deletionRequests.length} ውስጥ ${filteredDeletionRequests.length} በማሳየት ላይ`
                    )}
                  </span>
                </div>
              </div>

              {/* Deletion Requests List */}
              <div className="space-y-3">
                {filteredDeletionRequests.map(req => (
                  <div
                    key={req.id}
                    className={`bg-white dark:bg-slate-800 rounded-2xl border p-4 sm:p-5 shadow-xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                      req.status === 'Pending'
                        ? 'border-indigo-200 dark:border-indigo-800/70'
                        : 'border-slate-200/70 dark:border-slate-700/70 opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                        req.status === 'Pending'
                          ? 'bg-indigo-50 border-indigo-200/70 text-indigo-600 dark:bg-indigo-950/50 dark:border-indigo-800/60 dark:text-indigo-400'
                          : req.status === 'Approved'
                            ? 'bg-emerald-50 border-emerald-200/70 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-800/60 dark:text-emerald-400'
                            : 'bg-rose-50 border-rose-200/70 text-rose-600 dark:bg-rose-950/50 dark:border-rose-800/60 dark:text-rose-400'
                      }`}>
                        {req.status === 'Pending' ? <Trash2 size={18} /> : req.status === 'Approved' ? <CheckCircle2 size={18} /> : <UserX size={18} />}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 dark:bg-slate-900/70 rounded-md border border-slate-200/70 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                            {getEntityIcon(req.entityType)}
                            <span>{getEntityTypeName(req.entityType)}</span>
                          </span>
                          <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                            {req.entityName}
                          </h4>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                            req.status === 'Pending'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                              : req.status === 'Approved'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          }`}>
                            {formatDeletionStatus(req.status)}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2.5 rounded-xl border border-slate-100 dark:border-slate-700/70 italic">
                          "{req.reason}"
                        </p>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <UserCheck size={13} className="text-slate-400 shrink-0" />
                            <span>{t('requestedByLabel')} <strong className="text-slate-800 dark:text-slate-200">{req.requestedBy}</strong></span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock size={13} className="text-slate-400 shrink-0" />
                            <span title={req.timestamp}>{formatRelativeTime(req.createdAt, req.timestamp)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <FileSearch size={13} className="text-slate-400 shrink-0" />
                            <span className="font-mono text-indigo-600 dark:text-indigo-400">{req.entityId}</span>
                          </span>
                          {req.reviewedBy && (
                            <span className="inline-flex items-center gap-1.5">
                              <ShieldCheck size={13} className="text-slate-400 shrink-0" />
                              <span>
                                {req.status === 'Approved'
                                  ? tr('Approved by', 'Waxaa oggolaaday', 'وافق عليه', 'ያጸደቀው')
                                  : tr('Rejected by', 'Waxaa diiday', 'رفضه', 'የከለከለው')}: <strong className="text-slate-800 dark:text-slate-200">{req.reviewedBy}</strong>
                                {req.reviewedAt ? ` · ${req.reviewedAt}` : ''}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {req.status === 'Pending' && (
                      isAdminApprover ? (
                        <div className="flex items-center justify-end gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              approveDeletionRequest(req.id);
                              showToast(tr(
                                `Approved & permanently deleted: ${req.entityName}`,
                                `Waa la oggolaaday waana la tirtiray: ${req.entityName}`,
                                `تمت الموافقة والحذف نهائياً: ${req.entityName}`,
                                `ጸድቆ ተሰርዟል: ${req.entityName}`
                              ));
                            }}
                            className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                            title={t('authorizeDeletionBtn')}
                          >
                            <Check size={15} />
                            <span>{tr('Approve', 'Oggolow', 'موافقة', 'ፍቀድ')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              rejectDeletionRequest(req.id);
                              showToast(tr(
                                `Rejected deletion — record preserved: ${req.entityName}`,
                                `Tirtiridda waa la diiday — xogta waa la daayay: ${req.entityName}`,
                                `تم رفض الحذف — السجل محفوظ: ${req.entityName}`,
                                `መሰረዝ ተከልክሏል — መዝገቡ ተጠብቋል: ${req.entityName}`
                              ));
                            }}
                            className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                            title={t('blockDeletionBtn')}
                          >
                            <X size={15} />
                            <span>{tr('Reject', 'Diid', 'رفض', 'ከልክል')}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                          <Lock size={13} className="shrink-0" />
                          <span>{tr('Waiting for Admin Approval', 'Sugaya Oggolaanshaha Admin-ka', 'بانتظار موافقة المشرف', 'የአስተዳዳሪ ማረጋገጫ በመጠባበቅ ላይ')}</span>
                        </div>
                      )
                    )}
                  </div>
                ))}

                {filteredDeletionRequests.length === 0 && (
                  <div className="bg-white dark:bg-slate-800 p-12 sm:p-16 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs text-center">
                    <div className="max-w-xs mx-auto space-y-4">
                      <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900/70 rounded-2xl flex items-center justify-center mx-auto border border-slate-200/70 dark:border-slate-700/70">
                        <ShieldCheck size={28} className="text-emerald-500" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                          {t('vaultSecuredTitle')}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                          {t('vaultSecuredDesc')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: NOTIFICATION PREFERENCES */}
      {mainTab === 'preferences' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Delivery Channels & Triggers */}
            <div className="bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Radio size={20} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                    {t('channelPreferencesHeader')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {t('channelPreferencesDesc')}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    key: 'desktopPush' as const,
                    label: t('toggleDesktopPushLabel'),
                    desc: t('toggleDesktopPushDesc'),
                    icon: Bell,
                    activeTone: 'border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/25',
                    iconTone: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400',
                    switchTone: 'bg-indigo-600',
                  },
                  {
                    key: 'emailDigest' as const,
                    label: t('toggleEmailDigestLabel'),
                    desc: t('toggleEmailDigestDesc'),
                    icon: Mail,
                    activeTone: 'border-blue-200/80 dark:border-blue-800/60 bg-blue-50/40 dark:bg-blue-950/25',
                    iconTone: 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400',
                    switchTone: 'bg-blue-600',
                  },
                  {
                    key: 'soundAlerts' as const,
                    label: t('toggleSoundAlertsLabel'),
                    desc: t('toggleSoundAlertsDesc'),
                    icon: Volume2,
                    activeTone: 'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/25',
                    iconTone: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400',
                    switchTone: 'bg-emerald-600',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const enabled = prefs[item.key];
                  return (
                    <div
                      key={item.key}
                      className={`p-3.5 sm:p-4 rounded-xl border transition-all flex items-center justify-between gap-4 ${
                        enabled
                          ? item.activeTone
                          : 'border-slate-200/70 dark:border-slate-700/70 bg-slate-50/60 dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconTone}`}>
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                            {item.label}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={item.label}
                        onClick={() => setPrefs(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          enabled ? item.switchTone : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            enabled ? (isRTL ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Event Categories & Subscriptions */}
            <div className="bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                  <Layers size={20} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                    {t('eventTriggersHeader')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {t('eventTriggersDesc')}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    key: 'auditAlerts' as const,
                    label: t('toggleAuditAlertsLabel'),
                    desc: t('toggleAuditAlertsDesc'),
                    icon: ShieldAlert,
                    activeTone: 'border-rose-200/80 dark:border-rose-800/60 bg-rose-50/40 dark:bg-rose-950/25',
                    iconTone: 'bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400',
                    switchTone: 'bg-rose-600',
                  },
                  {
                    key: 'academicAlerts' as const,
                    label: t('toggleAcademicAlertsLabel'),
                    desc: t('toggleAcademicAlertsDesc'),
                    icon: History,
                    activeTone: 'border-blue-200/80 dark:border-blue-800/60 bg-blue-50/40 dark:bg-blue-950/25',
                    iconTone: 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400',
                    switchTone: 'bg-blue-600',
                  },
                  {
                    key: 'financeAlerts' as const,
                    label: t('toggleFinanceAlertsLabel'),
                    desc: t('toggleFinanceAlertsDesc'),
                    icon: Zap,
                    activeTone: 'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/25',
                    iconTone: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400',
                    switchTone: 'bg-emerald-600',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const enabled = prefs[item.key];
                  return (
                    <div
                      key={item.key}
                      className={`p-3.5 sm:p-4 rounded-xl border transition-all flex items-center justify-between gap-4 ${
                        enabled
                          ? item.activeTone
                          : 'border-slate-200/70 dark:border-slate-700/70 bg-slate-50/60 dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconTone}`}>
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                            {item.label}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={item.label}
                        onClick={() => setPrefs(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          enabled ? item.switchTone : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            enabled ? (isRTL ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Schedule & Retention Policy */}
          <div className="bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-5">
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/80">
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                  <Clock size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                    {t('scheduleRetentionHeader')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {t('scheduleRetentionDesc')}
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums self-start sm:self-center shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                <span>
                  {prefs.frequency === 'instant'
                    ? tr('Instant', 'Toos', 'فوري', 'ቀጥታ')
                    : prefs.frequency === 'hourly'
                    ? tr('Hourly', 'Saacadle', 'كل ساعة', 'በየሰዓቱ')
                    : tr('Daily', 'Maalinle', 'يومي', 'በየቀኑ')}
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>
                  {prefs.retention} {tr('Days', 'Maalmood', 'يوم', 'ቀናት')}
                </span>
                {prefs.quietHours && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-purple-600 dark:text-purple-400">
                      {tr('Quiet ON', 'Aamusnaan', 'هدوء مفعّل', 'ጸጥታ በርቷል')}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Frequency & Retention Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {/* Delivery Frequency */}
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {t('deliveryFrequencyLabel')}
                  </label>
                  <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                    {prefs.frequency === 'instant'
                      ? tr('Live stream', 'Toos ah', 'مباشر', 'ቀጥታ')
                      : prefs.frequency === 'hourly'
                      ? tr('Every 60m', '60 daqiiqo', 'كل 60 دقيقة', 'በየ60 ደቂቃ')
                      : tr('Once daily', 'Maalin kasta', 'مرة يومياً', 'በቀን አንዴ')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-950/70 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  {([
                    {
                      id: 'instant' as const,
                      title: tr('Real-time', 'Toos', 'فوري', 'ቀጥታ'),
                      sub: tr('Instant', 'Degdeg', 'لحظي', 'ወዲያው'),
                    },
                    {
                      id: 'hourly' as const,
                      title: tr('Hourly', 'Saacadle', 'ساعي', 'በየሰዓቱ'),
                      sub: tr('Batch', 'Urursan', 'مجمع', 'ጥቅል'),
                    },
                    {
                      id: 'daily' as const,
                      title: tr('Daily', 'Maalinle', 'يومي', 'በየቀኑ'),
                      sub: tr('Digest', 'Kooban', 'ملخص', 'ማጠቃለያ'),
                    },
                  ]).map(freq => {
                    const active = prefs.frequency === freq.id;
                    return (
                      <button
                        key={freq.id}
                        type="button"
                        onClick={() => setPrefs(prev => ({ ...prev, frequency: freq.id }))}
                        className={`min-h-[52px] px-2 py-2 rounded-lg flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 shadow-xs border border-purple-200/80 dark:border-purple-700/60'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <span className="text-xs font-bold leading-tight whitespace-nowrap">{freq.title}</span>
                        <span className={`text-[10px] font-medium mt-0.5 leading-tight whitespace-nowrap ${active ? 'text-purple-500 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500'}`}>
                          {freq.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Archive Retention */}
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {t('retentionPeriodLabel')}
                  </label>
                  <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    {prefs.retention} {tr('Days', 'Maalmood', 'يوم', 'ቀናት')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-950/70 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  {([
                    {
                      id: '7' as const,
                      title: tr('7 Days', '7 Maalmood', '7 أيام', '7 ቀናት'),
                      sub: tr('Standard', 'Caadi', 'قياسي', 'መደበኛ'),
                    },
                    {
                      id: '30' as const,
                      title: tr('30 Days', '30 Maalmood', '30 يوماً', '30 ቀናት'),
                      sub: tr('Extended', 'Dheeraad', 'ممتد', 'የተራዘመ'),
                    },
                    {
                      id: '90' as const,
                      title: tr('90 Days', '90 Maalmood', '90 يوماً', '90 ቀናት'),
                      sub: tr('Archive', 'Kayd Guud', 'أرشيف', 'ማህደር'),
                    },
                  ]).map(item => {
                    const active = prefs.retention === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPrefs(prev => ({ ...prev, retention: item.id }))}
                        className={`min-h-[52px] px-2 py-2 rounded-lg flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 shadow-xs border border-purple-200/80 dark:border-purple-700/60'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <span className="text-xs font-bold leading-tight tabular-nums whitespace-nowrap">{item.title}</span>
                        <span className={`text-[10px] font-medium mt-0.5 leading-tight whitespace-nowrap ${active ? 'text-purple-500 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500'}`}>
                          {item.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quiet Hours & Save Action Bar */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
              <div
                className={`flex items-center justify-between gap-4 flex-1 p-3.5 sm:px-4 rounded-xl border transition-all ${
                  prefs.quietHours
                    ? 'border-purple-200/80 dark:border-purple-800/60 bg-purple-50/40 dark:bg-purple-950/25'
                    : 'border-slate-200/70 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    prefs.quietHours
                      ? 'bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}>
                    <Moon size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                        {t('quietHoursLabel')}
                      </h4>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        prefs.quietHours
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                          : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {prefs.quietHours ? tr('Active', 'Shaqaynaya', 'مفعّل', 'በርቷል') : tr('Off', 'Damsan', 'متوقف', 'ጠፍቷል')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {t('quietHoursDesc')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.quietHours}
                  aria-label={t('quietHoursLabel')}
                  onClick={() => setPrefs(prev => ({ ...prev, quietHours: !prev.quietHours }))}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    prefs.quietHours ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      prefs.quietHours ? (isRTL ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <Button
                onClick={handleSavePreferences}
                className="h-12 md:h-[68px] rounded-xl px-6 font-bold text-xs tracking-wide shadow-sm shadow-emerald-600/20 bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
              >
                {isPrefsSaved ? <Check size={16} /> : <Save size={16} />}
                <span>{isPrefsSaved ? t('savedBtn') : t('savePreferencesBtn')}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
