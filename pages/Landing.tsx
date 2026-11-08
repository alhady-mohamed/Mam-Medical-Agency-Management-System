import React, { useState } from 'react';
import heroCampusPlatformImg from '../src/assets/images/hero_campus_platform_1790250453248.jpg';
import { useData } from '../services/dataService';
import { getPublicTranslations } from '../services/publicPageTranslations';
import { LanguageSelector, MobileLanguagePicker } from '../components/LanguageSelector';
import { ThemeDropdown } from '../components/ThemeDropdown';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { getUniversityDisplayName } from '../types';
import { 
    BookOpen, Users, GraduationCap, ArrowRight, ShieldCheck, 
    Zap, LineChart, Globe, ChevronRight, Play, Star, ChevronDown, CheckCircle2, Moon, Sun, Monitor, Search, X, Download, AlertCircle, FileText, Menu,
    Sparkles, Layers, Building2, Award, HelpCircle, Phone, Mail, Clock, Lock
} from 'lucide-react';

export const Landing = ({ onLogin, onAcademics }: { onLogin: () => void, onAcademics?: () => void }) => {
    const { theme, setThemeMode, students, examResults, behaviorRecords, faculties, exams, universityInfo } = useData();
    const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchError, setSearchError] = useState('');
    const [dossierStudent, setDossierStudent] = useState<any>(null);
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const pt = getPublicTranslations(theme.language);
    const isRTL = theme.language === 'ar';

    const handleHeroSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setSearchError('');
        if (!searchQuery.trim()) {
            setIsLookupModalOpen(true);
            return;
        }
        const found = students.find(s => s.studentId.toLowerCase() === searchQuery.toLowerCase().trim());
        if (found) {
            setDossierStudent(found);
            setIsLookupModalOpen(true);
        } else {
            setSearchError(pt.lookupModal.notFound);
            setIsLookupModalOpen(true);
        }
    };

    const handleLookupSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSearchError('');
        const found = students.find(s => s.studentId.toLowerCase() === searchQuery.toLowerCase().trim());
        if (found) {
            setDossierStudent(found);
        } else {
            setSearchError(pt.lookupModal.notFound);
        }
    };
    
    const closeLookup = () => {
        setIsLookupModalOpen(false);
        setDossierStudent(null);
        setSearchQuery('');
        setSearchError('');
    };

    const getStudentExams = (id: string) => examResults.filter(r => r.studentId === id).slice(0, 5);
    const getStudentBehavior = (id: string) => behaviorRecords.filter(r => r.studentId === id).slice(0, 5);

    const getStudentGPA = (id: string) => {
        const results = examResults.filter(e => e.studentId === id);
        if (results.length === 0) return '0.00';
        let totalGP = 0;
        results.forEach(r => {
            const examDef = exams.find(e => e.id === r.examId);
            const total = examDef?.totalMarks || 100;
            const percentage = (r.score / total) * 100;
            if (percentage >= 90) totalGP += 4.0;
            else if (percentage >= 80) totalGP += 3.5;
            else if (percentage >= 70) totalGP += 3.0;
            else if (percentage >= 60) totalGP += 2.5;
            else if (percentage >= 50) totalGP += 2.0;
        });
        return (totalGP / results.length).toFixed(2);
    };

    const featureIcons = [Users, GraduationCap, BookOpen, ShieldCheck, LineChart, Globe];

    return (
        <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 selection:bg-indigo-500/20 ${isRTL ? 'font-arabic' : 'font-sans'}`} dir={isRTL ? 'rtl' : 'ltr'}>
            {/* Navigation */}
            <nav className="fixed top-0 w-full z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-all duration-300">
                <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
                    {/* Zone 1: Academic Institution Wordmark */}
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink">
                        <div 
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white overflow-hidden shrink-0"
                            style={{ backgroundColor: theme.primaryColor, boxShadow: `0 4px 14px 0 ${theme.primaryColor}55` }}
                        >
                            {universityInfo?.logoUrl ? (
                                <img src={universityInfo.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                            ) : (
                                <GraduationCap size={20} className="text-white" />
                            )}
                        </div>
                        <div className="flex flex-col min-w-0">
                            <span className="font-black text-sm sm:text-base md:text-lg tracking-tight text-slate-900 dark:text-white leading-tight truncate max-w-[115px] xs:max-w-[160px] sm:max-w-[260px] md:max-w-[320px] lg:max-w-[360px]" title={getUniversityDisplayName(universityInfo, theme.language)}>
                                {getUniversityDisplayName(universityInfo, theme.language)}
                            </span>
                            <span 
                                className="text-[9px] sm:text-[10.5px] font-bold tracking-wider uppercase truncate max-w-[115px] xs:max-w-[160px] sm:max-w-[260px] md:max-w-[320px] lg:max-w-[360px]"
                                style={{ color: theme.primaryColor }}
                                title={pt.nav.centerOfExcellence}
                            >
                                {pt.nav.centerOfExcellence}
                            </span>
                        </div>
                    </div>

                    {/* Zone 2: Primary Navigation Links (Desktop) */}
                    <div className="hidden lg:flex items-center gap-6 xl:gap-8 text-sm font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <a href="#features" className="hover:text-primary transition-colors whitespace-nowrap shrink-0">
                            {pt.nav.features}
                        </a>
                        {onAcademics && (
                            <button onClick={onAcademics} className="hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                                {pt.nav.academics}
                            </button>
                        )}
                        <a href="#governance" className="hover:text-primary transition-colors whitespace-nowrap shrink-0">
                            {pt.nav.governance}
                        </a>
                        <a href="#testimonials" className="hover:text-primary transition-colors whitespace-nowrap shrink-0">
                            {pt.nav.accreditation}
                        </a>
                    </div>

                    {/* Zone 3: Actions & Quick Utilities (Responsive) */}
                    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                        {/* Mobile Quick Search Button (Hidden on mobile per user request) */}
                        <button 
                            onClick={() => setIsLookupModalOpen(true)}
                            className="hidden p-2 text-slate-500 hover:text-primary dark:text-slate-400 dark:hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title={pt.nav.idLookup}
                            aria-label="Verify Student"
                        >
                            <Search size={17} />
                        </button>

                        {/* PWA Install Button (Desktop & Mobile) */}
                        <div className="flex items-center">
                            <PWAInstallButton lang={theme.language} />
                        </div>

                        {/* Language Selector Dropdown (Desktop) */}
                        <div className="hidden sm:flex items-center">
                            <LanguageSelector />
                        </div>

                        {/* Theme Switcher Dropdown (Desktop: Light, Dark, System Auto) */}
                        <div className="hidden lg:flex items-center">
                            <ThemeDropdown />
                        </div>

                        {/* Sign In Primary CTA */}
                        <button 
                            onClick={onLogin} 
                            className="h-9 sm:h-10 px-3 sm:px-6 min-w-0 sm:min-w-[140px] justify-center rounded-lg sm:rounded-xl active:scale-98 text-white text-xs sm:text-sm font-bold tracking-wide transition-all shadow-xs hover:shadow flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer hover:opacity-95 shrink-0"
                            style={{ backgroundColor: theme.primaryColor, boxShadow: `0 8px 20px -4px ${theme.primaryColor}66` }}
                        >
                            <ShieldCheck size={15} className="shrink-0" />
                            <span className="hidden xs:inline">{pt.nav.portalLogin}</span>
                            <span className="xs:hidden">{pt.nav.login}</span>
                        </button>

                        {/* Mobile Menu Hamburger Button */}
                        <button 
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
                            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none shrink-0"
                            aria-label="Toggle navigation menu"
                        >
                            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation Dropdown */}
                {isMobileMenuOpen && (
                    <div className="lg:hidden border-t border-slate-200/80 dark:border-slate-800/80 bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl px-4 py-4 pb-8 space-y-3.5 shadow-xl animate-in slide-in-from-top-2 duration-200 max-h-[calc(100dvh-4.5rem)] sm:max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain menu-scrollbar">
                        {/* Quick Action in Mobile: Student ID search bar */}
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                            <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                                <GraduationCap size={16} style={{ color: theme.primaryColor }} />
                                <span>{pt.nav.studentRegistry}</span>
                            </div>
                            <button 
                                onClick={() => { setIsMobileMenuOpen(false); setIsLookupModalOpen(true); }}
                                className="px-3 py-1.5 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs hover:opacity-95"
                                style={{ backgroundColor: theme.primaryColor }}
                            >
                                <Search size={12} />
                                <span>{pt.nav.lookup}</span>
                            </button>
                        </div>

                        {/* Mobile Language Picker */}
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60 space-y-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                <Globe size={14} style={{ color: theme.primaryColor }} />
                                <span>{pt.nav.language}</span>
                            </div>
                            <MobileLanguagePicker />
                        </div>

                        {/* Navigation Links with Icons */}
                        <div className="flex flex-col space-y-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                            <a 
                                href="#features" 
                                onClick={() => setIsMobileMenuOpen(false)} 
                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <Zap size={16} className="text-slate-400" />
                                <span>{pt.nav.featuresAndInfra}</span>
                            </a>
                            {onAcademics && (
                                <button 
                                    onClick={() => { setIsMobileMenuOpen(false); onAcademics(); }} 
                                    className="flex items-center gap-3 py-2.5 px-3 text-start rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full"
                                >
                                    <BookOpen size={16} className="text-slate-400" />
                                    <span>{pt.nav.academicCatalog}</span>
                                </button>
                            )}
                            <a 
                                href="#governance" 
                                onClick={() => setIsMobileMenuOpen(false)} 
                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <ShieldCheck size={16} className="text-slate-400" />
                                <span>{pt.nav.govAndAdmin}</span>
                            </a>
                            <a 
                                href="#testimonials" 
                                onClick={() => setIsMobileMenuOpen(false)} 
                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <FileText size={16} className="text-slate-400" />
                                <span>{pt.nav.accredAndStandards}</span>
                            </a>
                        </div>

                        {/* Mobile Footer Area inside Drawer: Appearance */}
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between px-2">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{pt.nav.appearance}</span>
                            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                                <button 
                                    onClick={() => setThemeMode('light')} 
                                    className={`p-1.5 rounded-md text-xs transition-colors ${theme.mode === 'light' ? 'bg-white shadow-xs font-bold' : 'text-slate-400'}`}
                                    style={theme.mode === 'light' ? { color: theme.primaryColor } : {}}
                                    title="Light Mode"
                                >
                                    <Sun size={13} />
                                </button>
                                <button 
                                    onClick={() => setThemeMode('dark')} 
                                    className={`p-1.5 rounded-md text-xs transition-colors ${theme.mode === 'dark' ? 'bg-slate-700 shadow-xs font-bold' : 'text-slate-400'}`}
                                    style={theme.mode === 'dark' ? { color: theme.primaryColor } : {}}
                                    title="Dark Mode"
                                >
                                    <Moon size={13} />
                                </button>
                                <button 
                                    onClick={() => setThemeMode('system')} 
                                    className={`p-1.5 rounded-md text-xs transition-colors ${theme.mode === 'system' ? 'bg-white dark:bg-slate-700 shadow-xs font-bold' : 'text-slate-400'}`}
                                    style={theme.mode === 'system' ? { color: theme.primaryColor } : {}}
                                    title="System Mode"
                                >
                                    <Monitor size={13} />
                                </button>
                            </div>
                        </div>

                        <div className="pt-2">
                            <PWAInstallButton variant="full" lang={theme.language} className="w-full" />
                        </div>

                        {/* Direct Portal Login in Mobile Drawer */}
                        <button 
                            onClick={() => { setIsMobileMenuOpen(false); onLogin(); }}
                            className="w-full h-11 mt-1 rounded-xl text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all hover:opacity-95 cursor-pointer"
                            style={{ backgroundColor: theme.primaryColor, boxShadow: `0 6px 18px -3px ${theme.primaryColor}55` }}
                        >
                            <ShieldCheck size={16} />
                            <span>{pt.nav.signInPortal}</span>
                        </button>
                    </div>
                )}
            </nav>

            {/* Hero Section */}
            <section className="pt-28 pb-20 md:pt-40 md:pb-28 px-4 sm:px-6 lg:px-8 overflow-hidden relative border-b border-slate-200/60 dark:border-slate-800/60 bg-gradient-to-b from-slate-50 via-white to-slate-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
                {/* Dynamic animated atmospheric backdrop */}
                <div 
                    className="absolute top-10 left-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none animate-float-slow opacity-20"
                    style={{ backgroundColor: theme.primaryColor }}
                />
                <div className="absolute top-20 right-1/4 w-[28rem] h-[28rem] bg-sky-500/10 dark:bg-violet-600/10 rounded-full blur-3xl pointer-events-none animate-float-delayed" />
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:28px_28px] opacity-[0.18] dark:opacity-[0.12] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

                <div className="max-w-7xl mx-auto flex flex-col items-center text-center relative z-10">
                    {/* Animated Live Status Kicker */}
                    <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-xs mb-7 backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-500 hover:border-primary transition-colors">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: theme.primaryColor }}></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ backgroundColor: theme.primaryColor }}></span>
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-wide">
                            {pt.hero.kickerYear}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">|</span>
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                            {pt.hero.multiCampusReady}
                        </span>
                    </div>
                    
                    {/* Dominant Animated Headline */}
                    <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight leading-[1.08] mb-6 max-w-5xl text-slate-900 dark:text-white animate-in fade-in slide-in-from-bottom-5 duration-700" style={{ textWrap: 'balance' }}>
                        {pt.hero.titleMain}{' '}
                        <span className="relative inline-block text-transparent bg-clip-text underline decoration-wavy decoration-2 underline-offset-8" style={{ backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, #9333ea, #06b6d4)` }}>
                            {pt.hero.titleHighlight}
                        </span>
                    </h1>
                    
                    {/* Value Proposition Description */}
                    <p className="text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-400 mb-9 max-w-3xl leading-relaxed animate-in fade-in slide-in-from-bottom-7 duration-700">
                        {pt.hero.description}
                    </p>
                    
                    {/* Unified Interactive Credential & Registry Console */}
                    <div className="w-full max-w-2xl mx-auto mb-14 animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <form onSubmit={handleHeroSearch} className="relative group">
                            <div className="relative flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-slate-200/90 dark:border-slate-700/90 rounded-2xl p-1.5 sm:p-2 shadow-2xl shadow-slate-900/10 dark:shadow-black/50 hover:border-slate-300 dark:hover:border-slate-600 transition-all focus-within:ring-4 focus-within:ring-primary/20">
                                <div className="flex items-center ps-2 sm:ps-3 text-slate-400">
                                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm" style={{ backgroundColor: theme.primaryColor }}>
                                        <Search size={18} />
                                    </div>
                                </div>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={theme.language === 'ar' ? 'أدخل الرقم الجامعي للطالب (مثال: RVU-2026-0842)...' : theme.language === 'so' ? 'Geli ID-ga ardayga (tusaale: RVU-2026-0842)...' : 'Enter Student ID (e.g. RVU-2026-0842)...'}
                                    className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                                    dir={isRTL ? 'rtl' : 'ltr'}
                                />
                                <button
                                    type="submit"
                                    className="h-10 sm:h-11 px-4 sm:px-6 rounded-xl text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 shadow-md hover:opacity-95 active:scale-98 cursor-pointer"
                                    style={{ backgroundColor: theme.primaryColor }}
                                >
                                    <ShieldCheck size={15} />
                                    <span className="hidden xs:inline">{theme.language === 'ar' ? 'فحص السجل' : theme.language === 'so' ? 'Xaqiiji Diiwaanka' : 'Verify Record'}</span>
                                    <span className="xs:hidden">{theme.language === 'ar' ? 'فحص' : theme.language === 'so' ? 'Hubi' : 'Verify'}</span>
                                </button>
                            </div>
                        </form>

                        {/* Interactive Quick Badges Strip */}
                        <div className="flex flex-wrap items-center justify-center gap-y-2 gap-x-5 mt-4 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1.5">
                                <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                                <span>{theme.language === 'ar' ? 'فحص فوري لسجلات التخرج والدرجات' : theme.language === 'so' ? 'Xaqiijinta tooska ah ee shahaadada & GPA-ga' : 'Real-time Degree & GPA Verification'}</span>
                            </span>
                            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: theme.primaryColor }}></span>
                                <span>{theme.language === 'ar' ? 'تشفير معتمد SHA-256' : theme.language === 'so' ? 'Amni Sare SHA-256' : 'SHA-256 Encrypted'}</span>
                            </span>
                            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
                            <button 
                                onClick={onLogin} 
                                className="hover:underline font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                style={{ color: theme.primaryColor }}
                            >
                                <Lock size={12} />
                                <span>{theme.language === 'ar' ? 'بوابة دخول النظام' : theme.language === 'so' ? 'Gelitaanka Nidaamka' : 'Portal Sign In'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Live Institutional Proof Metrics Strip */}
                    <div className="w-full max-w-4xl grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/70 shadow-sm mb-16 text-start">
                        <div className="p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all duration-300 group">
                            <div className="flex items-center justify-between">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{pt.hero.activeStudents}</p>
                                <span className="w-2 h-2 rounded-full bg-emerald-500 group-hover:animate-ping"></span>
                            </div>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                                {students.length > 0 ? students.length.toLocaleString() : '1,420'}+
                            </p>
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 flex items-center gap-1">
                                <span>●</span> {pt.hero.verifiedEnrolled}
                            </p>
                        </div>

                        <div className="p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all duration-300">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{pt.hero.academicFaculties}</p>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                                {faculties.length > 0 ? faculties.length : '8'}
                            </p>
                            <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-0.5">{pt.hero.degreeDepartments}</p>
                        </div>

                        <div className="p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all duration-300">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{pt.hero.examSchedules}</p>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                                {exams.length > 0 ? exams.length : '24'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">{pt.hero.proctoredBoards}</p>
                        </div>

                        <div className="p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all duration-300">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{pt.hero.securityLedger}</p>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                                99.98%
                            </p>
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">{pt.hero.cloudUptime}</p>
                        </div>
                    </div>

                    {/* Dominant Visual Anchor: Institutional Platform Preview */}
                    <div className="w-full max-w-5xl relative group">
                        <div className="absolute -inset-1.5 bg-gradient-to-r from-indigo-500/20 via-sky-500/20 to-purple-500/20 rounded-3xl blur-2xl opacity-50 group-hover:opacity-80 transition duration-700" />
                        
                        {/* Interactive Floating Card 1 (Top) */}
                        <div className="hidden md:flex absolute -top-6 -left-6 rtl:-left-auto rtl:-right-6 z-20 items-center gap-3 p-3.5 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xl shadow-slate-900/10 animate-float-slow">
                            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                                <CheckCircle2 size={18} />
                            </div>
                            <div className="text-start">
                                <p className="text-xs font-bold text-slate-900 dark:text-white">{pt.hero.automatedGpa}</p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400">{pt.hero.semesterClearance}</p>
                            </div>
                        </div>

                        {/* Interactive Floating Card 2 (Bottom) */}
                        <div className="hidden md:flex absolute -bottom-6 -right-6 rtl:-right-auto rtl:-left-6 z-20 items-center gap-3 p-3.5 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xl shadow-slate-900/10 animate-float-delayed">
                            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                                <ShieldCheck size={18} />
                            </div>
                            <div className="text-start">
                                <p className="text-xs font-bold text-slate-900 dark:text-white">{pt.hero.proctoredExamSec}</p>
                                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                    {pt.hero.tamperProofDossier}
                                </p>
                            </div>
                        </div>

                        {/* Main Mockup Window */}
                        <div className="relative rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-900 p-2 sm:p-3 shadow-2xl shadow-indigo-950/20 dark:shadow-black/70 overflow-hidden">
                            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 text-xs text-slate-400 mb-2">
                                <div className="flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                                    <span className="ml-2 font-mono text-[11px] text-slate-400 hidden sm:inline">
                                        edubahsane.edu / institutional-control-matrix
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                    <span>{pt.hero.liveSystem}</span>
                                </div>
                            </div>
                            
                            <div className="relative overflow-hidden rounded-xl bg-slate-950 aspect-[16/9] group-hover:scale-[1.01] transition-transform duration-700">
                                <img 
                                    src={heroCampusPlatformImg} 
                                    alt="EduBahsane Institutional Management Interface" 
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                        // Fallback to static public asset path in deployment
                                        e.currentTarget.src = '/assets/images/hero_campus_platform_1790250453248.jpg';
                                    }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="py-24 sm:py-32 bg-white dark:bg-slate-900 relative scroll-mt-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-20">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold mb-3.5 shadow-2xs mx-auto" style={{ backgroundColor: `${theme.primaryColor}14`, color: theme.primaryColor, borderColor: `${theme.primaryColor}33` }}>
                            <Zap size={15} style={{ color: theme.primaryColor }} />
                            <span>
                                {theme.language === 'ar' ? 'البنية التحتية والتقنيات الأساسية' : theme.language === 'so' ? 'Kaabayaasha & Astaamaha Nidaamka' : 'Core Institutional Infrastructure'}
                            </span>
                            <span className="w-1 h-1 rounded-full opacity-60" style={{ backgroundColor: theme.primaryColor }}></span>
                            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                                {theme.language === 'ar' ? 'معايير مؤسسية' : theme.language === 'so' ? 'HEER SARE' : 'ENTERPRISE READY'}
                            </span>
                        </div>

                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                            {theme.language === 'ar' ? 'بنية تقنية بمعايير ' : theme.language === 'so' ? 'Qaab-dhismeedka Heer Sare & ' : 'Enterprise-Grade Architecture & '}
                            <span className="text-transparent bg-clip-text" style={{ backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, #9333ea, #0284c7)` }}>
                                {theme.language === 'ar' ? 'مؤسسية رائدة' : theme.language === 'so' ? 'Awoodda Nidaamka' : 'Operational Intelligence'}
                            </span>
                        </h2>

                        <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl mx-auto">
                            {pt.features.subtitle}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {pt.features.items.map((feat, i) => {
                            const IconComponent = featureIcons[i % featureIcons.length];
                            return (
                                <div key={i} className="p-8 rounded-[2rem] bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 hover:shadow-xl hover:-translate-y-1 transition-all group text-start">
                                    <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                        <IconComponent size={24} style={{ color: theme.primaryColor }} />
                                    </div>
                                    <h3 className="text-xl font-bold mb-3">{feat.title}</h3>
                                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-sm sm:text-base">{feat.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Academics Preview Section */}
            <section className="py-24 sm:py-32 relative overflow-hidden bg-gradient-to-b from-white via-indigo-50/25 to-slate-50 dark:from-slate-900 dark:via-slate-900/90 dark:to-slate-950 border-t border-slate-200/70 dark:border-slate-800/80">
                <div className="absolute top-1/4 -left-20 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-10 right-0 w-[30rem] h-[30rem] bg-sky-500/10 dark:bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:32px_32px] opacity-[0.07] dark:opacity-[0.05] pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="mb-14 sm:mb-16">
                        <div className="flex flex-col items-center text-center max-w-3xl mx-auto pb-8 border-b border-slate-200/80 dark:border-slate-800/80">
                            <div className="flex flex-col items-center text-center">
                                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-3.5 shadow-2xs mx-auto border" style={{ backgroundColor: `${theme.primaryColor}14`, color: theme.primaryColor, borderColor: `${theme.primaryColor}33` }}>
                                    <GraduationCap size={15} style={{ color: theme.primaryColor }} />
                                    <span>{pt.academicsPreview.accreditedPrograms}</span>
                                    <span className="w-1 h-1 rounded-full opacity-60" style={{ backgroundColor: theme.primaryColor }}></span>
                                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">{pt.academicsPreview.certified}</span>
                                </div>

                                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.15] text-center">
                                    {pt.academicsPreview.titleDisciplines}{' '}
                                    <span className="text-transparent bg-clip-text" style={{ backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, #9333ea, #0284c7)` }}>
                                        {pt.academicsPreview.titlePathways}
                                    </span>
                                </h2>

                                <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base mt-3 leading-relaxed text-center max-w-2xl mx-auto">
                                    {pt.academicsPreview.subtitle}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                                <div className="flex items-center gap-2 px-4 py-2.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-xl border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs font-mono">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                    <span>{faculties.length > 0 ? faculties.length : 8} {pt.academicsPreview.facultiesCount}</span>
                                    <span className="text-slate-300 dark:text-slate-700">|</span>
                                    <span style={{ color: theme.primaryColor }} className="font-bold">
                                        {(faculties.reduce((sum, f) => sum + (f.programs ? f.programs.length : 0), 0) || 12)}+ {pt.academicsPreview.degreesCount}
                                    </span>
                                </div>

                                {onAcademics && (
                                    <button 
                                        onClick={onAcademics} 
                                        className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold text-xs uppercase tracking-wider shadow-md hover:-translate-y-0.5 active:scale-98 transition-all whitespace-nowrap cursor-pointer hover:opacity-95"
                                        style={{ backgroundColor: theme.primaryColor, boxShadow: `0 8px 20px -4px ${theme.primaryColor}55` }}
                                    >
                                        <BookOpen size={14} />
                                        <span>{pt.academicsPreview.degreeCatalog}</span>
                                        <ArrowRight size={14} className={`transition-transform ${isRTL ? 'rotate-180 group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'}`} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                    
                    {/* Faculty & Degree Program Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                        {faculties.slice(0, 3).map((fac, i) => {
                            const facPrograms = fac.programs || [];
                            const cardAccents = [
                                {
                                    gradient: 'from-indigo-600 to-violet-600',
                                    glow: 'shadow-indigo-500/20',
                                    badge: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60',
                                    icon: Layers
                                },
                                {
                                    gradient: 'from-sky-600 to-indigo-600',
                                    glow: 'shadow-sky-500/20',
                                    badge: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/60',
                                    icon: Sparkles
                                },
                                {
                                    gradient: 'from-violet-600 to-purple-600',
                                    glow: 'shadow-violet-500/20',
                                    badge: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60',
                                    icon: Building2
                                }
                            ];
                            const accent = cardAccents[i % cardAccents.length];
                            const IconComponent = accent.icon;

                            return (
                                <div 
                                    key={fac.id} 
                                    className="group relative p-7 sm:p-8 rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 hover:border-indigo-300 dark:hover:border-indigo-600/70 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between text-start"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-4 mb-6">
                                            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${accent.gradient} text-white flex items-center justify-center shadow-lg ${accent.glow} group-hover:scale-105 transition-transform duration-300 shrink-0`}>
                                                <IconComponent size={24} />
                                            </div>
                                            
                                            <div className="flex flex-col items-end rtl:items-start">
                                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold tracking-wider uppercase border ${accent.badge}`}>
                                                    {fac.code || 'FAC'}
                                                </span>
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-1">
                                                    {pt.academicsPreview.accreditedUnit}
                                                </span>
                                            </div>
                                        </div>

                                        <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                            {fac.name}
                                        </h3>
                                        
                                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-6">
                                            <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
                                            <span>{pt.academicsPreview.dean}: <strong className="text-slate-700 dark:text-slate-200 font-semibold">{fac.dean || 'Dean of Faculty'}</strong></span>
                                        </p>

                                        {/* Curricular Programs List */}
                                        <div className="space-y-2.5 mb-6">
                                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                                                <span>{pt.academicsPreview.degreeProgramsHeader}</span>
                                                <span className="font-mono font-bold" style={{ color: theme.primaryColor }}>{facPrograms.length} {pt.academicsPreview.offerings}</span>
                                            </div>

                                            {facPrograms.slice(0, 3).map((prog: any, idx: number) => (
                                                <div 
                                                    key={idx} 
                                                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/70 flex items-center justify-between gap-3 group-hover:bg-slate-100/80 dark:group-hover:bg-slate-800 transition-colors"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <GraduationCap size={16} style={{ color: theme.primaryColor }} className="shrink-0" />
                                                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                                            {prog.name}
                                                        </p>
                                                    </div>
                                                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-600 shrink-0">
                                                        {prog.durationYears || 4} {pt.academicsPreview.yrs}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Bottom CTA */}
                                    <div className="pt-5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                            {pt.academicsPreview.admissionsOpen}
                                        </span>
                                        
                                        {onAcademics && (
                                            <button 
                                                onClick={onAcademics}
                                                className="text-xs font-bold flex items-center gap-1 group/btn transition-colors hover:opacity-85 cursor-pointer"
                                                style={{ color: theme.primaryColor }}
                                            >
                                                <span>{pt.academicsPreview.viewCatalog}</span>
                                                <ChevronRight size={14} className={`transition-transform ${isRTL ? 'rotate-180 group-hover/btn:-translate-x-1' : 'group-hover/btn:translate-x-1'}`} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Integrated Institutional Academic Banner */}
                    <div className="mt-12 p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden border flex flex-col md:flex-row items-center justify-between gap-6" style={{ background: `linear-gradient(135deg, ${theme.primaryColor}ee 0%, #0f172a 100%)`, borderColor: `${theme.primaryColor}55` }}>
                        <div className="absolute top-0 right-1/4 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-20" style={{ backgroundColor: theme.primaryColor }} />
                        
                        <div className="relative z-10 flex items-center gap-4 text-start">
                            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white shrink-0">
                                <Award size={24} />
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-white tracking-tight">
                                    {pt.academicsPreview.nationalCurriculum}
                                </h4>
                                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl mt-0.5">
                                    {pt.academicsPreview.nationalCurriculumDesc}
                                </p>
                            </div>
                        </div>

                        {onAcademics && (
                            <button 
                                onClick={onAcademics}
                                className="relative z-10 h-11 px-6 rounded-xl bg-white hover:bg-slate-50 font-bold text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 whitespace-nowrap shrink-0 active:scale-98 cursor-pointer"
                                style={{ color: theme.primaryColor }}
                            >
                                <BookOpen size={14} style={{ color: theme.primaryColor }} />
                                <span>{pt.academicsPreview.accessCatalog}</span>
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* Institutional Governance Section */}
            <section id="governance" className="py-24 sm:py-32 relative bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800/80 scroll-mt-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="max-w-3xl mx-auto text-center mb-16">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold mb-3.5 shadow-2xs mx-auto" style={{ backgroundColor: `${theme.primaryColor}14`, color: theme.primaryColor, borderColor: `${theme.primaryColor}33` }}>
                            <ShieldCheck size={15} style={{ color: theme.primaryColor }} />
                            <span>{pt.governance.badge}</span>
                            <span className="w-1 h-1 rounded-full opacity-60" style={{ backgroundColor: theme.primaryColor }}></span>
                            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">{pt.governance.charterCompliant}</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                            {pt.governance.heading}{' '}
                            <span className="text-transparent bg-clip-text" style={{ backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, #9333ea, #0284c7)` }}>
                                {pt.governance.headingHighlight}
                            </span>
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl mx-auto">
                            {pt.governance.subtitle}
                        </p>
                    </div>

                    {/* Governance 4 Pillars Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
                        {pt.governance.pillars.map((pillar, idx) => {
                            const pillarIcons = [Award, Building2, FileText, ShieldCheck];
                            const PillarIcon = pillarIcons[idx % pillarIcons.length];
                            return (
                                <div 
                                    key={idx}
                                    className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 hover:shadow-lg transition-all duration-300 flex flex-col justify-between text-start"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-4">
                                            <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-700/80 border border-slate-200/60 dark:border-slate-600 shadow-2xs flex items-center justify-center" style={{ color: theme.primaryColor }}>
                                                <PillarIcon size={22} />
                                            </div>
                                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white dark:bg-slate-700 border border-slate-200/60 dark:border-slate-600 text-slate-600 dark:text-slate-300">
                                                {pillar.badge}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                                            {pillar.title}
                                        </h3>
                                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                            {pillar.desc}
                                        </p>
                                    </div>
                                    <div className="mt-6 pt-4 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center text-[11px] font-semibold" style={{ color: theme.primaryColor }}>
                                        <span>{pt.governance.activeProtocol}</span>
                                        <CheckCircle2 size={13} className="ms-auto text-emerald-500" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Interactive Governance Telemetry & Access Box */}
                    <div className="rounded-3xl p-8 text-white border shadow-xl relative overflow-hidden" style={{ background: `linear-gradient(135deg, #090d16 0%, #0f172a 50%, #090d16 100%)`, borderColor: `${theme.primaryColor}44` }}>
                        <div className="absolute -right-10 -bottom-10 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-20" style={{ backgroundColor: theme.primaryColor }} />
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
                            <div className="lg:col-span-7 text-start">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider mb-4 border" style={{ backgroundColor: `${theme.primaryColor}22`, color: theme.primaryColor, borderColor: `${theme.primaryColor}44` }}>
                                    <ShieldCheck size={14} />
                                    <span>{pt.governance.zeroTrust}</span>
                                </span>
                                <h3 className="text-2xl sm:text-3xl font-black tracking-tight mb-3">
                                    {pt.governance.decentralizedIntegrity}
                                </h3>
                                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-xl">
                                    {pt.governance.ledgerDesc}
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
                                    <div>
                                        <p className="text-2xl font-black font-mono text-emerald-400">100%</p>
                                        <p className="text-[11px] text-slate-400">{pt.governance.auditTrace}</p>
                                    </div>
                                    <div>
                                        <p className="text-2xl font-black font-mono" style={{ color: theme.primaryColor }}>256-bit</p>
                                        <p className="text-[11px] text-slate-400">{pt.governance.cryptoSeal}</p>
                                    </div>
                                    <div>
                                        <p className="text-2xl font-black font-mono text-amber-400">{pt.governance.multiRoleApproval}</p>
                                        <p className="text-[11px] text-slate-400">{pt.governance.badge}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="lg:col-span-5 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-5 sm:p-6 text-start flex flex-col justify-between gap-5 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
                                
                                {/* Status Header */}
                                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                    <div className="flex items-center gap-2.5">
                                        <div className="relative flex h-3 w-3">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                                        </div>
                                        <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                                            {theme.language === 'ar' ? 'النظام نشط وموثق' : theme.language === 'so' ? 'Nidaamku Wuu Firfircoon Yahay' : 'System Live & Verified'}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-mono text-slate-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                                        TLS 1.3 / AES-256
                                    </span>
                                </div>

                                {/* Security Badges List */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] transition-colors">
                                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                            <ShieldCheck size={16} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-white tracking-tight truncate">
                                                {theme.language === 'ar' ? 'شهادة الأمان الدولية ISO 27001' : theme.language === 'so' ? 'Shahaadada Amniga ee ISO 27001' : 'ISO/IEC 27001 Certified Security'}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                                {theme.language === 'ar' ? 'حماية مشددة لسجلات الطلاب والدرجات' : theme.language === 'so' ? 'Ilaalin buuxda oo xogta ardayda & buundooyinka ah' : 'Strict student records & grading protection'}
                                            </p>
                                        </div>
                                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                                    </div>

                                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] transition-colors">
                                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" style={{ color: theme.primaryColor }}>
                                            <Award size={16} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-white tracking-tight truncate">
                                                {theme.language === 'ar' ? 'معايير وزارة التعليم العالي' : theme.language === 'so' ? 'Heerarka Wasaaradda Waxbarashada Sare' : 'HEC Institutional Accreditation'}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                                {theme.language === 'ar' ? 'مطابق للوائح الاعتماد الأكاديمي الوطني' : theme.language === 'so' ? 'Waafaqsan shuruucda aqoonsiga qaranka' : 'Compliant with national academic charters'}
                                            </p>
                                        </div>
                                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                                    </div>

                                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] transition-colors">
                                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                            <FileText size={16} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-white tracking-tight truncate">
                                                {theme.language === 'ar' ? 'سجل تدقيق إداري غير قابل للتعديل' : theme.language === 'so' ? 'Diiwaanka Hubinta ee Aan La Tirtiri Karin' : 'Immutable Audit Log & Ledger'}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                                {theme.language === 'ar' ? 'توثيق وتتبع فوري لجميع القرارات الإدارية' : theme.language === 'so' ? 'Raadraac toos ah oo tallaabo kasta oo maamul leh' : 'Real-time trace for institutional actions'}
                                            </p>
                                        </div>
                                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                                    </div>
                                </div>

                                {/* Security Hash Footer Note */}
                                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10.5px] font-mono text-slate-400">
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: theme.primaryColor }}></span>
                                        <span>HASH: SHA-256 SECURED</span>
                                    </span>
                                    <span className="text-emerald-400 font-semibold">100% VERIFIED</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Social Proof / Testimonials Section */}
            <section id="testimonials" className="py-24 bg-slate-50 dark:bg-slate-800/20 border-y border-slate-200/50 dark:border-slate-800/50">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <div className="text-start">
                            <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-6">{pt.testimonials.trustedTitle}</h2>
                            <p className="text-lg text-slate-500 dark:text-slate-400 mb-8">{pt.testimonials.trustedSubtitle}</p>
                            <ul className="space-y-4">
                                {pt.testimonials.bullets.map((item, i) => (
                                    <li key={i} className="flex items-center gap-3 text-slate-700 dark:text-slate-300 font-medium">
                                        <CheckCircle2 size={20} style={{ color: theme.primaryColor }} className="shrink-0" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-start items-stretch">
                            <div className="p-8 rounded-[2rem] bg-white dark:bg-slate-900 shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between h-full">
                                <div>
                                    <div className="flex text-amber-400 mb-4">
                                        {[...Array(5)].map((_, i) => <Star key={i} size={16} className="fill-current" />)}
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-300 mb-6 font-medium leading-relaxed">{pt.testimonials.q1}</p>
                                </div>
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60">
                                    <p className="font-bold text-slate-900 dark:text-white whitespace-nowrap truncate">{pt.testimonials.q1Author}</p>
                                    <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mt-1">{pt.testimonials.q1Role}</p>
                                </div>
                            </div>
                            <div className="p-8 rounded-[2rem] bg-white dark:bg-slate-900 shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between h-full">
                                <div>
                                    <div className="flex text-amber-400 mb-4">
                                        {[...Array(5)].map((_, i) => <Star key={i} size={16} className="fill-current" />)}
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-300 mb-6 font-medium leading-relaxed">{pt.testimonials.q2}</p>
                                </div>
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60">
                                    <p className="font-bold text-slate-900 dark:text-white whitespace-nowrap truncate">{pt.testimonials.q2Author}</p>
                                    <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mt-1">{pt.testimonials.q2Role}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Academic Inquiries & Student FAQ / Helpdesk Section */}
            <section id="faq" className="py-24 relative overflow-hidden bg-slate-900 border-t border-slate-800 scroll-mt-20">
                <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950" />
                <div className="absolute top-1/4 -right-20 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-10" style={{ backgroundColor: theme.primaryColor }} />
                <div className="absolute bottom-0 -left-20 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-10" style={{ backgroundColor: theme.primaryColor }} />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-white">
                    {/* Header */}
                    <div className="max-w-3xl mx-auto text-center mb-16">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold mb-4 shadow-2xs mx-auto" style={{ backgroundColor: `${theme.primaryColor}22`, color: theme.primaryColor, borderColor: `${theme.primaryColor}44` }}>
                            <HelpCircle size={15} />
                            <span>
                                {theme.language === 'ar' ? 'مركز الاستفسارات والدعم الأكاديمي' : theme.language === 'so' ? 'Xarunta Weydiimaha & Caawinta Ardayda' : 'Academic Inquiries & Support Hub'}
                            </span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                            {theme.language === 'ar' ? 'الأسئلة الشائعة والمعلومات ' : theme.language === 'so' ? 'Su\'aalaha Badanaa La Isweydiiyo & ' : 'Frequently Asked Questions & '}
                            <span className="text-transparent bg-clip-text" style={{ backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, #38bdf8, #818cf8)` }}>
                                {theme.language === 'ar' ? 'الأكاديمية المعتمدة' : theme.language === 'so' ? 'Hagaha Rasmiga ah' : 'Institutional Guide'}
                            </span>
                        </h2>
                        <p className="text-slate-400 text-sm sm:text-base mt-4 max-w-2xl mx-auto leading-relaxed">
                            {theme.language === 'ar' 
                                ? 'إجابات شاملة حول إجراءات القبول والتسجيل، والتحقق الرقمي من الشهادات، وضوابط الامتحانات، ووسائل التواصل المباشر مع مكاتب الجامعة.' 
                                : theme.language === 'so'
                                ? 'Jawaabo faahfaahsan oo ku saabsan diiwaangelinta, xaqiijinta rasmiga ah ee shahaadooyinka, imtixaannada, iyo xafiisyada adeegga ardayda ee jaamacadda.'
                                : 'Comprehensive answers regarding admissions, digital credential verification, examinations, tuition schedules, and direct campus departmental helpdesks.'}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Column 1: FAQ Accordions (7 cols) */}
                        <div className="lg:col-span-7 space-y-4 text-start">
                            {[
                                {
                                    q: theme.language === 'ar' 
                                        ? 'كيف يتم التحقق الرقمي من صحة شهادات وسجلات الطلاب؟' 
                                        : theme.language === 'so' 
                                        ? 'Sidee loo xaqiijiyaa saxnimada shahaadada ama diiwaanka ardayga?' 
                                        : 'How are student degrees and academic transcripts verified?',
                                    a: theme.language === 'ar'
                                        ? 'يحتوي كل سجل أكاديمي على رقم قيد جامعي فريد وتشفير رقمي معتمد. يمكن لأرباب العمل والجهات الرسمية إدخال الرقم الجامعي في نافذة التحقق السريع أعلى الصفحة للحصول على إثبات القيد الفوري.'
                                        : theme.language === 'so'
                                        ? 'Arday kasta wuxuu leeyahay lambar aqoonsi (Student ID) oo ku diiwaangashan kaydka dhexe. Waxaad si degdeg ah ugu hubin kartaa bogga sare adigoo isticmaalaya qeybta baadhitaanka ID-ga si aad u hesho xogta rasmiga ah ee ardayga.'
                                        : 'Every degree and transcript is issued with a unique institutional ID registered in our verified registry. Employers and institutions can verify records in real-time via the search lookup tool in the top navigation.'
                                },
                                {
                                    q: theme.language === 'ar' 
                                        ? 'ما هي متطلبات وشروط القبول للعام الجامعي الجديد؟' 
                                        : theme.language === 'so' 
                                        ? 'Waa maxay shuruudaha gelitaanka jaamacadda iyo diiwaangelinta cusub?' 
                                        : 'What are the general admission criteria for new applicants?',
                                    a: theme.language === 'ar'
                                        ? 'يُشترط تقديم شهادة الثانوية العامة المعتمدة، وسيرة ذاتية أكاديمية، واجتياز اختبار القبول والمقابلة الشخصية للكلية المرغوبة قبل استكمال إجراءات القيد النهائي.'
                                        : theme.language === 'so'
                                        ? 'Ardaydu waa inay keenaan shahaadada dugsiga sare ee rasmiga ah, buuxiyaan foomka codsiga ee kulliyadda ay rabaan, ayna maraan imtixaanka qiimaynta heerka aqoonta ee jaamacadda.'
                                        : 'Applicants must present official secondary graduation certificates, submit verified identification dossiers, and meet the specific prerequisite criteria established by the faculty council.'
                                },
                                {
                                    q: theme.language === 'ar' 
                                        ? 'متى وكيف تُنشر نتائج الامتحانات الفصلية والتقييمات؟' 
                                        : theme.language === 'so' 
                                        ? 'Sidee ardaydu u helaan natiijooyinka imtixaannada iyo buundooyinka?' 
                                        : 'How and when are semester exam results and GPA reports released?',
                                    a: theme.language === 'ar'
                                        ? 'تُنشر النتائج مباشرة على البوابة الإلكترونية الموحدة فور مصادقة عمادة الكلية ولجنة الامتحانات العليا، ويتم إشعار الطالب برسالة فورية تتضمن كشف الدرجات التفصيلي.'
                                        : theme.language === 'so'
                                        ? 'Natiijooyinka waxaa si toos ah loogu daabacaa bogga ardayda (Student Portal) isla marka uu hormuudka kulliyaddu ansixiyo imtixaanka, arday walbana wuxuu arki karaa buundooyinka iyo GPA-giisa.'
                                        : 'Semester results and cumulative grade point averages (GPA) are directly released onto the internal student portal once formally approved by faculty boards and the examination council.'
                                },
                                {
                                    q: theme.language === 'ar' 
                                        ? 'ما هي قنوات سداد الرسوم الدراسية وخيارات التقسيط المتاحة؟' 
                                        : theme.language === 'so' 
                                        ? 'Sidee loo bixiyaa lacagaha fiiga waxbarashada ee jaamacadda?' 
                                        : 'What payment options and installment plans are available for tuition?',
                                    a: theme.language === 'ar'
                                        ? 'تُقبل المدفوعات عبر الحسابات المصرفية المعتمدة للجامعة أو بوابات الدفع الإلكتروني، وتصدر إيصالات السداد المالية آلياً مع تحديث فوري لذمة الطالب المالية.'
                                        : theme.language === 'so'
                                        ? 'Bixinta lacagaha waxbarashada waxaa lagu bixin karaa akoonnada bangiyada ee jaamacadda ama nidaamyada lacag-bixinta elektaroonigga ah, waxaana la siinayaa risiid rasmi ah oo nidaamka ku xafidan.'
                                        : 'Tuition fees may be settled through designated institutional bank accounts or integrated digital payment channels, generating instant receipts automatically reflected in student accounts.'
                                }
                            ].map((faq, index) => {
                                const isOpen = openFaq === index;
                                return (
                                    <div 
                                        key={index} 
                                        className="rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.05] transition-all overflow-hidden"
                                    >
                                        <button 
                                            onClick={() => setOpenFaq(isOpen ? null : index)}
                                            className="w-full p-5 text-start flex items-center justify-between gap-4 font-bold text-sm sm:text-base cursor-pointer"
                                        >
                                            <span className="flex items-center gap-3">
                                                <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono shrink-0 bg-white/10 text-slate-300">
                                                    {index + 1}
                                                </span>
                                                <span className={isOpen ? 'text-white' : 'text-slate-200'}>{faq.q}</span>
                                            </span>
                                            <ChevronDown 
                                                size={18} 
                                                className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}`} 
                                                style={isOpen ? { color: theme.primaryColor } : {}}
                                            />
                                        </button>
                                        {isOpen && (
                                            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-white/5 ps-14">
                                                {faq.a}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Column 2: Direct Institutional Helpdesk & Contacts (5 cols) */}
                        <div className="lg:col-span-5 space-y-4 text-start">
                            <div className="p-6 rounded-2xl bg-gradient-to-br from-white/[0.07] to-white/[0.02] border border-white/15 backdrop-blur-md">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: theme.primaryColor }}>
                                        <Building2 size={20} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-base">
                                            {theme.language === 'ar' ? 'مكاتب شؤون الطلاب والقبول' : theme.language === 'so' ? 'Xafiisyada Diiwaangelinta & Ardayda' : 'Admissions & Student Affairs'}
                                        </h3>
                                        <p className="text-[11px] text-slate-400 font-mono">
                                            {theme.language === 'ar' ? 'متاح للمراجعات والاستفسارات الرسمية' : theme.language === 'so' ? 'U furan dhammaan ardayda iyo waalidiinta' : 'Official Institutional Desk'}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-3 border-t border-white/10 text-xs">
                                    <div className="flex items-start gap-3 text-slate-300">
                                        <Mail size={16} className="shrink-0 text-slate-400 mt-0.5" />
                                        <div>
                                            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                                                {theme.language === 'ar' ? 'البريد الإلكتروني للقبول' : theme.language === 'so' ? 'Iimaylka Rasmiga ah' : 'Admissions Email'}
                                            </p>
                                            <a href={`mailto:${universityInfo?.email || 'info@university.edu'}`} className="hover:text-white font-mono transition-colors">
                                                {universityInfo?.email || 'admissions@university.edu'}
                                            </a>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-3 text-slate-300">
                                        <Phone size={16} className="shrink-0 text-slate-400 mt-0.5" />
                                        <div>
                                            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                                                {theme.language === 'ar' ? 'هاتف الاستعلامات المباشر' : theme.language === 'so' ? 'Khadka Tooska ah ee Telefoonka' : 'Direct Helpline'}
                                            </p>
                                            <a href={`tel:${universityInfo?.phone || '+123456789'}`} className="hover:text-white font-mono transition-colors">
                                                {universityInfo?.phone || '+252 61 000 0000'}
                                            </a>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-3 text-slate-300">
                                        <Clock size={16} className="shrink-0 text-slate-400 mt-0.5" />
                                        <div>
                                            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                                                {theme.language === 'ar' ? 'أوقات الدوام الرسمي' : theme.language === 'so' ? 'Saacadaha Shaqada Rasmiga ah' : 'Working Hours'}
                                            </p>
                                            <p className="text-slate-300">
                                                {theme.language === 'ar' ? 'السبت - الخميس: 8:00 ص - 4:00 م' : theme.language === 'so' ? 'Sabti - Arbaco: 8:00 Subaxnimo - 4:00 Galabnimo' : 'Saturday – Thursday: 8:00 AM – 4:00 PM'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Quick Action Box */}
                            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs font-bold text-white">
                                        {theme.language === 'ar' ? 'هل تحتاج إلى استخراج وثيقة رسمية؟' : theme.language === 'so' ? 'Ma u baahan tahay xaqiijin shahaado?' : 'Need to verify an official credential?'}
                                    </p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        {theme.language === 'ar' ? 'استخدم أداة البحث عن الرقم الجامعي' : theme.language === 'so' ? 'Geli ID-ga ardayga si aad u hesho xogtiisa' : 'Query student registry via Student ID'}
                                    </p>
                                </div>
                                <button 
                                    onClick={() => setIsLookupModalOpen(true)}
                                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white shrink-0 active:scale-95 transition-all shadow-md cursor-pointer hover:opacity-95"
                                    style={{ backgroundColor: theme.primaryColor }}
                                >
                                    {theme.language === 'ar' ? 'استعلام' : theme.language === 'so' ? 'Baadh Hadda' : 'Verify'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-950 text-slate-400 pt-16 pb-12 border-t border-slate-900">
                <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 text-start pb-12">
                    <div className="col-span-1 md:col-span-2">
                        <div className="flex items-center gap-3 mb-6">
                            <div 
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm overflow-hidden shrink-0"
                                style={{ backgroundColor: theme.primaryColor }}
                            >
                                {universityInfo?.logoUrl ? (
                                    <img src={universityInfo.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                                ) : (
                                    <GraduationCap size={20} className="text-white" />
                                )}
                            </div>
                            <span className="font-black text-xl text-white tracking-tight">{getUniversityDisplayName(universityInfo, theme.language)}</span>
                        </div>
                        <p className="max-w-sm leading-relaxed text-sm">{pt.footer.systemDesc}</p>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-4 uppercase tracking-widest text-xs">{pt.footer.academicGov}</h4>
                        <ul className="space-y-3 text-sm">
                            <li><a href="#features" className="hover:text-white transition-colors">{pt.nav.features}</a></li>
                            {onAcademics && <li><button onClick={onAcademics} className="hover:text-white transition-colors">{pt.nav.academics}</button></li>}
                            <li><a href="#governance" className="hover:text-white transition-colors">{pt.nav.governance}</a></li>
                            <li><a href="#testimonials" className="hover:text-white transition-colors">{pt.nav.accreditation}</a></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-4 uppercase tracking-widest text-xs">{pt.footer.complianceStandards}</h4>
                        <ul className="space-y-3 text-sm">
                            <li className="text-slate-400">{pt.footer.hecAccred}</li>
                            <li className="text-slate-400">{pt.footer.isoSec}</li>
                            <li className="text-slate-400">{pt.footer.tamperProofDossierFooter}</li>
                            <li className="text-slate-400">{pt.footer.dataProtection}</li>
                        </ul>
                    </div>
                </div>

                {/* Bottom Copyright Bar */}
                <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-slate-900/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <p>© {new Date().getFullYear()} {getUniversityDisplayName(universityInfo, theme.language)}. {pt.footer.rights}</p>
                    <div className="flex items-center gap-6 text-[11px]">
                        <span>SSL 256-Bit Encrypted</span>
                        <span>•</span>
                        <span>ISO 27001 Certified</span>
                    </div>
                </div>
            </footer>

            {/* Dossier Lookup Modal */}
            {isLookupModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeLookup}></div>
                    
                    {!dossierStudent ? (
                        <div className="relative bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-700 p-8 w-full max-w-md animate-in zoom-in-95 duration-200">
                            <button onClick={closeLookup} className="absolute top-4 right-4 rtl:right-auto rtl:left-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                                <X size={20} />
                            </button>
                            <div className="flex justify-center mb-6">
                                <div 
                                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg"
                                    style={{ backgroundColor: theme.primaryColor, boxShadow: `0 8px 20px -4px ${theme.primaryColor}55` }}
                                >
                                    <Search size={30} />
                                </div>
                            </div>
                            <h3 className="text-2xl font-black text-center mb-2">{pt.lookupModal.title}</h3>
                            <p className="text-slate-500 text-center mb-8 text-sm">{pt.lookupModal.subtitle}</p>
                            
                            <form onSubmit={handleLookupSubmit} className="space-y-4">
                                <div>
                                    <input 
                                        type="text" 
                                        placeholder={pt.lookupModal.placeholder}
                                        value={searchQuery}
                                        onChange={e => setSearchQuery(e.target.value)}
                                        className="w-full px-5 py-4 rounded-xl bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 font-bold transition-all text-center uppercase"
                                        autoFocus
                                    />
                                    {searchError && (
                                        <p className="text-rose-500 text-xs font-bold mt-3 text-center flex items-center justify-center gap-1"><AlertCircle size={14}/> {searchError}</p>
                                    )}
                                </div>
                                <button 
                                    type="submit" 
                                    className="w-full h-14 text-white rounded-xl font-bold transition-all shadow-lg hover:opacity-95 cursor-pointer"
                                    style={{ backgroundColor: theme.primaryColor, boxShadow: `0 10px 25px -4px ${theme.primaryColor}55` }}
                                >
                                    {pt.lookupModal.retrieveBtn}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <div className="relative bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 text-start">
                            {/* Header Banner */}
                            <div className="text-white p-8 relative shrink-0" style={{ backgroundColor: theme.primaryColor }}>
                                <div className="absolute top-0 right-0 p-32 bg-white/10 rounded-full blur-[100px] pointer-events-none"></div>
                                <div className="flex justify-between items-start relative z-10">
                                    <div className="flex gap-6 items-center">
                                        <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center text-3xl font-black shadow-xl" style={{ color: theme.primaryColor }}>
                                            {dossierStudent.firstName[0]}{dossierStudent.lastName[0]}
                                        </div>
                                        <div>
                                            <h2 className="text-3xl font-black">{dossierStudent.firstName} {dossierStudent.lastName}</h2>
                                            <p className="text-indigo-100 font-medium mt-1 opacity-90">{dossierStudent.program} &bull; {dossierStudent.faculty}</p>
                                            <div className="flex gap-3 mt-3">
                                                <span className="px-3 py-1 bg-black/20 backdrop-blur-sm rounded-full text-xs font-bold uppercase tracking-wider">#{dossierStudent.studentId}</span>
                                                <span className="px-3 py-1 bg-emerald-500/20 backdrop-blur-sm text-emerald-100 border border-emerald-500/30 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                                                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div> {pt.lookupModal.activeBadge}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-3">
                                        <button className="h-10 px-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl text-sm font-bold transition-colors flex items-center gap-2">
                                            <Download size={16} /> {pt.lookupModal.exportBtn}
                                        </button>
                                        <button onClick={closeLookup} className="h-10 w-10 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transition-colors">
                                            <X size={20} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Dossier Content */}
                            <div className="flex-1 overflow-y-auto p-8 bg-slate-50 dark:bg-slate-900/50">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">{pt.lookupModal.gpaIndex}</p>
                                        <p className="text-3xl font-black font-mono" style={{ color: theme.primaryColor }}>{getStudentGPA(dossierStudent.id)}</p>
                                    </div>
                                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">{pt.lookupModal.activeLevel}</p>
                                        <p className="text-3xl font-black text-slate-800 dark:text-white font-mono">Y{dossierStudent.year} S{dossierStudent.semester}</p>
                                    </div>
                                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">{pt.lookupModal.financialStatus}</p>
                                        <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                                            $0 <span className="text-xs bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded-md uppercase tracking-wider">{pt.lookupModal.cleared}</span>
                                        </p>
                                    </div>
                                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">{pt.lookupModal.admittedYear}</p>
                                        <p className="text-3xl font-black text-slate-800 dark:text-white font-mono">202{6 - dossierStudent.year}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {/* Exams Section */}
                                    <div className="space-y-4">
                                        <h3 className="text-lg font-black flex items-center gap-2">
                                            <FileText size={18} style={{ color: theme.primaryColor }} /> 
                                            {pt.lookupModal.assessmentHistory}
                                        </h3>
                                        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                                            {getStudentExams(dossierStudent.id).length > 0 ? (
                                                <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                                    {getStudentExams(dossierStudent.id).map((res: any, i: number) => (
                                                        <div key={i} className="p-4 flex items-center justify-between">
                                                            <div>
                                                                <p className="font-bold text-slate-900 dark:text-white">{pt.lookupModal.examPrefix}{res.examId.substring(0, 4)}</p>
                                                                <p className="text-xs text-slate-500">{res.date}</p>
                                                            </div>
                                                            <div className="text-end">
                                                                <p className="font-black font-mono" style={{ color: theme.primaryColor }}>{res.score}/100</p>
                                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">GP: {(res.score/20).toFixed(1)}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="p-8 text-center text-slate-500">
                                                    <p className="text-sm font-medium">{pt.lookupModal.noAssessments}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    {/* Behavior Section */}
                                    <div className="space-y-4">
                                        <h3 className="text-lg font-black flex items-center gap-2">
                                            <ShieldCheck size={18} style={{ color: theme.primaryColor }} /> 
                                            {pt.lookupModal.conductLedger}
                                        </h3>
                                        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                                            {getStudentBehavior(dossierStudent.id).length > 0 ? (
                                                <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                                    {getStudentBehavior(dossierStudent.id).map((beh: any, i: number) => (
                                                        <div key={i} className="p-4">
                                                            <div className="flex items-center justify-between mb-1">
                                                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${beh.type === 'Positive' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'}`}>
                                                                    {beh.type}
                                                                </span>
                                                                <span className="text-xs text-slate-500 font-medium">{beh.date}</span>
                                                            </div>
                                                            <p className="text-sm text-slate-700 dark:text-slate-300 font-medium leading-snug">{beh.description}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="p-8 text-center text-slate-500">
                                                    <p className="text-sm font-medium">{pt.lookupModal.noConduct}</p>
                                                    <p className="text-xs mt-1">{pt.lookupModal.goodStanding}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
