import React, { useState, useMemo, useEffect, useTransition, useRef, useCallback, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import medicalBgPattern from './src/assets/images/medical_bg_pattern_1794326855873.jpg';
import { 
  LayoutDashboard, 
  Users, 
  Stethoscope, 
  CalendarDays, 
  Settings as SettingsIcon,
  Menu,
  X,
  LogOut,
  ShieldAlert,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Briefcase,
  Wallet,
  HeartPulse,
  ShieldCheck,
  Building2,
  Clock,
  Play,
  Square,
  Languages,
  Lock,
  Sun,
  Moon,
  Monitor,
  NotebookPen,
  Loader2
} from 'lucide-react';
import { DataProvider, useData } from './services/dataService';
import { getInitialsAvatar } from './constants';
import { Login } from './pages/Login';
import { OfflineStatusBanner } from './components/OfflineStatusBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { LanguageSelector } from './components/LanguageSelector';
import { ThemeDropdown } from './components/ThemeDropdown';
import { Button } from './components/ui';
import { SplashScreen } from './components/SplashScreen';
import { useInactivityTimeout } from './hooks/useInactivityTimeout';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useOfflineSync } from './hooks/useOfflineSync';
import { getUniversityDisplayName } from './types';
import { AppErrorBoundary } from './components/AppErrorBoundary';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstError) {
      // Retry once after a short delay for transient mobile network / SW transitions
      await new Promise(resolve => setTimeout(resolve, 400));
      try {
        return await importer();
      } catch (secondError) {
        try {
          const guardKey = 'medi_bridge_lazy_chunk_reloaded';
          const lastReload = Number(sessionStorage.getItem(guardKey) || '0');
          const now = Date.now();
          if (!lastReload || now - lastReload > 30_000) {
            sessionStorage.setItem(guardKey, String(now));
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
        } catch {
          // Fall through to AppErrorBoundary if sessionStorage is restricted
        }
        throw secondError || firstError;
      }
    }
  });
}

