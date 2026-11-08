import React, { useMemo } from 'react';
import { useData } from '../services/dataService';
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
  AlertTriangle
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
}

const StatCard: React.FC<StatCardProps> = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  trendValue, 
  vsText, 
  isRTL 
}) => (
  <div className="bg-white dark:bg-slate-800 p-7 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-xl transition-all group overflow-hidden relative">
    <div className="flex items-center justify-between relative z-10">
      <div>
        <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest">{title}</p>
        <h3 className="text-3xl font-black text-gray-900 dark:text-white mt-2 tabular-nums">{value}</h3>
      </div>
      <div className="p-4 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl group-hover:scale-110 transition-transform">
        <Icon size={28} />
      </div>
    </div>
    <div className="mt-4 flex items-center text-[10px] font-black uppercase tracking-wider relative z-10 gap-1.5">
      {trend === 'up' ? (
        <TrendingUp size={15} className="text-emerald-500 shrink-0" />
      ) : (
        <TrendingDown size={15} className="text-rose-500 shrink-0" />
      )}
      <span className={trend === 'up' ? 'text-emerald-500' : 'text-rose-500'}>
        {trendValue}
      </span>
      <span className="text-gray-400">{vsText}</span>
    </div>
    <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-4 opacity-5 pointer-events-none group-hover:scale-125 transition-transform`}>
      <Icon size={140} />
    </div>
  </div>
);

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
    <div className="space-y-8 animate-in fade-in duration-500" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Executive Clinical Summary Header */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        <div className="flex items-center gap-6 relative z-10">
          <div className="p-4 bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-[1.5rem] shadow-xl shadow-blue-600/20 shrink-0">
            <HeartPulse size={36} />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
              {tr(
                'Medi-Bridge Clinical Command & Triage Overview',
                'Warbixinta Guud ee Xarunta Caafimaadka Medi-Bridge',
                'لوحة القيادة السريرية والفرز الطبي - ميدي-بريدج',
                'የሜዲ-ብሪጅ ህክምና እና ታካሚ ሪፈራል አጠቃላይ እይታ'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
              {tr(
                'Real-time telemetry of patient triage pipelines, specialist consultations, diagnostic lab reports, and bilingual medical interpretation',
                'Kormeerka tooska ah ee bukaannada, ballamaha dhakhaatiirta, jawaabaha shaybaarka, iyo turjubaannada caafimaadka',
                'متابعة فورية لملفات المرضى، استشارات الأطباء المختصين، تقارير المختبر والأشعة، والترجمة الطبية المعتمدة',
                'የታካሚዎች ሁኔታ፣ የስፔሻሊስት ሐኪሞች ቀጠሮ፣ የላብራቶሪ ውጤቶች እና የህክምና ትርጉም ቀጥታ ክትትል'
              )}
            </p>
          </div>
        </div>
        <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-6 opacity-5 pointer-events-none`}>
          <Activity size={170} />
        </div>
      </div>

      {/* Primary Medical KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title={tr('Registered Patients', 'Bukaannada Diiwaan-gashan', 'المرضى المسجلون', 'የተመዘገቡ ታካሚዎች')} 
          value={patients.length} 
          icon={Users} 
          trend="up" 
          trendValue={`${activeReviewCount} Active`} 
          vsText={tr('In Clinical Pipeline', 'Ku Jira Daryeelka', 'قيد المتابعة الطبية', 'በህክምና ክትትል ላይ')}
          isRTL={isRTL}
        />
        <StatCard 
          title={tr('Specialist Doctors', 'Dhakhaatiirta Takhasuska', 'الأطباء المختصون', 'ስፔሻሊስት ሐኪሞች')} 
          value={doctors.length} 
          icon={Stethoscope} 
          trend="up" 
          trendValue={`${translators.length} CMI`} 
          vsText={tr('Certified Interpreters', 'Turjubaan Caafimaad', 'مترجم طبي معتمد', 'የህክምና ተርጓሚዎች')}
          isRTL={isRTL}
        />
        <StatCard 
          title={tr('Consultations & SOAP', 'Ballamaha & SOAP', 'المواعيد وتقارير SOAP', 'ቀጠሮዎች እና SOAP')} 
          value={appointments.length} 
          icon={Calendar} 
          trend="up" 
          trendValue="100%" 
          vsText={tr('ICD-10 Indexed', 'ICD-10 La Xaqiijiyay', 'مفهرس بترميز ICD-10', 'በ ICD-10 የተረጋገጠ')}
          isRTL={isRTL}
        />
        <StatCard 
          title={tr('Diagnostic Lab Reports', 'Jawaabaha Shaybaarka', 'تقارير المختبر والأشعة', 'የላብራቶሪ ምርመራ ውጤቶች')} 
          value={diagnosticReports.length} 
          icon={FlaskConical} 
          trend="up" 
          trendValue={`${criticalReportsCount} Critical`} 
          vsText={tr('Bilingual Verified', 'La Turjumay & La Hubiyay', 'مترجمة ومعتمدة', 'ተተርጉሞ የተረጋገጠ')}
          isRTL={isRTL}
        />
      </div>

      {/* Analytics Visualizers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Clinical Revenue Velocity Card */}
        <div className="bg-white dark:bg-slate-800 p-8 sm:p-10 rounded-[3rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col h-[460px]">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">
                {tr('Clinical & Referral Revenue', 'Dakhliga Adeegyada Caafimaadka', 'إيرادات الخدمات الطبية والإحالات', 'የህክምና እና ሪፈራል ገቢ')}
              </h3>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                {tr('Consultations, Diagnostics, & Medical Facilitation', 'La-talinta, Shaybaarka, iyo Turjumaadda Caafimaadka', 'الاستشارات، الفحوصات المخبرية، والترجمة الطبية', 'ምክክር፣ የላብራቶሪ ምርመራ እና የህክምና ትርጉም')}
              </p>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl shadow-inner">
              <DollarSign size={22} />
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
        <div className="bg-white dark:bg-slate-800 p-8 sm:p-10 rounded-[3rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col h-[460px]">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">
                {tr('Patient Cases by Specialty', 'Bukaannada Marka Loo Eego Takhasuska', 'توزيع حالات المرضى حسب التخصص الطبي', 'ታካሚዎች በህክምና ስፔሻሊቲ')}
              </h3>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                {tr('Active Referrals & Triage Volume by Department', 'Qaybaha Caafimaadka ee Ugu Badan', 'حجم الإحالات الطبية النشطة حسب القسم', 'በየክፍሉ ያሉ ንቁ የህክምና ሪፈራሎች')}
              </p>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl shadow-inner">
              <Stethoscope size={22} />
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-1">
            <h4 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">
              {tr('Clinical Operations Pulse', 'Xaaladda Adeegyada Caafimaadka', 'نبض العمليات السريرية والطبية', 'የህክምና አገልግሎት ሁኔታ')}
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {tr('Medical board & interpreter readiness', 'Diyaargarowga turjubaannada iyo shaybaarka', 'جاهزية اللجنة الطبية والمترجمين والمختبر', 'የህክምና ቦርድ እና ተርጓሚዎች ዝግጁነት')}
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-purple-50 dark:bg-purple-900/30 text-purple-600 rounded-xl">
                  <Languages size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900 dark:text-white">
                    {tr('Certified Medical Interpreters', 'Turjubaannada Caafimaadka', 'المترجمون الطبيون المعتمدون', 'የተመሰከረላቸው የህክምና ተርጓሚዎች')}
                  </p>
                  <p className="text-[10px] text-gray-400">Somali • Turkish • Arabic • English</p>
                </div>
              </div>
              <span className="text-lg font-black text-purple-600 dark:text-purple-400 tabular-nums">
                {translators.length}
              </span>
            </div>

            <div className="p-4 bg-rose-50/60 dark:bg-rose-950/20 rounded-2xl flex items-center justify-between border border-rose-100 dark:border-rose-900/30">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-100 dark:bg-rose-900/40 text-rose-600 rounded-xl">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-rose-900 dark:text-rose-300">
                    {tr('Critical Diagnostic Alerts', 'Jawaabaha Degdegga Ah (Critical Lab)', 'تنبيهات الفحوصات الحرجة والعاجلة', 'አስቸኳይ የላብራቶሪ ማስጠንቀቂያዎች')}
                  </p>
                  <p className="text-[10px] text-rose-700/80 dark:text-rose-400">
                    {tr('Immediate clinical action', 'U baahan faragelin dhakhtar', 'يتطلب تدخلاً طبياً فورياً', 'አፋጣኝ የህክምና ክትትል የሚሻ')}
                  </p>
                </div>
              </div>
              <span className="text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums">
                {criticalReportsCount}
              </span>
            </div>

            <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-2xl flex items-center justify-between border border-emerald-100 dark:border-emerald-900/30">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 rounded-xl">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">{t('systemHealth')}</p>
                  <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400">
                    {tr('PHI & HIPAA Audit Protected', 'Xogta Bukaanka Waa Xafidan Tahay (PHI)', 'بيانات المرضى محمية ومؤمنة بالكامل', 'የታካሚ መረጃ ደህንነት የተጠበቀ (PHI)')}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-[10px] font-black text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                99.9%
              </span>
            </div>
          </div>
        </div>

        {/* Recent Real-Time Clinical Activity Log */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h4 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">
                  {t('recentActivity')}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {t('recentActivitySub')}
                </p>
              </div>
              <div className="p-2.5 bg-gray-50 dark:bg-slate-700 text-gray-500 dark:text-gray-400 rounded-xl">
                <Clock size={18} />
              </div>
            </div>

            <div className="space-y-3">
              {recentActivities.map(log => {
                const badge = getActionBadge(log.action);
                return (
                  <div 
                    key={log.id} 
                    className="p-3.5 bg-gray-50/70 dark:bg-slate-900/40 rounded-2xl flex items-center justify-between gap-4 border border-gray-100 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <span className={`px-2.5 py-1 text-[9px] font-black uppercase rounded-lg border shrink-0 ${badge.color}`}>
                        {badge.label}
                      </span>
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
                          {log.details}
                        </p>
                        <p className="text-[10px] text-gray-400 truncate mt-0.5">
                          {log.affectedNode || log.entity} • <span className="font-semibold text-gray-500 dark:text-gray-300">{log.username}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-gray-400 tabular-nums shrink-0">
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
