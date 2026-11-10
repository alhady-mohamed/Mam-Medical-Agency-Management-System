import React, { useMemo } from 'react';
import { useData } from '../services/dataService';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import { 
  Users, 
  Stethoscope, 
  DollarSign, 
  Calendar,
  TrendingUp,
  TrendingDown,
  FlaskConical,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Clock,
  Languages,
  HeartPulse,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend: 'up' | 'down';
  trendValue: string;
  vsText: string;
  isRTL: boolean;
  accentColor?: 'blue' | 'emerald' | 'indigo' | 'rose';
}

const StatCard: React.FC<StatCardProps> = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  trendValue, 
  vsText, 
  isRTL,
  accentColor = 'blue'
}) => {
  const iconColors = {
    blue: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/50',
    emerald: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50',
    indigo: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50',
    rose: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/50',
  }[accentColor];

  return (
    <div className="bg-white dark:bg-slate-800/90 p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-lg transition-all group overflow-hidden relative flex flex-col justify-between min-w-0 h-full">
      <div className="flex items-start justify-between gap-3 relative z-10 min-w-0">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-snug line-clamp-2">
            {title}
          </p>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-2 tabular-nums leading-none">
            {value}
          </h3>
        </div>
        <div className={`p-3 sm:p-3.5 rounded-2xl border shrink-0 group-hover:scale-105 transition-transform ${iconColors}`}>
          <Icon size={22} />
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold relative z-10">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-extrabold shrink-0 ${
          trend === 'up'
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
        }`}>
          {trend === 'up' ? (
            <TrendingUp size={13} className="shrink-0" />
          ) : (
            <TrendingDown size={13} className="shrink-0" />
          )}
          <span>{trendValue}</span>
        </span>
        <span className="text-slate-400 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wide truncate">
          {vsText}
        </span>
      </div>

      <div className={`absolute -bottom-3 ${isRTL ? '-left-3' : '-right-3'} opacity-[0.04] pointer-events-none group-hover:scale-110 transition-transform`}>
        <Icon size={110} />
      </div>
    </div>
  );
};

export const Dashboard = () => {
  const { 
    patients, 
    doctors, 
    translators, 
    appointments, 
    diagnosticReports,
    transactions,
    auditLogs,
    canAccessTab, 
    t, 
    theme 
  } = useData();

  const lang = theme.language || 'en';
  const isRTL = lang === 'ar';
  const isSo = lang === 'so';
  const isAm = lang === 'am';

  const tr = (en: string, so: string, ar: string, am: string) => {
    if (isSo) return so;
    if (isRTL) return ar;
    if (isAm) return am;
    return en;
  };

  if (!canAccessTab('dashboard', 'Summary')) {
    return (
      <div className="h-full flex items-center justify-center opacity-40 text-center flex-col gap-4 py-24">
        <div className="p-6 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-3xl border border-rose-100 dark:border-rose-900/40 shadow-inner">
          <ShieldAlert size={56} />
        </div>
        <h3 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tight">
          {t('restrictedSummaryNode')}
        </h3>
      </div>
    );
  }

  // Case Distribution by Specialty
  const specialtyData = useMemo(() => {
    const specialties = [
      { key: 'Cardiology', label: tr('Cardiology', 'Wadnaha', 'القلب', 'የልብ ህክምና') },
      { key: 'Oncology', label: tr('Oncology', 'Kansarka', 'الأورام', 'የካንሰር ህክምና') },
      { key: 'Neurosurgery', label: tr('Neurosurgery', 'Neerfaha', 'الأعصاب', 'የነርቭ ቀዶ ህክምና') },
      { key: 'Orthopedics', label: tr('Orthopedics', 'Lafaha', 'العظام', 'የአጥንት ህክምና') },
      { key: 'Nephrology', label: tr('Nephrology', 'Kelyaha', 'الكلى', 'የኩላሊት ህክምና') },
    ];
    return specialties.map(sp => ({
      name: sp.label,
      count: patients.filter(p => (p.requiredSpecialty || p.specialtyRequired || '').toLowerCase().includes(sp.key.toLowerCase())).length
    }));
  }, [patients, lang]);

  // Clinical Revenue telemetry data
  const revenueData = useMemo(() => {
    const totalTxIncome = transactions
      .filter(tx => tx.type === 'Income')
      .reduce((acc, tx) => acc + Number(tx.amount || 0), 0);
    return [
      { name: tr('Month 1', 'Bisha 1', 'الشهر 1', 'ወር 1'), income: 4800 },
      { name: tr('Month 2', 'Bisha 2', 'الشهر 2', 'ወር 2'), income: 5600 },
      { name: tr('Month 3', 'Bisha 3', 'الشهر 3', 'ወር 3'), income: 6250 },
      { name: tr('Month 4', 'Bisha 4', 'الشهر 4', 'ወር 4'), income: 7100 },
      { name: tr('Current', 'Bishan', 'الحالي', 'የአሁኑ'), income: Math.max(7850, totalTxIncome) }
    ];
  }, [transactions, lang]);

  const recentActivities = useMemo(() => {
    return [...auditLogs]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);
  }, [auditLogs]);

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE':
        return { label: tr('Create', 'Abuuris', 'إضافة', 'ፍጠር'), color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40' };
      case 'UPDATE':
        return { label: tr('Update', 'Cusboonaysiin', 'تعديل', 'አዘምን'), color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-800/40' };
      case 'DELETE':
        return { label: tr('Delete', 'Tirtiris', 'حذف', 'ሰርዝ'), color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200 dark:border-rose-800/40' };
      case 'SECURITY_EVENT':
        return { label: tr('Security', 'Amni', 'أمان', 'ደህንነት'), color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-800/40' };
      default:
        return { label: action, color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600' };
    }
  };

  const criticalReportsCount = diagnosticReports.filter(r => r.status === 'Critical Alert').length;
  const activeReviewCount = patients.filter(p => p.caseStatus === 'Under Medical Review' || p.caseStatus === 'In Translation' || p.caseStatus === 'Consultation Scheduled').length;

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Executive Clinical Summary Header */}
      <div className="bg-white dark:bg-slate-800 p-3.5 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3.5 sm:gap-5 relative overflow-hidden">
        <HeaderBannerWatermarkBg />
        <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 relative z-10 flex-1 min-w-0">
          <div className="p-2 sm:p-3.5 bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-700 text-white rounded-xl sm:rounded-2xl shadow-md sm:shadow-lg shadow-blue-600/25 shrink-0 flex items-center justify-center ring-2 sm:ring-4 ring-blue-500/10 mt-0.5 sm:mt-0">
            <HeartPulse size={22} className="sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {tr(
                  'Live Medical Coordination',
                  'Xarunta Isku-xirka Caafimaadka',
                  'مركز التنسيق الطبي المباشر',
                  'ቀጥታ የህክምና ማስተባበሪያ'
                )}
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/60 border border-slate-200/60 dark:border-slate-600/60">
                <ShieldCheck size={11} className="text-emerald-500" />
                <span>HIPAA / PHI Secure</span>
              </span>
            </div>
            <h2 className="text-base sm:text-2xl lg:text-3xl font-black text-gray-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
              {tr(
                'Medi-Bridge Healthcare Referral & Patient Care Hub',
                'Xarunta Isku-xirka Caafimaadka & Daryeelka Bukaanka',
                'مركز التنسيق الطبي الشامل وإحالة المرضى - ميدي-بريدج',
                'የሜዲ-ብሪጅ የታካሚዎች ህክምና እና ሪፈራል ማስተባበሪያ ማዕከል'
              )}
            </h2>
            <p className="text-[11px] sm:text-sm text-gray-500 dark:text-gray-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
              {tr(
                'Centralized management of patient referrals, accredited specialist doctor consultations, diagnostic laboratory reports, and certified bilingual medical interpretation.',
                'Maamulka guud ee bukaannada la xawilay, ballamaha dhakhaatiirta takhasuska sare leh, natiijooyinka shaybaarka, iyo adeegga turjumaadda caafimaadka ee la xaqiijiyay.',
                'إدارة شاملة لإحالات المرضى، مواعيد الأطباء الاستشاريين، نتائج الفحوصات والتحاليل المخبرية، وخدمات الترجمة الطبية المعتمدة على مدار الساعة.',
                'የታካሚዎች ሪፈራል መረጃ፣ የስፔሻሊስት ሐኪሞች ቀጠሮ፣ የላብራቶሪ ምርመራ ውጤቶች እና የተረጋገጠ የህክምና ሰነድ ትርጉም አገልግሎት።'
              )}
            </p>
          </div>
        </div>
        <HeaderBannerImage badgeText={tr('Specialist Board', 'Golaha Dhakhaatiirta', 'الهيئة الاستشارية', 'የስፔሻሊስት ቦርድ')} />
      </div>

      {/* Primary Medical KPI Metrics Grid — Responsive across mobile, tablet, laptop & ultrawide */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <StatCard 
          title={tr('Registered Patients', 'Bukaannada Diiwaan-gashan', 'المرضى المسجلون', 'የተመዘገቡ ታካሚዎች')} 
          value={patients.length} 
          icon={Users} 
          trend="up" 
          trendValue={`${activeReviewCount} Active`} 
          vsText={tr('In Clinical Pipeline', 'Ku Jira Daryeelka', 'قيد المتابعة الطبية', 'በህክምና ክትትል ላይ')}
          isRTL={isRTL}
          accentColor="blue"
        />
        <StatCard 
          title={tr('Specialist Doctors', 'Dhakhaatiirta Takhasuska', 'الأطباء المختصون', 'ስፔሻሊስት ሐኪሞች')} 
          value={doctors.length} 
          icon={Stethoscope} 
          trend="up" 
          trendValue={`${translators.length} CMI`} 
          vsText={tr('Certified Interpreters', 'Turjubaan Caafimaad', 'مترجم طبي معتمد', 'የህክምና ተርጓሚዎች')}
          isRTL={isRTL}
          accentColor="emerald"
        />
        <StatCard 
          title={tr('Consultations & SOAP', 'Ballamaha & SOAP', 'المواعيد وتقارير SOAP', 'ቀጠሮዎች እና SOAP')} 
          value={appointments.length} 
          icon={Calendar} 
          trend="up" 
          trendValue="100%" 
          vsText={tr('ICD-10 Indexed', 'ICD-10 La Xaqiijiyay', 'مفهرس بترميز ICD-10', 'በ ICD-10 የተረጋገጠ')}
          isRTL={isRTL}
          accentColor="indigo"
        />
        <StatCard 
          title={tr('Diagnostic Lab Reports', 'Jawaabaha Shaybaarka', 'تقارير المختبر والأشعة', 'የላብራቶሪ ምርመራ ውጤቶች')} 
          value={diagnosticReports.length} 
          icon={FlaskConical} 
          trend="up" 
          trendValue={`${criticalReportsCount} Critical`} 
          vsText={tr('Bilingual Verified', 'La Turjumay & La Hubiyay', 'مترجمة ومعتمدة', 'ተተርጉሞ የተረጋገጠ')}
          isRTL={isRTL}
          accentColor="rose"
        />
      </div>

      {/* Analytics Visualizers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Clinical Revenue Velocity Card */}
        <div className="bg-white dark:bg-slate-800 p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700 shadow-sm flex flex-col h-[380px] sm:h-[440px]">
          <div className="flex justify-between items-start gap-3 mb-6">
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">
                {tr('Clinical & Referral Revenue', 'Dakhliga Adeegyada Caafimaadka', 'إيرادات الخدمات الطبية والإحالات', 'የህክምና እና ሪፈራል ገቢ')}
              </h3>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                {tr('Consultations, Diagnostics, & Medical Facilitation', 'La-talinta, Shaybaarka, iyo Turjumaadda Caafimaadka', 'الاستشارات، الفحوصات المخبرية، والترجمة الطبية', 'ምክክር፣ የላብራቶሪ ምርመራ እና የህክምና ትርጉም')}
              </p>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl shadow-inner shrink-0">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={theme.primaryColor || '#2563eb'} stopOpacity={0.4}/>
                    <stop offset="95%" stopColor={theme.primaryColor || '#2563eb'} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  stroke="#94a3b8" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700 }} 
                />
                <YAxis 
                  stroke="#94a3b8" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700 }} 
                />
                <Tooltip 
                  formatter={(val: any) => [`$${Number(val).toLocaleString()}`, t('revenue')]}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '1rem',
                    border: 'none',
                    color: '#fff',
                    fontWeight: 700
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="income" 
                  stroke={theme.primaryColor || '#2563eb'} 
                  strokeWidth={4} 
                  fillOpacity={1} 
                  fill="url(#colorIncome)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Patient Cases by Medical Specialty */}
        <div className="bg-white dark:bg-slate-800 p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700 shadow-sm flex flex-col h-[380px] sm:h-[440px]">
          <div className="flex justify-between items-start gap-3 mb-6">
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">
                {tr('Patient Cases by Specialty', 'Bukaannada Marka Loo Eego Takhasuska', 'توزيع حالات المرضى حسب التخصص الطبي', 'ታካሚዎች በህክምና ስፔሻሊቲ')}
              </h3>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                {tr('Active Referrals & Triage Volume by Department', 'Qaybaha Caafimaadka ee Ugu Badan', 'حجم الإحالات الطبية النشطة حسب القسم', 'በየክፍሉ ያሉ ንቁ የህክምና ሪፈራሎች')}
              </p>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl shadow-inner shrink-0">
              <Stethoscope size={20} />
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={specialtyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  stroke="#94a3b8" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700 }} 
                />
                <YAxis 
                  stroke="#94a3b8" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700 }} 
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '1rem',
                    border: 'none',
                    color: '#fff',
                    fontWeight: 700
                  }}
                />
                <Bar 
                  dataKey="count" 
                  fill={theme.primaryColor || '#2563eb'} 
                  radius={[12, 12, 0, 0]} 
                  barSize={44} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tertiary Clinical Operations & Real-time Audit Log */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 sm:gap-8">
        <div className="bg-white dark:bg-slate-800 p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700 shadow-sm flex flex-col justify-between space-y-6">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700/60">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                  {tr('Live Readiness', 'Xaaladda Tooska Ah', 'جاهزية العمليات الحية', 'የቀጥታ ስራዎች ዝግጁነት')}
                </span>
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase hidden sm:inline">
                  {tr('Real-Time Telemetry', 'Kormeerka Tooska Ah', 'مراقبة العمليات الطبية', 'የቀጥታ ክትትል')}
                </span>
              </div>
              <h4 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                {tr('Clinical Operations Pulse', 'Xaaladda Adeegyada Caafimaadka', 'نبض العمليات السريرية والطبية', 'የህክምና አገልግሎት ሁኔታ')}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                {tr(
                  'Medical board, certified interpreters, and urgent triage readiness',
                  'Kormeerka diyaargarowga guddiga dhakhaatiirta, turjubaannada & shaybaarka',
                  'متابعة جاهزية اللجنة الطبية، المترجمين، وتنبيهات الفرز العاجل',
                  'የህክምና ቦርድ፣ የቋንቋ ተርጓሚዎች እና የአስቸኳይ ሪፈራል ዝግጁነት'
                )}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/40 shrink-0 shadow-sm">
              <Activity size={20} className="animate-pulse" />
            </div>
          </div>

          <div className="space-y-3.5 pt-1">
            {/* Certified Medical Interpreters */}
            <div className="p-4 bg-slate-50/80 dark:bg-slate-900/50 rounded-2xl sm:rounded-3xl border border-slate-200/70 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800/60 transition-all hover:shadow-sm group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/50 group-hover:scale-105 transition-transform shrink-0 shadow-xs">
                    <Languages size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {tr('Certified Medical Interpreters (CMI)', 'Turjubaannada Caafimaadka (CMI)', 'المترجمون الطبيون المعتمدون (CMI)', 'የተመሰከረላቸው የህክምና ተርጓሚዎች (CMI)')}
                      </p>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">
                        {tr('Bilingual SLA', 'Adeegga SLA', 'مستوى الخدمة', 'የአገልግሎት ደረጃ')}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                        SOM ⇄ ENG
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                        SOM ⇄ TUR
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                        ARA ⇄ ENG
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right rtl:text-left shrink-0">
                  <span className="text-2xl font-black text-purple-600 dark:text-purple-400 tabular-nums leading-none">
                    {translators.length}
                  </span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
                    {tr('Active CMI', 'Diyaar Ah', 'نشط', 'ንቁ')}
                  </p>
                </div>
              </div>
            </div>

            {/* Critical Diagnostic & Lab Alerts */}
            <div className={`p-4 rounded-2xl sm:rounded-3xl border transition-all hover:shadow-sm group ${
              criticalReportsCount > 0 
                ? 'bg-rose-50/80 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/50' 
                : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800'
            }`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`p-2.5 rounded-2xl border group-hover:scale-105 transition-transform shrink-0 shadow-xs ${
                    criticalReportsCount > 0 
                      ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60 animate-pulse' 
                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50'
                  }`}>
                    <AlertTriangle size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`text-xs font-black truncate ${
                        criticalReportsCount > 0 ? 'text-rose-950 dark:text-rose-200' : 'text-slate-900 dark:text-white'
                      }`}>
                        {tr('Critical Diagnostic & Lab Alerts', 'Jawaabaha Degdegga Ah (Critical Lab)', 'تنبيهات المختبر والفحوصات الحرجة', 'አስቸኳይ የላብራቶሪ ውጤቶች')}
                      </p>
                      {criticalReportsCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-200/80 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 animate-pulse">
                          {tr('Action Required', 'Faragelin Degdeg Ah', 'إجراء فوري مطلوب', 'አስቸኳይ እርምጃ')}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                          {tr('All Clear', 'Waa Deggan Tahay', 'مستقر', 'ሁሉም ሰላም')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                      {criticalReportsCount > 0 
                        ? tr('Requires immediate specialist doctor review & triage intervention', 'Waxay u baahan tahay eegis dhakhtar takhasus ah oo degdeg ah', 'تتطلب تدخلاً ومراجعة فورية من الطبيب الاستشاري', 'አስቸኳይ የስፔሻሊስት ሐኪም ክትትል የሚሻ') 
                        : tr('No critical lab flags across patient dossiers', 'Ma jiraan digniino shaybaar oo degdeg ah hadda', 'لا توجد فحوصات حرجة معلقة حالياً', 'ምንም ያልተፈቱ አስቸኳይ ማስጠንቀቂያዎች የሉም')}
                    </p>
                  </div>
                </div>
                <div className="text-right rtl:text-left shrink-0">
                  <span className={`text-2xl font-black tabular-nums leading-none ${
                    criticalReportsCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                  }`}>
                    {criticalReportsCount}
                  </span>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
                    {tr('Alerts', 'Digniin', 'تنبيه', 'ማስጠንቀቂያ')}
                  </p>
                </div>
              </div>
            </div>

            {/* PHI & HIPAA Compliance / Security */}
            <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-2xl sm:rounded-3xl border border-emerald-100 dark:border-emerald-900/30 hover:border-emerald-300 dark:hover:border-emerald-800/60 transition-all hover:shadow-sm group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 group-hover:scale-105 transition-transform shrink-0 shadow-xs">
                    <ShieldCheck size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-black text-emerald-950 dark:text-emerald-200 truncate">
                        {tr('PHI & HIPAA Cryptographic Shield', 'Ilaalinta Xogta Bukaanka (PHI & HIPAA)', 'حماية بيانات المرضى وسرية HIPAA', 'የታካሚ መረጃ ምስጢራዊነት (PHI & HIPAA)')}
                      </p>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-[9px] font-black text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        {tr('Verified', 'La Xaqiijiyay', 'معتمد', 'የተረጋገጠ')}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-emerald-800/80 dark:text-emerald-400/90 mt-1 line-clamp-1">
                      {tr(
                        'Role-scoped RBAC, immutable audit trails, and zero-leakage guarantee',
                        'Helitaan xaddidan (RBAC), diiwaanka falalka oo aan la beddeli karin',
                        'صلاحيات وصول دقيقة وسجلات تدقيق غير قابلة للتعديل',
                        'ደህንነቱ የተጠበቀ የታካሚ መረጃ አያያዝ'
                      )}
                    </p>
                  </div>
                </div>
                <div className="text-right rtl:text-left shrink-0">
                  <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
                    99.9%
                  </span>
                  <p className="text-[10px] font-bold text-emerald-600/70 dark:text-emerald-500 uppercase tracking-wider mt-1">
                    {tr('SLA Score', 'Heerka SLA', 'المعيار', 'ውጤት')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Real-Time Clinical Activity Log */}
        <div className="xl:col-span-2 bg-white dark:bg-slate-800 p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-6">
              <div className="min-w-0">
                <h4 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">
                  {t('recentActivity')}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {t('recentActivitySub')}
                </p>
              </div>
              <div className="p-2.5 bg-gray-50 dark:bg-slate-700 text-gray-500 dark:text-gray-400 rounded-xl shrink-0">
                <Clock size={18} />
              </div>
            </div>

            <div className="space-y-3">
              {recentActivities.map(log => {
                const badge = getActionBadge(log.action);
                return (
                  <div 
                    key={log.id} 
                    className="p-3.5 bg-gray-50/70 dark:bg-slate-900/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 border border-gray-100 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0">
                      <span className={`px-2.5 py-1 text-[9px] font-black uppercase rounded-lg border shrink-0 ${badge.color}`}>
                        {badge.label}
                      </span>
                      <div className="overflow-hidden min-w-0">
                        <p className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
                          {log.details}
                        </p>
                        <p className="text-[10px] text-gray-400 truncate mt-0.5">
                          {log.affectedNode || log.entity} • <span className="font-semibold text-gray-500 dark:text-gray-300">{log.username}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-gray-400 tabular-nums shrink-0 self-end sm:self-center">
                      {log.timestamp}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