const loadLandingPage = () => import('./pages/Landing').then(m => ({ default: m.Landing }));
const Landing = lazyWithRetry(loadLandingPage);
const Dashboard = lazyWithRetry(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Notes = lazyWithRetry(() => import('./pages/Notes').then(m => ({ default: m.Notes })));
const Patients = lazyWithRetry(() => import('./pages/Patients').then(m => ({ default: m.Patients })));
const Appointments = lazyWithRetry(() => import('./pages/Appointments').then(m => ({ default: m.Appointments })));
const DoctorsTranslators = lazyWithRetry(() => import('./pages/Translators').then(m => ({ default: m.DoctorsTranslators })));
const Hospitals = lazyWithRetry(() => import('./pages/Hospitals').then(m => ({ default: m.Hospitals })));
const Finance = lazyWithRetry(() => import('./pages/Finance').then(m => ({ default: m.Finance })));
const Settings = lazyWithRetry(() => import('./pages/Settings').then(m => ({ default: m.Settings })));
const Management = lazyWithRetry(() => import('./pages/Management').then(m => ({ default: m.Management })));
const Notifications = lazyWithRetry(() => import('./pages/Notifications').then(m => ({ default: m.Notifications })));
const HR = lazyWithRetry(() => import('./pages/HR').then(m => ({ default: m.HR })));

const RouteFallback: React.FC<{ fullScreen?: boolean }> = ({ fullScreen = false }) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 w-full text-slate-500 dark:text-slate-300 ${
      fullScreen ? 'min-h-[100dvh] bg-white dark:bg-slate-950' : 'min-h-[240px]'
    }`}
  >
    <Loader2 size={26} className="animate-spin text-[var(--color-primary)]" />
  </div>
);

type View =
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

const AuthenticatedLayout: React.FC<{ showSplash: boolean; onSplashComplete: () => void }> = ({
  showSplash,
  onSplashComplete,
}) => {
  const { 
    userProfile, isAuthenticated, logout, canAccessPage, canAccessTab, canPerformAction,
    notifications, currentUser, t, theme, setThemeMode,
    universityInfo, addNotification, logAction,
    patients, hospitals, translators, appointments, notes,
    transactions, accountingPeriods, instructors, leaveRequests, jobVacancies, staffAttendance,
    systemUsers, roleDefinitions, auditLogs,
    activeUserShift, startUserShift, endUserShift
  } = useData();

  const { isOnline } = useOnlineStatus();
  const { pendingCount, isSyncing } = useOfflineSync();

  // Monitor user inactivity and automatically trigger logout after 15 minutes
  useInactivityTimeout({
    timeoutMs: 15 * 60 * 1000,
    enabled: isAuthenticated,
    onTimeout: () => {
      if (currentUser) {
        logAction('SECURITY_EVENT', 'Authentication', `Automatic session logout after 15 minutes of inactivity for ${currentUser.fullName}.`);
      }
      addNotification({
        title: 'Session Timeout',
        message: 'You have been automatically logged out due to 15 minutes of inactivity for PHI security compliance.',
        type: 'warning'
      });
      logout();
    }
  });
  
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<View | null>(null);
  
  const [currentView, setCurrentView] = useState<View>(() => {
    const defaultPages: View[] = ['dashboard', 'notes', 'patients', 'appointments', 'doctors-translators', 'hospitals', 'finance', 'hr', 'management'];
    for (const page of defaultPages) {
      if (canAccessPage(page)) return page;
    }
    return 'dashboard';
  });

  const displayedView = activeTab || currentView;

  // Watch for login events to ensure user is on an allowed page
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      if (!canAccessPage(currentView) && currentView !== 'settings' && currentView !== 'notifications') {
        const defaultPages: View[] = ['dashboard', 'notes', 'patients', 'appointments', 'doctors-translators', 'hospitals', 'finance', 'hr', 'management'];
        const firstAllowed = defaultPages.find(p => canAccessPage(p)) || 'settings';
        setCurrentView(firstAllowed);
        setActiveTab(null);
      }
    }
  }, [isAuthenticated, currentUser?.id, currentView, canAccessPage]);
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [shiftNowMs, setShiftNowMs] = useState(() => Date.now());
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const mainContentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isUserMenuOpen || !activeUserShift) return;
    setShiftNowMs(Date.now());
    const id = window.setInterval(() => setShiftNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isUserMenuOpen, activeUserShift]);

  const isSearchAllowedRef = useRef(true);

  useEffect(() => {
    setGlobalSearch('');
    setIsSearchOpen(false);
  }, [displayedView]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (isSearchAllowedRef.current) {
          searchInputRef.current?.focus();
          setIsSearchOpen(true);
        }
      } else if (event.key === 'Escape') {
        setIsSearchOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const unreadNotifications = notifications.filter(n => !n.isRead).length;

  const navItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard, category: t('overview') },
    { id: 'notes', label: t('notes'), icon: NotebookPen, category: t('overview') },
    { id: 'patients', label: t('patients'), icon: Users, category: t('academic') },
    { id: 'appointments', label: t('appointments'), icon: CalendarDays, category: t('academic') },
    { id: 'doctors-translators', label: t('doctors-translators'), icon: Languages, category: t('academic') },
    { id: 'hospitals', label: t('hospitals'), icon: Building2, category: t('academic') },
    { id: 'finance', label: t('finance'), icon: Wallet, category: t('operations') },
    { id: 'hr', label: t('hr'), icon: Briefcase, category: t('operations') },
    { id: 'management', label: t('management'), icon: ShieldAlert, category: t('system') },
    { id: 'settings', label: t('settings'), icon: SettingsIcon, category: t('system') },
  ];

  const visibleNavItems = navItems.filter(item => {
    if (sidebarSearch && !item.label.toLowerCase().includes(sidebarSearch.toLowerCase())) return false;
    if (item.id === 'settings' || item.id === 'notifications') return true;
    return canAccessPage(item.id);
  });

  const mobileTabItems = useMemo(() => {
    const lang = theme.language;
    const pick = (en: string, so: string, ar: string, am: string) =>
      lang === 'so' ? so : lang === 'ar' ? ar : lang === 'am' ? am : en;

    const candidates: Array<{ id: View; shortLabel: string; fullLabel: string; icon: React.ComponentType<any> }> = [
      { id: 'dashboard', shortLabel: pick('Dashboard', 'Dashboard', 'الرئيسية', 'ዳሽቦርድ'), fullLabel: t('dashboard'), icon: LayoutDashboard },
      { id: 'patients', shortLabel: pick('Patients', 'Bukaannada', 'المرضى', 'ታካሚዎች'), fullLabel: t('patients'), icon: Users },
      { id: 'finance', shortLabel: pick('Finance', 'Maaliyadda', 'المالية', 'ፋይናንስ'), fullLabel: t('finance'), icon: Wallet },
      { id: 'settings', shortLabel: pick('Settings', 'Dejinta', 'الإعدادات', 'ቅንብሮች'), fullLabel: t('settings'), icon: SettingsIcon },
    ];

    return candidates.filter(item => item.id === 'settings' || canAccessPage(item.id));
  }, [theme.language, t, canAccessPage]);

  // Group items for display if expanded and no search
  const groupedItems = useMemo(() => {
    if (sidebarSearch || isSidebarCollapsed) return { 'All': visibleNavItems };
    return visibleNavItems.reduce((acc, item) => {
      const cat = item.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {} as Record<string, typeof navItems>);
  }, [visibleNavItems, sidebarSearch, isSidebarCollapsed]);

  const canReadTab = (pageId: string, tabId: string): boolean => {
    return canAccessPage(pageId) && canAccessTab(pageId, tabId) && canPerformAction(pageId, tabId, 'read');
  };

  const searchScopeInfo = useMemo(() => {
    const lang = theme.language;
    const trText = (en: string, so: string, ar: string, am: string) =>
      lang === 'so' ? so : lang === 'ar' ? ar : lang === 'am' ? am : en;

    const currentPageLabel =
      navItems.find(item => item.id === displayedView)?.label ||
      (displayedView === 'notifications' ? t('systemAlerts') : t('dashboard'));

    let allowed = false;
    switch (displayedView) {
      case 'dashboard':
        allowed = canReadTab('dashboard', 'Summary');
        break;
      case 'notes':
        allowed = canReadTab('notes', 'My Workspace');
        break;
      case 'patients':
        allowed = canReadTab('patients', 'Patient Registry');
        break;
      case 'appointments':
        allowed = canReadTab('appointments', 'Schedule & Queue');
        break;
      case 'doctors-translators':
        allowed = canReadTab('doctors-translators', 'Medical Translators');
        break;
      case 'hospitals':
        allowed = canReadTab('hospitals', 'Hospital Network');
        break;
      case 'finance':
        allowed =
          canReadTab('finance', 'Current Payments') ||
          canReadTab('finance', 'Find Trans History') ||
          canReadTab('finance', 'Money Summary') ||
          canReadTab('finance', 'Closing the Month');
        break;
      case 'hr':
        allowed =
          canReadTab('hr', 'Employees') ||
          canReadTab('hr', 'Dashboard') ||
          canReadTab('hr', 'Attendance') ||
          canReadTab('hr', 'Leave Management') ||
          canReadTab('hr', 'Recruitment') ||
          canReadTab('hr', 'Payroll');
        break;
      case 'management':
        allowed =
          canReadTab('management', 'System Users') ||
          canReadTab('management', 'Roles & Powers') ||
          canReadTab('management', 'History Actions') ||
          canReadTab('management', 'Security Audit');
        break;
      case 'notifications':
      case 'settings':
        allowed = true;
        break;
      default:
        allowed = false;
    }

    const restrictedPlaceholder = trText(
      `Search disabled in ${currentPageLabel} for your role`,
      `Raadinta ${currentPageLabel} looma oggola role-kaaga`,
      `البحث في ${currentPageLabel} غير متاح لدورك الحالي`,
      `በ${currentPageLabel} ውስጥ ፍለጋ ለሚናዎ አልተፈቀደም`
    );

    const activePlaceholderByView: Record<View, string> = {
      dashboard: trText(
        'Search authorized modules...',
        'Raadi qaybaha nidaamka...',
        'ابحث في الأقسام المصرح بها...',
        'የተፈቀዱ ክፍሎችን ይፈልጉ...'
      ),
      notes: trText(
        'Search saved notes, reminders, or checklists...',
        'Raadi xusuus-qorkaaga, xasuusinta, ama liiska...',
        'ابحث في الملاحظات والتذكيرات...',
        'ማስታወሻዎችን እና አስታዋሾችን ይፈልጉ...'
      ),
      patients: trText(
        'Search patients by name, ID, phone, or diagnosis...',
        'Raadi bukaan magac, ID, taleefan, ama xanuun...',
        'ابحث عن مريض بالاسم أو الرقم أو التشخيص...',
        'ታካሚን በስም፣ መለያ፣ ስልክ ወይም ምርመራ ይፈልጉ...'
      ),
      appointments: trText(
        'Search appointments by patient, doctor, code, or status...',
        'Raadi ballan bukaan, dhakhtar, koodh, ama xaalad...',
        'ابحث في المواعيد بالمريض أو الطبيب أو الحالة...',
        'ቀጠሮን በታካሚ፣ ሐኪም ወይም ሁኔታ ይፈልጉ...'
      ),
      'doctors-translators': trText(
        'Search interpreters by name, code, or language pair...',
        'Raadi turjubaan magac, koodh, ama luqadaha...',
        'ابحث عن مترجم بالاسم أو الرمز أو اللغة...',
        'ተርጓሚን በስም፣ ኮድ ወይም ቋንቋ ይፈልጉ...'
      ),
      hospitals: trText(
        'Search hospitals by name, city, country, or department...',
        'Raadi cisbitaal magac, magaalo, dal, ama waax...',
        'ابحث عن مستشفى بالاسم أو المدينة أو القسم...',
        'ሆስፒታልን በስም፣ ከተማ ወይም ክፍል ይፈልጉ...'
      ),
      finance: trText(
        'Search invoices, payments, references, or periods...',
        'Raadi biilal, lacag-bixinno, tixraac, ama xiritaan...',
        'ابحث في الفواتير والمدفوعات والمراجع...',
        'ደረሰኞችን፣ ክፍያዎችን ወይም ማጣቀሻዎችን ይፈልጉ...'
      ),
      hr: trText(
        'Search staff, attendance, leave requests, or payroll...',
        'Raadi shaqaale, joogitaan, fasax, ama mushahar...',
        'ابحث في الموظفين والحضور والإجازات والرواتب...',
        'ሰራተኞችን፣ ክትትልን ወይም ደመወዝን ይፈልጉ...'
      ),
      management: trText(
        'Search users, roles, or audit activity logs...',
        'Raadi isticmaaleyaal, awoodaha role-ka, ama diiwaanka...',
        'ابحث في المستخدمين والأدوار وسجلات التدقيق...',
        'ተጠቃሚዎችን፣ ሚናዎችን ወይም የኦዲት መዝገብን ይፈልጉ...'
      ),
      notifications: trText(
        'Search alerts and system notifications...',
        'Raadi digniinaha iyo ogeysiisyada nidaamka...',
        'ابحث في التنبيهات وإشعارات النظام...',
        'ማንቂያዎችን እና ማሳወቂያዎችን ይፈልጉ...'
      ),
      settings: trText(
        'Search profile, appearance, or system settings...',
        'Raadi xogtaada, muuqaalka, ama dejinta nidaamka...',
        'ابحث في الملف الشخصي أو المظهر أو الإعدادات...',
        'መገለጫ፣ ገጽታ ወይም የስርዓት ቅንብሮችን ይፈልጉ...'
      )
    };

    return {
      allowed,
      currentPageLabel,
      placeholder: allowed ? activePlaceholderByView[displayedView] : restrictedPlaceholder
    };
  }, [displayedView, theme.language, t, canAccessPage, canAccessTab, canPerformAction, navItems]);

  isSearchAllowedRef.current = searchScopeInfo.allowed;
  const globalSearchPlaceholder = searchScopeInfo.placeholder;

  const globalSearchResults = useMemo(() => {
    if (!searchScopeInfo.allowed) return [];
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      view: View;
      icon: React.ElementType;
    }> = [];

    if (displayedView === 'notes') {
      if (canReadTab('notes', 'My Workspace')) {
        const uid = currentUser?.id || currentUser?.username || 'current-user';
        notes
          .filter(
            n =>
              (n.userId === uid || n.visibility === 'Team') &&
              ((n.title || '').toLowerCase().includes(q) ||
                (n.content || '').toLowerCase().includes(q) ||
                (n.type || '').toLowerCase().includes(q) ||
                (n.authorName || '').toLowerCase().includes(q))
          )
          .slice(0, 10)
          .forEach(n => {
            results.push({
              id: `note-${n.id}`,
              title: n.title,
              subtitle: `${n.type} • ${n.reminderDate || n.visibility}${n.isCompleted ? ' • Done' : ''}`,
              badge: t('notes'),
              view: 'notes',
              icon: NotebookPen
            });
          });
      }
      return results;
    }

    if (displayedView === 'patients') {
      if (canReadTab('patients', 'Patient Registry')) {
        patients
          .filter(
            p =>
              (p.fullName || `${p.firstName || ''} ${p.lastName || ''}`).toLowerCase().includes(q) ||
              (p.patientCode || '').toLowerCase().includes(q) ||
              (p.phone || '').toLowerCase().includes(q) ||
              (p.primaryCondition || '').toLowerCase().includes(q) ||
              (p.chiefComplaint || '').toLowerCase().includes(q) ||
              (p.specialtyRequired || p.requiredSpecialty || '').toLowerCase().includes(q) ||
              (p.destinationHospital || '').toLowerCase().includes(q) ||
              (p.city || p.countryCity || '').toLowerCase().includes(q) ||
              (p.caseStatus || '').toLowerCase().includes(q)
          )
          .slice(0, 10)
          .forEach(p => {
            results.push({
              id: `pt-${p.id}`,
              title: p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || p.patientCode,
              subtitle: `${p.patientCode} • ${p.primaryCondition || p.chiefComplaint || p.specialtyRequired || p.requiredSpecialty || p.caseStatus}`,
              badge: t('patients'),
              view: 'patients',
              icon: Users
            });
          });
      }
      return results;
    }

    if (displayedView === 'appointments') {
      if (canReadTab('appointments', 'Schedule & Queue')) {
        appointments
          .filter(
            a =>
              (a.patientName || '').toLowerCase().includes(q) ||
              (a.doctorName || '').toLowerCase().includes(q) ||
              (a.translatorName || '').toLowerCase().includes(q) ||
              (a.appointmentCode || '').toLowerCase().includes(q) ||
              (a.specialty || '').toLowerCase().includes(q) ||
              (a.icd10Code || '').toLowerCase().includes(q) ||
              (a.type || '').toLowerCase().includes(q) ||
              (a.status || '').toLowerCase().includes(q) ||
              (a.roomOrLink || '').toLowerCase().includes(q)
          )
          .slice(0, 10)
          .forEach(a => {
            results.push({
              id: `apt-${a.id}`,
              title: `${a.patientName} — ${a.doctorName}`,
              subtitle: `${a.appointmentCode} • ${a.date} (${a.time}) • ${a.status}`,
              badge: t('appointments'),
              view: 'appointments',
              icon: CalendarDays
            });
          });
      }
      return results;
    }

    if (displayedView === 'doctors-translators') {
      if (canReadTab('doctors-translators', 'Medical Translators')) {
        translators
          .filter(
            tr =>
              (tr.fullName || `${tr.firstName || ''} ${tr.lastName || ''}`).toLowerCase().includes(q) ||
              (tr.translatorCode || '').toLowerCase().includes(q) ||
              (tr.email || '').toLowerCase().includes(q) ||
              (tr.certificationLevel || '').toLowerCase().includes(q) ||
              (tr.status || '').toLowerCase().includes(q) ||
              (tr.languagePairs || []).some(lp => lp.toLowerCase().includes(q)) ||
              (tr.medicalDomains || []).some(dom => dom.toLowerCase().includes(q))
          )
          .slice(0, 10)
          .forEach(tr => {
            results.push({
              id: `tr-${tr.id}`,
              title: tr.fullName || `${tr.firstName || ''} ${tr.lastName || ''}`.trim() || tr.translatorCode,
              subtitle: `${tr.translatorCode} • ${(tr.languagePairs || []).join(', ')} • ${tr.status}`,
              badge: t('doctors-translators'),
              view: 'doctors-translators',
              icon: Languages
            });
          });
      }
      return results;
    }

    if (displayedView === 'hospitals') {
      if (canReadTab('hospitals', 'Hospital Network')) {
        hospitals
          .filter(
            h =>
              h.name.toLowerCase().includes(q) ||
              (h.shortName || '').toLowerCase().includes(q) ||
              h.hospitalCode.toLowerCase().includes(q) ||
              h.city.toLowerCase().includes(q) ||
              h.country.toLowerCase().includes(q) ||
              h.type.toLowerCase().includes(q) ||
              (h.departments || []).some(d => d.name.toLowerCase().includes(q))
          )
          .slice(0, 10)
          .forEach(h => {
            results.push({
              id: `hosp-${h.id}`,
              title: h.name,
              subtitle: `${h.hospitalCode} • ${h.city}, ${h.country} • ${h.departments?.length || 0} depts`,
              badge: t('hospitals'),
              view: 'hospitals',
              icon: Building2
            });
          });
      }
      return results;
    }

    if (displayedView === 'finance') {
      const canReadFinanceTx =
        canReadTab('finance', 'Current Payments') ||
        canReadTab('finance', 'Find Trans History') ||
        canReadTab('finance', 'Money Summary');
      if (canReadFinanceTx) {
        transactions
          .filter(
            tx =>
              (tx.description || '').toLowerCase().includes(q) ||
              (tx.relatedName || '').toLowerCase().includes(q) ||
              (tx.category || '').toLowerCase().includes(q) ||
              (tx.reference || '').toLowerCase().includes(q) ||
              (tx.paymentMethod || '').toLowerCase().includes(q) ||
              (tx.type || '').toLowerCase().includes(q)
          )
          .slice(0, 7)
          .forEach(tx => {
            results.push({
              id: `tx-${tx.id}`,
              title: tx.relatedName ? `${tx.relatedName} — ${tx.category}` : tx.description,
              subtitle: `${tx.date} • ${tx.type} • $${tx.amount.toLocaleString()}${tx.paymentMethod ? ` (${tx.paymentMethod})` : ''}`,
              badge: tx.type,
              view: 'finance',
              icon: Wallet
            });
          });
      }
      if (canReadTab('finance', 'Closing the Month')) {
        accountingPeriods
          .filter(
            ap =>
              ap.name.toLowerCase().includes(q) ||
              ap.startDate.toLowerCase().includes(q) ||
              ap.endDate.toLowerCase().includes(q)
          )
          .slice(0, 3)
          .forEach(ap => {
            results.push({
              id: `ap-${ap.id}`,
              title: ap.name,
              subtitle: `${ap.startDate} → ${ap.endDate} • ${ap.status}`,
              badge: 'Closing the Month',
              view: 'finance',
              icon: Wallet
            });
          });
      }
      return results.slice(0, 10);
    }

    if (displayedView === 'hr') {
      if (canReadTab('hr', 'Employees') || canReadTab('hr', 'Dashboard')) {
        instructors
          .filter(
            emp =>
              `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(q) ||
              (emp.email || '').toLowerCase().includes(q) ||
              (emp.subject || '').toLowerCase().includes(q) ||
              (emp.faculty || '').toLowerCase().includes(q) ||
              (emp.status || '').toLowerCase().includes(q)
          )
          .slice(0, 4)
          .forEach(emp => {
            results.push({
              id: `hr-emp-${emp.id}`,
              title: `${emp.firstName} ${emp.lastName}`,
              subtitle: `${emp.subject || emp.program} • ${emp.faculty} • ${emp.status}`,
              badge: 'Employees',
              view: 'hr',
              icon: Briefcase
            });
          });
      }
      if (canReadTab('hr', 'Attendance')) {
        staffAttendance
          .filter(
            att =>
              (att.staffName || '').toLowerCase().includes(q) ||
              (att.staffRole || '').toLowerCase().includes(q) ||
              (att.department || '').toLowerCase().includes(q) ||
              (att.shiftName || '').toLowerCase().includes(q) ||
              (att.status || '').toLowerCase().includes(q)
          )
          .slice(0, 2)
          .forEach(att => {
            results.push({
              id: `hr-att-${att.id}`,
              title: att.staffName,
              subtitle: `${att.date} • ${att.shiftName || 'Shift'} • ${att.status}`,
              badge: 'Attendance',
              view: 'hr',
              icon: Clock
            });
          });
      }
      if (canReadTab('hr', 'Leave Management')) {
        leaveRequests
          .filter(
            lr =>
              lr.type.toLowerCase().includes(q) ||
              lr.reason.toLowerCase().includes(q) ||
              lr.status.toLowerCase().includes(q)
          )
          .slice(0, 2)
          .forEach(lr => {
            results.push({
              id: `hr-lv-${lr.id}`,
              title: `${lr.type} Leave (${lr.days}d)`,
              subtitle: `${lr.startDate} → ${lr.endDate} • ${lr.status}`,
              badge: 'Leave Management',
              view: 'hr',
              icon: Briefcase
            });
          });
      }
      if (canReadTab('hr', 'Recruitment')) {
        jobVacancies
          .filter(
            jv =>
              jv.title.toLowerCase().includes(q) ||
              jv.department.toLowerCase().includes(q) ||
              jv.location.toLowerCase().includes(q) ||
              jv.status.toLowerCase().includes(q)
          )
          .slice(0, 2)
          .forEach(jv => {
            results.push({
              id: `hr-job-${jv.id}`,
              title: jv.title,
              subtitle: `${jv.department} • ${jv.location} • ${jv.status}`,
              badge: 'Recruitment',
              view: 'hr',
              icon: Briefcase
            });
          });
      }
      if (canReadTab('hr', 'Payroll')) {
        transactions
          .filter(
            tx =>
              tx.type === 'Payroll' &&
              ((tx.relatedName || '').toLowerCase().includes(q) ||
                (tx.description || '').toLowerCase().includes(q) ||
                (tx.category || '').toLowerCase().includes(q))
          )
          .slice(0, 2)
          .forEach(tx => {
            results.push({
              id: `hr-pay-${tx.id}`,
              title: tx.relatedName || tx.description,
              subtitle: `${tx.date} • Payroll • $${tx.amount.toLocaleString()}`,
              badge: 'Payroll',
              view: 'hr',
              icon: Wallet
            });
          });
      }
      return results.slice(0, 10);
    }

    if (displayedView === 'management') {
      if (canReadTab('management', 'System Users')) {
        systemUsers
          .filter(
            u =>
              u.fullName.toLowerCase().includes(q) ||
              u.username.toLowerCase().includes(q) ||
              u.email.toLowerCase().includes(q) ||
              u.role.toLowerCase().includes(q) ||
              u.status.toLowerCase().includes(q)
          )
          .slice(0, 4)
          .forEach(u => {
            results.push({
              id: `mgmt-usr-${u.id}`,
              title: u.fullName,
              subtitle: `@${u.username} • ${u.role} • ${u.status}`,
              badge: 'System Users',
              view: 'management',
              icon: Users
            });
          });
      }
      if (canReadTab('management', 'Roles & Powers')) {
        roleDefinitions
          .filter(r => r.name.toLowerCase().includes(q))
          .slice(0, 3)
          .forEach(r => {
            results.push({
              id: `mgmt-role-${r.id}`,
              title: r.name,
              subtitle: `${Object.keys(r.capabilities || {}).length} authorized pages`,
              badge: 'Roles & Powers',
              view: 'management',
              icon: ShieldCheck
            });
          });
      }
      const canReadHistory = canReadTab('management', 'History Actions');
      const canReadSecurity = canReadTab('management', 'Security Audit');
      if (canReadHistory || canReadSecurity) {
        auditLogs
          .filter(log => {
            const isSecurityLog =
              log.action === 'SECURITY_EVENT' ||
              log.action === 'ACCOUNT_LOCK' ||
              log.action === 'PERMISSION_CHANGE' ||
              log.status === 'Failed' ||
              log.status === 'Warning' ||
              log.status === 'Flagged';
            if (isSecurityLog && !canReadSecurity) return false;
            if (!isSecurityLog && !canReadHistory) return false;
            return (
              log.username.toLowerCase().includes(q) ||
              log.action.toLowerCase().includes(q) ||
              log.entity.toLowerCase().includes(q) ||
              log.details.toLowerCase().includes(q) ||
              (log.affectedNode || '').toLowerCase().includes(q)
            );
          })
          .slice(0, 4)
          .forEach(log => {
            const isSecurityLog =
              log.action === 'SECURITY_EVENT' ||
              log.action === 'ACCOUNT_LOCK' ||
              log.action === 'PERMISSION_CHANGE' ||
              log.status === 'Failed' ||
              log.status === 'Warning' ||
              log.status === 'Flagged';
            results.push({
              id: `mgmt-log-${log.id}`,
              title: `${log.action} • ${log.entity}`,
              subtitle: `${log.username} — ${log.details}`,
              badge: isSecurityLog ? 'Security Audit' : 'History Actions',
              view: 'management',
              icon: ShieldAlert
            });
          });
      }
      return results.slice(0, 10);
    }

    if (displayedView === 'notifications') {
      notifications
        .filter(
          n =>
            n.title.toLowerCase().includes(q) ||
            n.message.toLowerCase().includes(q) ||
            n.type.toLowerCase().includes(q)
        )
        .slice(0, 10)
        .forEach(n => {
          results.push({
            id: `notif-${n.id}`,
            title: n.title,
            subtitle: n.message,
            badge: n.type,
            view: 'notifications',
            icon: Bell
          });
        });
      return results;
    }

    if (displayedView === 'settings') {
      const settingsSections = [
        { id: 'personal', title: 'Personal Profile & Account', subtitle: userProfile.name, allowed: true },
        { id: 'appearance', title: 'Appearance & Language', subtitle: `${theme.mode} • ${theme.language.toUpperCase()}`, allowed: true },
        { id: 'system', title: 'System Preferences & Security', subtitle: 'Inactivity timeout & offline sync', allowed: true },
        {
          id: 'institution',
          title: 'Organization & Agency Profile',
          subtitle: getUniversityDisplayName(universityInfo, theme.language),
          allowed: currentUser?.role === 'Admin' || currentUser?.role === 'Chief Medical Officer'
        }
      ];
      settingsSections
        .filter(
          s =>
            s.allowed &&
            (s.title.toLowerCase().includes(q) || s.subtitle.toLowerCase().includes(q))
        )
        .forEach(s => {
          results.push({
            id: `set-${s.id}`,
            title: s.title,
            subtitle: s.subtitle,
            badge: t('settings'),
            view: 'settings',
            icon: SettingsIcon
          });
        });
      return results;
    }

    if (displayedView === 'dashboard' && canReadTab('dashboard', 'Summary')) {
      navItems
        .filter(
          item =>
            (item.id === 'settings' || canAccessPage(item.id)) &&
            (item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q) || item.category.toLowerCase().includes(q))
        )
        .slice(0, 10)
        .forEach(item => {
          results.push({
            id: `mod-${item.id}`,
            title: item.label,
            subtitle: item.category,
            badge: theme.language === 'so' ? 'Qayb' : theme.language === 'ar' ? 'قسم' : theme.language === 'am' ? 'ክፍል' : 'Module',
            view: item.id as View,
            icon: item.icon
          });
        });
    }

    return results.slice(0, 10);
  }, [
    searchScopeInfo.allowed,
    displayedView,
    globalSearch,
    patients,
    appointments,
    translators,
    hospitals,
    transactions,
    accountingPeriods,
    instructors,
    staffAttendance,
    leaveRequests,
    jobVacancies,
    systemUsers,
    roleDefinitions,
    auditLogs,
    notifications,
    notes,
    navItems,
    canAccessPage,
    canAccessTab,
    canPerformAction,
    currentUser?.id,
    currentUser?.username,
    currentUser?.role,
    userProfile.name,
    universityInfo,
    t,
    theme.language,
    theme.mode
  ]);

  // Ensure current view is valid for the user
  useEffect(() => {
    if (isAuthenticated && currentView !== 'settings' && currentView !== 'notifications' && !canAccessPage(currentView)) {
      setCurrentView('dashboard');
    }
  }, [isAuthenticated, currentView, currentUser?.role, canAccessPage]);

  const renderContent = () => {
    if (currentView !== 'settings' && currentView !== 'notifications' && !canAccessPage(currentView)) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center space-y-4 p-8">
          <div className="p-6 bg-rose-50 text-rose-600 rounded-[2.5rem] border border-rose-100 shadow-inner">
            <ShieldAlert size={64} />
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{t('accessDenied')}</h3>
          <p className="text-gray-500 max-w-md italic">
            Your clinical role <span className="font-black text-indigo-600">[{currentUser?.role || userProfile.role}]</span> does not have security clearance for this medical module.
          </p>
          <Button onClick={() => {
            setActiveTab('dashboard');
            startTransition(() => {
              setCurrentView('dashboard');
              setActiveTab(null);
            });
          }} className="rounded-2xl px-8 h-12 bg-gray-900 text-white font-black uppercase text-[10px] tracking-widest">{t('returnDashboard')}</Button>
        </div>
      );
    }

    const handleNavigateFromDashboard = (targetView: View) => {
      if (targetView !== 'settings' && targetView !== 'notifications' && !canAccessPage(targetView)) return;
      setActiveTab(targetView);
      setIsMobileMenuOpen(false);
      startTransition(() => {
        setCurrentView(targetView);
        setActiveTab(null);
      });
    };

    switch (currentView) {
      case 'dashboard': return <Dashboard onNavigate={handleNavigateFromDashboard} />;
      case 'notes': return <Notes />;
      case 'patients': return <Patients />;
      case 'appointments': return <Appointments />;
      case 'doctors-translators': return <DoctorsTranslators />;
      case 'hospitals': return <Hospitals />;
      case 'finance': return <Finance />;
      case 'hr': return <HR />;
      case 'notifications': return <Notifications />;
      case 'management': return <Management />;
      case 'settings': return <Settings />;
      default: return <Dashboard onNavigate={handleNavigateFromDashboard} />;
    }
  };

  const isRTL = theme.language === 'ar';

  return (
    <>
      <OfflineStatusBanner lang={theme.language} />
      {showSplash && <SplashScreen onComplete={onSplashComplete} />}
      <div className="fixed inset-0 flex h-[100dvh] bg-gray-50 dark:bg-slate-900 overflow-hidden" dir={isRTL ? 'rtl' : 'ltr'}>
        {/* Full-screen Medical Background Pattern Watermark */}
        <div 
          className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-[0.04] dark:opacity-[0.14] transition-opacity duration-300 mix-blend-multiply dark:mix-blend-screen" 
          style={{ backgroundImage: `url(${medicalBgPattern})` }} 
        />
        {isMobileMenuOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />}
      
      {/* Sidebar */}
      <aside 
        className={`
          fixed lg:static inset-y-0 ${isRTL ? 'right-0 border-l' : 'left-0 border-r'} z-50 
          bg-slate-950 dark:bg-slate-950 border-slate-800 dark:border-slate-800 
          pt-safe-header pb-safe-nav lg:pt-0 lg:pb-0
          transform transition-all duration-300 ease-in-out flex flex-col 
          ${isMobileMenuOpen ? 'translate-x-0 w-80' : isRTL ? 'lg:translate-x-0 translate-x-full' : 'lg:translate-x-0 -translate-x-full'}
          ${isSidebarCollapsed && !isMobileMenuOpen ? 'lg:w-24' : 'lg:w-80'}
        `}
      >
        {/* Sidebar Header */}
        <div className={`flex items-center h-24 border-b border-slate-800 shrink-0 relative ${isSidebarCollapsed && !isMobileMenuOpen ? 'justify-center px-0' : 'justify-between px-8'}`}>
          <div className="flex items-center gap-4 overflow-hidden">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-indigo-500/20 overflow-hidden">
              {universityInfo?.logoUrl ? (
                <img src={universityInfo.logoUrl} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <HeartPulse size={26} className="text-white" />
              )}
            </div>
            <div className={`flex flex-col transition-opacity duration-200 ${isSidebarCollapsed && !isMobileMenuOpen ? 'opacity-0 w-0 hidden' : 'opacity-100'}`}>
              <span className="text-sm font-black tracking-tight text-white leading-none truncate max-w-[190px]" title={getUniversityDisplayName(universityInfo, theme?.language)}>
                {getUniversityDisplayName(universityInfo, theme?.language)}
              </span>
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-blue-400 mt-2 truncate max-w-[165px]" title={t('enterprise')}>
                {t('enterprise')}
              </span>
            </div>
          </div>
          
          <button 
            onClick={() => setIsMobileMenuOpen(false)} 
            aria-label="Close mobile menu"
            className="lg:hidden rounded-full bg-white text-slate-900 flex items-center justify-center shadow-md hover:bg-slate-100 active:scale-90 transition-all cursor-pointer shrink-0"
            style={{ width: '23px', height: '22px', marginLeft: '10px', marginRight: '-17px', marginTop: '-24px' }}
          >
            <X size={15} strokeWidth={2.5} className="text-slate-900 m-0" />
          </button>
          
          {/* Desktop Collapse Toggle */}
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
            title={isSidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
            className={`hidden lg:flex absolute ${isRTL ? '-left-3 rotate-180' : '-right-3'} top-1/2 -translate-y-1/2 w-6 h-6 bg-slate-900 border border-slate-700 rounded-full items-center justify-center text-slate-400 hover:text-white hover:border-slate-500 shadow-sm transition-all z-50`}
          >
            {isSidebarCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
          </button>
        </div>
        
        {/* Quick Search */}
        {!isSidebarCollapsed && !isMobileMenuOpen && (
          <div className="px-6 pt-8 pb-4">
            <div className="relative group">
              <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors`} size={16} />
              <input 
                type="text" 
                placeholder={t('findModule')}
                className={`w-full ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} py-3 bg-slate-900 rounded-2xl border border-slate-800 text-slate-300 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all`}
                value={sidebarSearch}
                onChange={e => setSidebarSearch(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Nav Items */}
        <div className="flex-1 overflow-y-auto custom-scrollbar py-6 px-4 space-y-8">
           {Object.entries(groupedItems).map(([category, items]) => (items as typeof navItems).length > 0 && (
             <div key={category}>
               {!isSidebarCollapsed && !sidebarSearch && (
                 <p className="px-5 mb-3 text-[10px] font-black text-slate-600 uppercase tracking-widest">{category}</p>
               )}
               <nav className="space-y-1">
                 {(items as typeof navItems).map((item) => {
                   const Icon = item.icon;
                   const isActive = displayedView === item.id;
                   const collapsed = isSidebarCollapsed && !isMobileMenuOpen;
                   return (
                     <button 
                       key={item.id} 
                       onClick={() => { 
                           setActiveTab(item.id as View);
                           setIsMobileMenuOpen(false); 
                           startTransition(() => {
                               setCurrentView(item.id as View);
                               setActiveTab(null);
                           });
                       }} 
                       title={collapsed ? item.label : ''}
                       className={`
                         w-full flex items-center transition-all group relative
                         ${collapsed 
                           ? 'justify-center p-3 rounded-2xl' 
                           : 'justify-between px-4 py-3 rounded-2xl'
                         }
                         ${isActive 
                           ? 'text-white shadow-lg' 
                           : 'text-slate-500 hover:bg-slate-900 hover:text-white'
                         }
                       `}
                       style={isActive ? { backgroundColor: theme?.primaryColor || '#1e40af', boxShadow: `0 10px 25px ${(theme?.primaryColor || '#1e40af')}33` } : {}}
                     >
                       <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
                         <Icon 
                            size={collapsed ? 22 : 18} 
                            strokeWidth={isActive ? 2.5 : 2} 
                            className={`transition-transform duration-300 shrink-0`} 
                         />
                         {!collapsed && (
                           <span className={`font-semibold text-sm tracking-wide transition-all truncate`}>
                             {item.label}
                           </span>
                         )}
                       </div>
                       
                       {!collapsed && isActive && (
                          <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0"></div>
                       )}
                       
                       {/* Collapsed Active Indicator */}
                       {collapsed && isActive && (
                          <div className={`absolute ${isRTL ? 'right-0 rounded-l-full' : 'left-0 rounded-r-full'} top-1/2 -translate-y-1/2 w-1 h-8`} style={{ backgroundColor: theme?.primaryColor || '#1e40af' }}></div>
                       )}
                     </button>
                   );
                 })}
               </nav>
             </div>
           ))}
        </div>
      </aside>
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-gray-50/50 dark:bg-slate-900/50 relative">
        <header className="pt-safe-header lg:pt-0 min-h-[4rem] sm:min-h-[4.75rem] lg:h-24 bg-white/85 dark:bg-slate-800/85 backdrop-blur-md border-b border-gray-200 dark:border-slate-700 flex items-center justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-6 lg:px-8 shrink-0 z-30">
          <div className="flex items-center gap-2.5 sm:gap-4 flex-1 max-w-2xl py-2 lg:py-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl bg-gray-50 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-600 shrink-0 cursor-pointer transition-colors"
            >
              <Menu size={21} />
            </button>
            <div ref={searchRef} className="relative flex-1 w-full">
              <div className="relative group flex items-center">
                {searchScopeInfo.allowed ? (
                  <Search
                    size={18}
                    className={`absolute ${isRTL ? 'right-4' : 'left-4'} text-gray-400 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors pointer-events-none`}
                  />
                ) : (
                  <Lock
                    size={16}
                    className={`absolute ${isRTL ? 'right-4' : 'left-4'} text-amber-500 transition-colors pointer-events-none`}
                  />
                )}
                <input
                  ref={searchInputRef}
                  type="text"
                  disabled={!searchScopeInfo.allowed}
                  value={searchScopeInfo.allowed ? globalSearch : ''}
                  aria-label={globalSearchPlaceholder}
                  onFocus={() => {
                    if (searchScopeInfo.allowed) setIsSearchOpen(true);
                  }}
                  onChange={e => {
                    if (!searchScopeInfo.allowed) return;
                    setGlobalSearch(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  placeholder={globalSearchPlaceholder}
                  className={`w-full ${isRTL ? 'pr-11 pl-16' : 'pl-11 pr-16'} py-2.5 sm:py-3 bg-gray-50 dark:bg-slate-900/90 hover:bg-gray-100/70 dark:hover:bg-slate-900 focus:bg-white dark:focus:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-700 text-xs sm:text-sm font-semibold text-gray-900 dark:text-white placeholder:font-medium placeholder:tracking-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed`}
                />
                {searchScopeInfo.allowed && globalSearch ? (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearch('');
                      searchInputRef.current?.focus();
                    }}
                    className={`absolute ${isRTL ? 'left-3' : 'right-3'} p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-slate-700 transition-colors`}
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-lg bg-gray-200/70 dark:bg-slate-800 text-[10px] font-black text-gray-500 dark:text-gray-400 border border-gray-300/60 dark:border-slate-700 absolute ${isRTL ? 'left-3' : 'right-3'} pointer-events-none`}>
                    {searchScopeInfo.allowed ? '⌘K' : (theme.language === 'so' ? 'Xaddidan' : 'Locked')}
                  </span>
                )}
              </div>

              {/* Page-Scoped & Role-Authorized Search Results Dropdown */}
              {isSearchOpen && searchScopeInfo.allowed && globalSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900/80 border-b border-gray-100 dark:border-slate-700/80 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {theme.language === 'so'
                        ? `Xadka: ${searchScopeInfo.currentPageLabel}`
                        : theme.language === 'ar'
                        ? `النطاق: ${searchScopeInfo.currentPageLabel}`
                        : theme.language === 'am'
                        ? `ወሰን: ${searchScopeInfo.currentPageLabel}`
                        : `Scope: ${searchScopeInfo.currentPageLabel}`}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 shrink-0">
                      <ShieldCheck size={12} />
                      <span>{currentUser?.role || userProfile.role}</span>
                    </span>
                  </div>
                  {globalSearchResults.length > 0 ? (
                    <div className="p-2 space-y-1">
                      {globalSearchResults.map(res => {
                        const ResIcon = res.icon;
                        return (
                          <button
                            key={res.id}
                            type="button"
                            onClick={() => {
                              setIsSearchOpen(false);
                              if (res.view !== displayedView) {
                                setActiveTab(res.view);
                                setGlobalSearch('');
                                startTransition(() => {
                                  setCurrentView(res.view);
                                  setActiveTab(null);
                                });
                              }
                            }}
                            className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl hover:bg-blue-50/70 dark:hover:bg-slate-700/70 transition-colors text-start group cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0 group-hover:scale-105 transition-transform">
                                <ResIcon size={16} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-black text-gray-900 dark:text-white truncate">
                                  {res.title}
                                </p>
                                <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400 truncate">
                                  {res.subtitle}
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-700 text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-300 shrink-0">
                              {res.badge}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs font-bold text-gray-400 dark:text-gray-500">
                      {theme.language === 'so'
                        ? `Wax natiijo ah lagama helin ${searchScopeInfo.currentPageLabel}`
                        : theme.language === 'ar'
                        ? `لم يتم العثور على نتائج مطابقة في ${searchScopeInfo.currentPageLabel}`
                        : theme.language === 'am'
                        ? `በ${searchScopeInfo.currentPageLabel} ውስጥ ምንም ውጤት አልተገኘም`
                        : `No authorized records found in ${searchScopeInfo.currentPageLabel}`}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
             {(!isOnline || isSyncing || pendingCount > 0) && (
               <button
                 type="button"
                 onClick={() => {
                   window.dispatchEvent(new CustomEvent('medi_bridge_open_offline_panel'));
                 }}
                 className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border text-xs font-black transition-all cursor-pointer shadow-xs hover:scale-105 active:scale-95 ${
                   !isOnline 
                     ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60 hover:bg-amber-100'
                     : isSyncing 
                     ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/60 hover:bg-blue-100'
                     : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                 }`}
                 title={theme.language === 'so' ? 'Guji si aad u furto macluumaadka offline-ka' : 'Click to open offline & sync details'}
               >
                 <span className={`w-2 h-2 rounded-full ${!isOnline ? 'bg-amber-500 animate-ping' : 'bg-blue-500 animate-pulse'}`} />
                 <span className="text-[11px] font-bold">
                   {!isOnline ? (theme.language === 'so' ? 'Offline' : 'Offline') : (theme.language === 'so' ? 'Sync...' : 'Syncing')}
                 </span>
                 {pendingCount > 0 && (
                   <span className="px-1.5 py-0.2 rounded-full bg-amber-600 text-white text-[9px] font-mono">
                     {pendingCount}
                   </span>
                 )}
               </button>
             )}
             <div className="hidden sm:inline-flex items-center h-10 p-1 gap-0.5 rounded-xl bg-slate-100/85 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80 shrink-0">
               <PWAInstallButton variant="toolbar" lang={theme.language} />
               <LanguageSelector variant="toolbar" />
               <span aria-hidden="true" className="w-px h-4 bg-slate-200/90 dark:bg-slate-700/80 mx-0.5 shrink-0" />
               <ThemeDropdown variant="toolbar" />
             </div>
             <button
               type="button"
               onClick={() => {
                 setActiveTab('notifications');
                 startTransition(() => {
                   setCurrentView('notifications');
                   setActiveTab(null);
                 });
               }}
               aria-label={t('systemAlerts')}
               title={t('systemAlerts')}
               className={`relative h-10 w-10 inline-flex items-center justify-center rounded-xl border transition-all duration-150 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 ${
                 displayedView === 'notifications'
                   ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 shadow-2xs'
                   : 'text-slate-600 dark:text-slate-300 bg-slate-100/85 hover:bg-white dark:bg-slate-900/90 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 shadow-2xs'
               }`}
             >
               <Bell size={18} strokeWidth={2} className="group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
               {unreadNotifications > 0 && (
                 <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold leading-none tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-slate-800">
                   {unreadNotifications > 9 ? '9+' : unreadNotifications}
                 </span>
               )}
             </button>
             <div className="hidden sm:block h-8 w-px bg-gray-200 dark:border-slate-700 mx-0.5"></div>
             <div ref={userMenuRef} className="relative">
                <button
                   type="button"
                   onClick={() => setIsUserMenuOpen(prev => !prev)}
                   className="flex items-center gap-1.5 sm:gap-2.5 p-1 sm:px-2 py-1 sm:py-1.5 rounded-2xl hover:bg-gray-100 dark:hover:bg-slate-700/60 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30 transition-all cursor-pointer group shrink-0"
                   aria-expanded={isUserMenuOpen}
                   aria-haspopup="true"
                   title={theme.language === 'so' ? 'Xogta Isticmaalaha & Nidaamka' : 'User Account & Profile Menu'}
                >
                   <div className={`text-${isRTL ? 'left' : 'right'} hidden xl:block`}>
                      <p className="text-xs font-black text-gray-900 dark:text-white leading-tight truncate max-w-[130px]">{userProfile.name}</p>
                      <p className={`text-[9px] font-black uppercase tracking-[0.2em] mt-0.5 ${activeUserShift ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-gray-400'}`}>
                        {activeUserShift
                          ? (theme.language === 'so' ? 'On Shift' : theme.language === 'ar' ? 'في الوردية' : theme.language === 'am' ? 'በፈረቃ ላይ' : 'On Shift')
                          : t('active')}
                      </p>
                   </div>
                   <div className="relative shrink-0">
                     <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-2xl bg-gray-100 dark:bg-slate-700 overflow-hidden border-2 border-[var(--color-primary)] group-hover:ring-4 group-hover:ring-[var(--color-primary)]/10 transition-all shadow-sm">
                        <img 
                          src={(userProfile.avatarUrl && !userProfile.avatarUrl.includes('picsum.photos')) ? userProfile.avatarUrl : getInitialsAvatar(userProfile.name)} 
                          alt={userProfile.name} 
                          className="w-full h-full object-cover" 
                        />
                     </div>
                     <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 ${activeUserShift ? 'bg-emerald-500' : 'bg-slate-400'} border-2 border-white dark:border-slate-800 rounded-full`} title={activeUserShift ? 'On Shift' : 'Off Shift'} />
                   </div>
                   <ChevronDown size={16} className={`text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 transition-transform duration-200 hidden sm:block ${isUserMenuOpen ? 'rotate-180 text-[var(--color-primary)]' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {isUserMenuOpen && (
                  <div 
                    className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-2 w-72 sm:w-80 bg-white dark:bg-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-700/80 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200`}
                  >
                    {/* User Header / Hero */}
                    <div className="p-3.5 sm:p-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white relative overflow-hidden">
                      <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
                      <div className="flex items-start gap-3 relative z-10">
                        <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl overflow-hidden border-2 border-white/20 shadow-md shrink-0 bg-white/10">
                          <img 
                            src={(userProfile.avatarUrl && !userProfile.avatarUrl.includes('picsum.photos')) ? userProfile.avatarUrl : getInitialsAvatar(userProfile.name)} 
                            alt={userProfile.name} 
                            className="w-full h-full object-cover" 
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                              {t('active')}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-white/10 text-white/90 border border-white/10 truncate max-w-[130px]">
                              {currentUser?.role || userProfile.role || 'Staff'}
                            </span>
                          </div>
                          <h4 className="text-sm font-black text-white mt-1.5 truncate" title={userProfile.name}>
                            {userProfile.name}
                          </h4>
                          <p className="text-xs text-white/70 truncate font-mono mt-0.5" title={userProfile.email || currentUser?.email}>
                            {userProfile.email || currentUser?.email || 'user@medibridge.internal'}
                          </p>
                        </div>
                      </div>

                      {/* Security / Username badge row */}
                      <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/80">
                        <span className="font-mono text-white/60 truncate max-w-[140px]">
                          @{currentUser?.username || 'user'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-bold text-[10px]">
                          <ShieldCheck size={13} />
                          <span>HIPAA / PHI Secure</span>
                        </span>
                      </div>
                    </div>

                    {/* Shift Attendance Quick Control */}
                    {(() => {
                      const formatElapsed = (iso: string) => {
                        const start = new Date(iso).getTime();
                        if (!Number.isFinite(start)) return '00:00:00';
                        const diffSec = Math.max(0, Math.floor((shiftNowMs - start) / 1000));
                        const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
                        const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
                        const s = String(diffSec % 60).padStart(2, '0');
                        return `${h}:${m}:${s}`;
                      };
                      const formatCheckIn = (iso: string) => {
                        const d = new Date(iso);
                        if (Number.isNaN(d.getTime())) return iso;
                        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      };
                      return (
                        <div className="p-2.5 sm:p-3 border-b border-gray-100 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900/50 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                activeUserShift
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}>
                                <Clock size={14} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                                  {activeUserShift
                                    ? (theme.language === 'so' ? 'Shift-ku wuu socdaa' : theme.language === 'ar' ? 'الوردية قيد التشغيل' : theme.language === 'am' ? 'ፈረቃ በመካሄድ ላይ' : 'Shift Active')
                                    : (theme.language === 'so' ? 'Shift lama bilaabin' : theme.language === 'ar' ? 'لم تبدأ الوردية' : theme.language === 'am' ? 'ፈረቃ አልተጀመረም' : 'Off Shift')}
                                </p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                                  {activeUserShift
                                    ? `${activeUserShift.shiftName || 'Shift'} · ${formatCheckIn(activeUserShift.checkInTime)}`
                                    : (theme.language === 'so' ? 'Riix si aad u diiwaangeliso joogitaankaaga' : theme.language === 'ar' ? 'اضغط لتسجيل بداية الدوام' : theme.language === 'am' ? 'የስራ መግቢያ ሰዓት ይመዝግቡ' : 'Clock in to log attendance')}
                                </p>
                              </div>
                            </div>
                            {activeUserShift && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] font-bold tabular-nums shrink-0">
                                {formatElapsed(activeUserShift.checkInTime)}
                              </span>
                            )}
                          </div>

                          {activeUserShift ? (
                            <button
                              type="button"
                              onClick={() => {
                                endUserShift();
                                addNotification({
                                  title: theme.language === 'so' ? 'Shift-ka waa la dhammeeyay' : 'Shift Ended',
                                  message: `${userProfile.name} clocked out and recorded attendance.`,
                                  type: 'info'
                                });
                              }}
                              className="w-full h-9 inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-2xs active:scale-[0.99] cursor-pointer whitespace-nowrap"
                            >
                              <Square size={12} className="fill-current shrink-0" />
                              <span>
                                {theme.language === 'so'
                                  ? 'Dhammee Shift-ka (Clock Out)'
                                  : theme.language === 'ar'
                                  ? 'إنهاء الوردية (تسجيل الانصراف)'
                                  : theme.language === 'am'
                                  ? 'ፈረቃ ጨርስ (Clock Out)'
                                  : 'End Shift (Clock Out)'}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                startUserShift();
                                addNotification({
                                  title: theme.language === 'so' ? 'Shift-ka waa la bilaabay' : 'Shift Started',
                                  message: `${userProfile.name} clocked in on HR attendance log.`,
                                  type: 'success'
                                });
                              }}
                              className="w-full h-9 inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs active:scale-[0.99] cursor-pointer whitespace-nowrap"
                            >
                              <Play size={13} className="fill-current shrink-0" />
                              <span>
                                {theme.language === 'so'
                                  ? 'Bilow Shift-ka (Clock In)'
                                  : theme.language === 'ar'
                                  ? 'بدء الوردية (تسجيل الحضور)'
                                  : theme.language === 'am'
                                  ? 'ፈረቃ ጀምር (Clock In)'
                                  : 'Start Shift (Clock In)'}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {/* Mobile-Only Quick Theme Switcher Line */}
                    <div className="sm:hidden flex items-center justify-between gap-2 px-3 py-2 border-b border-gray-100 dark:border-slate-700/80 bg-white dark:bg-slate-800/95">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">
                        {theme.language === 'so' ? 'Muuqaalka' : theme.language === 'ar' ? 'المظهر' : theme.language === 'am' ? 'ገጽታ' : 'Theme'}
                      </span>
                      <div
                        role="group"
                        aria-label={t('themeModeLabel') || 'Theme Mode'}
                        className="inline-flex items-center p-0.5 gap-0.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80 shrink-0"
                      >
                        {([
                          {
                            mode: 'light' as const,
                            label: theme.language === 'so' ? 'Maalin' : theme.language === 'ar' ? 'نهار' : theme.language === 'am' ? 'ቀን' : 'Light',
                            icon: Sun,
                            activeIconClass: 'text-amber-500'
                          },
                          {
                            mode: 'dark' as const,
                            label: theme.language === 'so' ? 'Habeen' : theme.language === 'ar' ? 'ليل' : theme.language === 'am' ? 'ማታ' : 'Dark',
                            icon: Moon,
                            activeIconClass: 'text-indigo-400'
                          },
                          {
                            mode: 'system' as const,
                            label: theme.language === 'so' ? 'Auto' : theme.language === 'ar' ? 'تلقائي' : theme.language === 'am' ? 'ራስ' : 'Auto',
                            icon: Monitor,
                            activeIconClass: 'text-sky-500'
                          }
                        ]).map(opt => {
                          const Icon = opt.icon;
                          const isActive = (theme.mode || 'system') === opt.mode;
                          return (
                            <button
                              key={opt.mode}
                              type="button"
                              onClick={() => setThemeMode(opt.mode)}
                              aria-pressed={isActive}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                                isActive
                                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                              }`}
                            >
                              <Icon size={11} className={isActive ? opt.activeIconClass : 'text-current'} />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Navigation Quick Links */}
                    <div className="p-1.5 space-y-0.5">
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setActiveTab('settings');
                          startTransition(() => {
                            setCurrentView('settings');
                            setActiveTab(null);
                          });
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl sm:rounded-2xl hover:bg-gray-100 dark:hover:bg-slate-700/60 text-gray-700 dark:text-gray-200 transition-colors text-left rtl:text-right group cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                            <SettingsIcon size={15} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                              {theme.language === 'so' ? 'Profile-ka & Dejinta' : theme.language === 'ar' ? 'الملف الشخصي والإعدادات' : 'Profile & Settings'}
                            </p>
                            <p className="text-[9px] text-gray-400 dark:text-gray-400 truncate">
                              {theme.language === 'so' ? 'Maamul macluumaadkaaga & nidaamka' : theme.language === 'ar' ? 'إدارة بياناتك الشخصية' : 'Manage account & preferences'}
                            </p>
                          </div>
                        </div>
                        <ChevronRight size={13} className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 rtl:rotate-180 shrink-0" />
                      </button>

                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setActiveTab('notifications');
                          startTransition(() => {
                            setCurrentView('notifications');
                            setActiveTab(null);
                          });
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl sm:rounded-2xl hover:bg-gray-100 dark:hover:bg-slate-700/60 text-gray-700 dark:text-gray-200 transition-colors text-left rtl:text-right group cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0 relative">
                            <Bell size={15} />
                            {unreadNotifications > 0 && (
                              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-rose-500 rounded-full" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                              {theme.language === 'so' ? 'Ogeysiisyada Nidaamka' : theme.language === 'ar' ? 'إشعارات النظام' : 'System Notifications'}
                            </p>
                            <p className="text-[9px] text-gray-400 dark:text-gray-400 truncate">
                              {unreadNotifications > 0 
                                ? (theme.language === 'so' ? `${unreadNotifications} cusub` : `${unreadNotifications} unread`)
                                : (theme.language === 'so' ? 'Dhammaan waa la akhriyay' : 'All caught up')}
                            </p>
                          </div>
                        </div>
                        {unreadNotifications > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300">
                            {unreadNotifications}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Logout / Sign Out Footer Button */}
                    <div className="p-2 bg-gray-50/80 dark:bg-slate-800/80 border-t border-gray-100 dark:border-slate-700/80">
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl sm:rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 hover:text-rose-700 dark:hover:text-rose-300 font-bold text-xs transition-all cursor-pointer shadow-xs group"
                      >
                        <LogOut size={15} className={`group-hover:translate-x-0.5 transition-transform ${isRTL ? 'rotate-180 group-hover:-translate-x-0.5' : ''}`} />
                        <span>{t('signOut')}</span>
                      </button>
                    </div>
                  </div>
                )}
             </div>
          </div>
        </header>
        <main
          ref={mainContentRef}
          className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3.5 sm:p-6 lg:p-8 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-8 relative z-10 scroll-smooth transition-opacity duration-300 ${isPending ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}
        >
          <Suspense fallback={<RouteFallback />}>
            {renderContent()}
          </Suspense>
        </main>
      </div>
    </div>

    {/* Mobile & Tablet Fixed Bottom Tab Navigation Bar (< lg) portaled to body so it stays 100% locked above safe zones */}
    {mobileTabItems.length > 0 && typeof document !== 'undefined' && createPortal(
      <nav
        dir={isRTL ? 'rtl' : 'ltr'}
        aria-label={theme.language === 'so' ? 'Hagidda Hoose ee Mobilka & Tablet-ka' : 'Mobile & Tablet Bottom Navigation'}
        style={{ position: 'fixed', bottom: 0, left: 0, right: 0 }}
        className="lg:hidden z-30 pb-safe-nav px-safe-bar touch-manipulation bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800 shadow-[0_-8px_28px_-10px_rgba(15,23,42,0.12)] dark:shadow-[0_-10px_30px_-8px_rgba(0,0,0,0.55)]"
      >
        <div
          className={`max-w-md sm:max-w-xl mx-auto px-2 sm:px-6 pt-1.5 pb-1 grid gap-1 sm:gap-2 ${
            mobileTabItems.length === 1
              ? 'grid-cols-1'
              : mobileTabItems.length === 2
              ? 'grid-cols-2'
              : mobileTabItems.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-4'
          }`}
        >
          {mobileTabItems.map(item => {
            const Icon = item.icon;
            const isActive = displayedView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.fullLabel}
                aria-current={isActive ? 'page' : undefined}
                title={item.fullLabel}
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsSearchOpen(false);
                  setIsUserMenuOpen(false);
                  if (displayedView === item.id) {
                    mainContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                  }
                  setActiveTab(item.id);
                  startTransition(() => {
                    setCurrentView(item.id);
                    setActiveTab(null);
                  });
                  requestAnimationFrame(() => {
                    mainContentRef.current?.scrollTo({ top: 0 });
                  });
                }}
                className="group relative min-h-[48px] min-w-[44px] flex flex-col items-center justify-center gap-1 px-1 py-1 rounded-2xl transition-all duration-150 active:scale-95 cursor-pointer select-none touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] rounded-full bg-[var(--color-primary)] dark:bg-sky-400 transition-all duration-150"
                  />
                )}
                <span
                  className={`w-11 h-7 rounded-xl flex items-center justify-center transition-colors duration-150 ${
                    isActive
                      ? 'bg-[var(--color-primary-50)] text-[var(--color-primary)] dark:bg-sky-500/20 dark:text-sky-300'
                      : 'text-slate-500 dark:text-slate-400 group-hover:bg-slate-100 dark:group-hover:bg-slate-800/80 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                  }`}
                >
                  <Icon size={19} strokeWidth={isActive ? 2.4 : 1.9} />
                </span>
                <span
                  className={`text-[10.5px] sm:text-[11px] leading-none tracking-tight whitespace-nowrap truncate max-w-full transition-colors duration-150 ${
                    isActive
                      ? 'font-bold text-[var(--color-primary)] dark:text-sky-200'
                      : 'font-medium text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>,
      document.body
    )}
    </>
  );
};

const LayoutContent = () => {
  const { isAuthenticated, theme, isLandingPageEnabled } = useData();
  const [showLogin, setShowLogin] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  // Preload the Landing chunk while SplashScreen is visible so mobile PWAs transition seamlessly without a blank frame
  useEffect(() => {
    if (!isAuthenticated && isLandingPageEnabled) {
      loadLandingPage().catch(() => {});
    }
  }, [isAuthenticated, isLandingPageEnabled]);

  const handleOpenLogin = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setShowLogin(true);
  };

  const handleBackToLanding = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setShowLogin(false);
  };

  if (!isAuthenticated) {
    return (
      <>
        <OfflineStatusBanner lang={theme.language} />
        {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
        {isLandingPageEnabled && (
          <div style={{ display: showLogin ? 'none' : undefined }} aria-hidden={showLogin}>
            <Suspense fallback={<RouteFallback fullScreen />}>
              <Landing onLogin={handleOpenLogin} />
            </Suspense>
          </div>
        )}
        {(!isLandingPageEnabled || showLogin) && (
          <Login onBack={isLandingPageEnabled ? handleBackToLanding : undefined} />
        )}
      </>
    );
  }

  return <AuthenticatedLayout showSplash={showSplash} onSplashComplete={handleSplashComplete} />;
};

export default function App() {
  return (
    <AppErrorBoundary>
      <DataProvider>
        <LayoutContent />
      </DataProvider>
    </AppErrorBoundary>
  );
}
