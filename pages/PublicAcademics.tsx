import React, { useState, useMemo } from 'react';
import { useData } from '../services/dataService';
import { getPublicTranslations } from '../services/publicPageTranslations';
import { LanguageSelector, MobileLanguagePicker } from '../components/LanguageSelector';
import { ThemeDropdown } from '../components/ThemeDropdown';
import { getUniversityDisplayName } from '../types';
import { 
    Building2, Layers, ArrowLeft, Moon, Sun, Monitor, ShieldCheck, 
    Search, X, GraduationCap, ArrowRight, Download, AlertCircle, 
    FileText, CheckCircle2, BookOpen, Clock, Calendar, Users, 
    Sparkles, Compass, Menu, HelpCircle, Mail, Phone, Zap, Globe
} from 'lucide-react';

interface PublicAcademicsProps {
    onBack: () => void;
    onLogin?: () => void;
}

export const PublicAcademics: React.FC<PublicAcademicsProps> = ({ onBack, onLogin }) => {
    const { faculties, courses, students, exams, examResults, behaviorRecords, theme, setThemeMode, universityInfo } = useData();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFacultyId, setSelectedFacultyId] = useState<string>('all');
    const [selectedProgram, setSelectedProgram] = useState<any | null>(null);

    // ID Lookup Modal States
    const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
    const [idSearchQuery, setIdSearchQuery] = useState('');
    const [idSearchError, setIdSearchError] = useState('');
    const [dossierStudent, setDossierStudent] = useState<any>(null);

    const pt = getPublicTranslations(theme.language);
    const isRTL = theme.language === 'ar';

    // Total degree programs count across all faculties
    const totalProgramsCount = useMemo(() => {
        return faculties.reduce((acc, f) => acc + (f.programs ? f.programs.length : 0), 0);
    }, [faculties]);

    // Filtered faculties and programs based on search and selected faculty
    const filteredFaculties = useMemo(() => {
        return faculties.map(fac => {
            const matchesFacultyFilter = selectedFacultyId === 'all' || fac.id === selectedFacultyId;
            if (!matchesFacultyFilter) return null;

            const filteredPrograms = (fac.programs || []).filter(prog => {
                if (!searchQuery.trim()) return true;
                const query = searchQuery.toLowerCase();
                return prog.name.toLowerCase().includes(query) ||
                    fac.name.toLowerCase().includes(query) ||
                    fac.code.toLowerCase().includes(query);
            });

            if (filteredPrograms.length === 0 && searchQuery.trim() && fac.name.toLowerCase().includes(searchQuery.toLowerCase())) {
                return fac;
            }

            if (filteredPrograms.length === 0 && searchQuery.trim()) {
                return null;
            }

            return {
                ...fac,
                programs: filteredPrograms
            };
        }).filter(Boolean) as typeof faculties;
    }, [faculties, selectedFacultyId, searchQuery]);

    // Student Lookup Functions
    const handleLookupSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIdSearchError('');
        const found = students.find(s => s.studentId.toLowerCase() === idSearchQuery.toLowerCase().trim());
        if (found) {
            setDossierStudent(found);
        } else {
            setIdSearchError(pt.lookupModal.notFound);
        }
    };
    
    const closeLookup = () => {
        setIsLookupModalOpen(false);
        setDossierStudent(null);
        setIdSearchQuery('');
        setIdSearchError('');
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

    return (
        <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 selection:bg-indigo-500/20 ${isRTL ? 'font-arabic' : 'font-sans'}`} dir={isRTL ? 'rtl' : 'ltr'}>
            {/* Navigation Header */}
            <nav className="fixed top-0 w-full z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-all duration-300">
                <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
                    {/* Zone 1: Academic Institution Wordmark */}
                    <div 
                        onClick={onBack}
                        className="flex items-center gap-2 sm:gap-3 min-w-0 shrink cursor-pointer group"
                        title={pt.nav.backToOverview}
                        role="button"
                        tabIndex={0}
                    >
                        <div 
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white overflow-hidden shrink-0 group-hover:scale-105 transition-transform"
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
                        <button onClick={onBack} className="hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                            {pt.nav.features}
                        </button>
                        <button 
                            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
                            className="font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            style={{ color: theme.primaryColor }}
                        >
                            {pt.nav.academics}
                        </button>
                        <button 
                            onClick={() => {
                                onBack();
                                setTimeout(() => {
                                    const el = document.getElementById('governance');
                                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                                }, 50);
                            }} 
                            className="hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                            {pt.nav.governance}
                        </button>
                        <button 
                            onClick={() => {
                                onBack();
                                setTimeout(() => {
                                    const el = document.getElementById('testimonials');
                                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                                }, 50);
                            }} 
                            className="hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                            {pt.nav.accreditation}
                        </button>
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

                        {/* Language Selector Dropdown (Desktop) */}
                        <div className="hidden sm:flex items-center">
                            <LanguageSelector />
                        </div>

                        {/* Theme Switcher Dropdown (Desktop: Light, Dark, System Auto) */}
                        <div className="hidden lg:flex items-center">
                            <ThemeDropdown />
                        </div>

                        {/* Sign In Primary CTA */}
                        {onLogin && (
                            <button 
                                onClick={onLogin} 
                                className="h-9 sm:h-10 px-3 sm:px-6 min-w-0 sm:min-w-[140px] justify-center rounded-lg sm:rounded-xl active:scale-98 text-white text-xs sm:text-sm font-bold tracking-wide transition-all shadow-xs hover:shadow flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer hover:opacity-95 shrink-0"
                                style={{ backgroundColor: theme.primaryColor, boxShadow: `0 8px 20px -4px ${theme.primaryColor}66` }}
                            >
                                <ShieldCheck size={15} className="shrink-0" />
                                <span className="hidden xs:inline">{pt.nav.portalLogin}</span>
                                <span className="xs:hidden">{pt.nav.login}</span>
                            </button>
                        )}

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
                        {/* Quick Action: Student ID Search */}
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                            <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                                <GraduationCap size={16} style={{ color: theme.primaryColor }} />
                                <span>{pt.nav.studentRegistry}</span>
                            </div>
                            <button 
                                onClick={() => { setIsMobileMenuOpen(false); setIsLookupModalOpen(true); }}
                                className="px-3 py-1.5 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer hover:opacity-95"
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
                            <button 
                                onClick={() => { setIsMobileMenuOpen(false); onBack(); }} 
                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-start w-full"
                            >
                                <Zap size={16} className="text-slate-400" />
                                <span>{pt.nav.featuresAndInfra}</span>
                            </button>
                            <button 
                                onClick={() => { setIsMobileMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl font-semibold text-start w-full"
                                style={{ backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor }}
                            >
                                <BookOpen size={16} style={{ color: theme.primaryColor }} />
                                <span>{pt.nav.academicCatalog}</span>
                            </button>
                            <button 
                                onClick={() => { 
                                    setIsMobileMenuOpen(false); 
                                    onBack(); 
                                    setTimeout(() => {
                                        const el = document.getElementById('governance');
                                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                                    }, 50);
                                }} 
                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-start w-full"
                            >
                                <ShieldCheck size={16} className="text-slate-400" />
                                <span>{pt.nav.govAndAdmin}</span>
                            </button>
                            <button 
                                onClick={() => { 
                                    setIsMobileMenuOpen(false); 
                                    onBack(); 
                                    setTimeout(() => {
                                        const el = document.getElementById('testimonials');
                                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                                    }, 50);
                                }} 
                                className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-start w-full"
                            >
                                <FileText size={16} className="text-slate-400" />
                                <span>{pt.nav.accredAndStandards}</span>
                            </button>
                        </div>

                        {/* Appearance Switcher */}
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

                        {/* Sign in Button */}
                        {onLogin && (
                            <button 
                                onClick={() => { setIsMobileMenuOpen(false); onLogin(); }}
                                className="w-full h-11 mt-1 rounded-xl text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all hover:opacity-95 cursor-pointer"
                                style={{ backgroundColor: theme.primaryColor, boxShadow: `0 6px 18px -3px ${theme.primaryColor}55` }}
                            >
                                <ShieldCheck size={16} />
                                <span>{pt.nav.signInPortal}</span>
                            </button>
                        )}
                    </div>
                )}
            </nav>

            {/* Academic Hero Banner */}
            <div className="relative pt-28 pb-16 md:pt-40 md:pb-20 border-b border-slate-200/70 dark:border-slate-800/80 bg-gradient-to-b from-slate-100/80 via-white to-slate-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 overflow-hidden">
                <div 
                    className="absolute top-10 right-1/4 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-20"
                    style={{ backgroundColor: theme.primaryColor }}
                />
                <div className="absolute bottom-5 left-1/4 w-96 h-96 bg-sky-500/10 dark:bg-sky-600/5 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.12] dark:opacity-[0.08] pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
                    {/* Live Kicker */}
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs mb-6 backdrop-blur-md">
                        <GraduationCap size={15} style={{ color: theme.primaryColor }} />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {pt.publicAcademics.heroKicker}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">|</span>
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                            {pt.publicAcademics.accredited}
                        </span>
                    </div>

                    <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-slate-900 dark:text-white mb-5 leading-tight" style={{ textWrap: 'balance' }}>
                        {pt.publicAcademics.titleFaculties}{' '}
                        <span className="text-transparent bg-clip-text" style={{ backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, #0284c7)` }}>
                            {pt.publicAcademics.titleDegrees}
                        </span>
                    </h1>
                    
                    <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-base sm:text-lg mb-10 leading-relaxed">
                        {pt.publicAcademics.subtitle}
                    </p>

                    {/* Integrated Search and Filter Controls */}
                    <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 p-2 sm:p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg shadow-indigo-950/5 dark:shadow-black/40 flex flex-col sm:flex-row items-center gap-2 mb-8">
                        <div className="relative flex-1 w-full">
                            <Search size={18} className="absolute left-4 rtl:left-auto rtl:right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input 
                                type="text" 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={pt.publicAcademics.searchPlaceholder}
                                className="w-full pl-11 rtl:pl-4 rtl:pr-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200/70 dark:border-slate-700/60 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-start"
                            />
                            {searchQuery && (
                                <button 
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </div>

                        {selectedFacultyId !== 'all' && (
                            <button 
                                onClick={() => setSelectedFacultyId('all')} 
                                className="text-xs font-semibold hover:underline px-3 py-2 shrink-0 cursor-pointer"
                                style={{ color: theme.primaryColor }}
                            >
                                {pt.publicAcademics.resetFilters}
                            </button>
                        )}
                    </div>

                    {/* Faculty Quick Filter Pills */}
                    <div className="flex flex-wrap items-center justify-center gap-2 max-w-4xl mx-auto">
                        <button
                            onClick={() => setSelectedFacultyId('all')}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                            style={selectedFacultyId === 'all' ? {
                                backgroundColor: theme.primaryColor,
                                color: '#ffffff',
                                boxShadow: `0 4px 12px -2px ${theme.primaryColor}66`
                            } : {
                                border: '1px solid rgba(148, 163, 184, 0.3)'
                            }}
                        >
                            {pt.publicAcademics.allFaculties} ({faculties.length})
                        </button>
                        {faculties.map(fac => (
                            <button
                                key={fac.id}
                                onClick={() => setSelectedFacultyId(fac.id)}
                                className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                                style={selectedFacultyId === fac.id ? {
                                    backgroundColor: theme.primaryColor,
                                    color: '#ffffff',
                                    boxShadow: `0 4px 12px -2px ${theme.primaryColor}66`
                                } : {
                                    border: '1px solid rgba(148, 163, 184, 0.3)'
                                }}
                            >
                                <span>{fac.code}</span>
                                <span className="opacity-70 text-[10px]">({fac.programs ? fac.programs.length : 0})</span>
                            </button>
                        ))}
                    </div>

                    {/* Academic Performance Strip */}
                    <div className="mt-12 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-white/70 dark:bg-slate-800/50 backdrop-blur-md rounded-2xl border border-slate-200/70 dark:border-slate-700/60 shadow-xs text-start">
                        <div className="p-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.totalFaculties}</span>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-0.5">{faculties.length}</p>
                            <span className="text-[11px] font-medium" style={{ color: theme.primaryColor }}>{pt.publicAcademics.autonomousBoards}</span>
                        </div>
                        <div className="p-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.degreeProgramsCount}</span>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-0.5">{totalProgramsCount}</p>
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{pt.publicAcademics.bachelorsMasters}</span>
                        </div>
                        <div className="p-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.curriculumUnits}</span>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-0.5">{courses.length || '38'}+</p>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{pt.publicAcademics.accreditedModules}</span>
                        </div>
                        <div className="p-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.accreditationGrade}</span>
                            <p className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-0.5">Grade A+</p>
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{pt.publicAcademics.hecCertified}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Academic Content Area */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                {filteredFaculties.length === 0 ? (
                    <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 max-w-xl mx-auto">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 border" style={{ backgroundColor: `${theme.primaryColor}14`, color: theme.primaryColor, borderColor: `${theme.primaryColor}30` }}>
                            <HelpCircle size={26} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{pt.publicAcademics.noMatchTitle}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                            {pt.publicAcademics.noMatchDesc.replace('{query}', searchQuery)}
                        </p>
                        <button 
                            onClick={() => { setSearchQuery(''); setSelectedFacultyId('all'); }}
                            className="px-5 py-2.5 rounded-xl text-white font-bold text-xs transition-colors cursor-pointer hover:opacity-95"
                            style={{ backgroundColor: theme.primaryColor }}
                        >
                            {pt.publicAcademics.viewAllPrograms}
                        </button>
                    </div>
                ) : (
                    <div className="space-y-16">
                        {filteredFaculties.map((fac) => {
                            const facultyCoursesCount = courses.filter(c => c.faculty === fac.name || c.faculty === fac.code).length;

                            return (
                                <div key={fac.id} className="scroll-mt-28" id={`faculty-${fac.id}`}>
                                    {/* Faculty Division Card Banner */}
                                    <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-start">
                                        <div className="flex items-center gap-4">
                                            <div className="w-16 h-16 rounded-2xl border flex items-center justify-center shrink-0" style={{ backgroundColor: `${theme.primaryColor}14`, color: theme.primaryColor, borderColor: `${theme.primaryColor}30` }}>
                                                <Building2 size={30} />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold tracking-wider uppercase border" style={{ backgroundColor: `${theme.primaryColor}14`, color: theme.primaryColor, borderColor: `${theme.primaryColor}30` }}>
                                                        {fac.code}
                                                    </span>
                                                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                                        <ShieldCheck size={13} /> {pt.publicAcademics.activeDivision}
                                                    </span>
                                                </div>
                                                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                                                    {fac.name}
                                                </h2>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-3">
                                                    <span>{pt.publicAcademics.deanLabel.replace('{name}', fac.dean || 'Office of Academic Dean')}</span>
                                                    <span>•</span>
                                                    <span>{pt.publicAcademics.curriculumUnitsLabel.replace('{count}', String(facultyCoursesCount > 0 ? facultyCoursesCount : 'Modular'))}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 self-stretch md:self-auto justify-between md:justify-end border-t md:border-t-0 border-slate-100 dark:border-slate-800 pt-4 md:pt-0">
                                            <div className="text-end">
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{pt.publicAcademics.offeredPrograms}</p>
                                                <p className="text-xl font-black font-mono" style={{ color: theme.primaryColor }}>
                                                    {fac.programs.length} {pt.publicAcademics.degreesBadge}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Programs Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {fac.programs.map((prog, idx) => {
                                            const totalSemesters = (prog.durationYears || 4) * (prog.semestersPerYear || 2);

                                            return (
                                                <div 
                                                    key={idx} 
                                                    className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-xl transition-all flex flex-col justify-between group text-start hover:border-primary"
                                                >
                                                    <div>
                                                        <div className="flex justify-between items-start mb-4">
                                                            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold" style={{ backgroundColor: `${theme.primaryColor}14`, color: theme.primaryColor }}>
                                                                <Layers size={18} />
                                                            </div>
                                                            <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full text-[10px] font-bold uppercase tracking-wider border border-slate-200/60 dark:border-slate-700/60">
                                                                {pt.publicAcademics.bachelorsDegree}
                                                            </span>
                                                        </div>

                                                        <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2 transition-colors leading-snug group-hover:text-primary">
                                                            {prog.name}
                                                        </h3>

                                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                                                            {pt.publicAcademics.progDescription.replace('{years}', String(prog.durationYears || 4))}
                                                        </p>

                                                        {/* Program Highlights */}
                                                        <div className="space-y-2 mb-6 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                                                            <div className="flex items-center justify-between">
                                                                <span className="flex items-center gap-1.5 text-slate-400">
                                                                    <Clock size={13} /> {pt.publicAcademics.duration}
                                                                </span>
                                                                <span className="font-bold text-slate-800 dark:text-slate-200">{pt.publicAcademics.academicYears.replace('{years}', String(prog.durationYears || 4))}</span>
                                                            </div>
                                                            <div className="flex items-center justify-between">
                                                                <span className="flex items-center gap-1.5 text-slate-400">
                                                                    <Calendar size={13} /> {pt.publicAcademics.structure}
                                                                </span>
                                                                <span className="font-bold text-slate-800 dark:text-slate-200">{pt.publicAcademics.semesters.replace('{count}', String(totalSemesters))}</span>
                                                            </div>
                                                            <div className="flex items-center justify-between">
                                                                <span className="flex items-center gap-1.5 text-slate-400">
                                                                    <ShieldCheck size={13} /> {pt.publicAcademics.accreditationLabel}
                                                                </span>
                                                                <span className="font-bold text-emerald-600 dark:text-emerald-400">{pt.publicAcademics.tamperProofLedger}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                                                        <button 
                                                            onClick={() => setSelectedProgram({ ...prog, facultyName: fac.name, facultyCode: fac.code, dean: fac.dean })}
                                                            className="text-xs font-bold flex items-center gap-1 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform cursor-pointer"
                                                            style={{ color: theme.primaryColor }}
                                                        >
                                                            <span>{pt.publicAcademics.curriculumMatrix}</span>
                                                            <ArrowRight size={13} className={isRTL ? 'rotate-180' : ''} />
                                                        </button>

                                                        {onLogin && (
                                                            <button 
                                                                onClick={onLogin}
                                                                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px] transition-colors hover:text-primary cursor-pointer"
                                                            >
                                                                {pt.publicAcademics.portalApply}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        {fac.programs.length === 0 && (
                                            <div className="col-span-full p-8 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                                                {pt.publicAcademics.noProgramsUnderFaculty}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Program Details Modal */}
            {selectedProgram && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedProgram(null)} />
                    <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 w-full max-w-xl animate-in zoom-in-95 duration-200 z-10 max-h-[90vh] overflow-y-auto text-start">
                        <button 
                            onClick={() => setSelectedProgram(null)}
                            className="absolute top-4 right-4 rtl:right-auto rtl:left-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                            <X size={20} />
                        </button>

                        <div className="flex items-center gap-2 mb-3">
                            <span className="px-2.5 py-0.5 rounded-md font-mono font-bold text-xs uppercase" style={{ backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor }}>
                                {selectedProgram.facultyCode}
                            </span>
                            <span className="text-xs text-slate-500">{selectedProgram.facultyName}</span>
                        </div>

                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-3">
                            {selectedProgram.name}
                        </h3>

                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                            {pt.publicAcademics.modalCurriculum
                                .replace('{years}', String(selectedProgram.durationYears || 4))
                                .replace('{semesters}', String((selectedProgram.durationYears || 4) * (selectedProgram.semestersPerYear || 2)))}
                        </p>

                        <div className="grid grid-cols-2 gap-3 mb-6">
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.totalDuration}</span>
                                <p className="text-base font-black text-slate-900 dark:text-white">{selectedProgram.durationYears || 4} {pt.academicsPreview.yrs}</p>
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.graduationSemesters}</span>
                                <p className="text-base font-black text-slate-900 dark:text-white">{(selectedProgram.durationYears || 4) * (selectedProgram.semestersPerYear || 2)} {pt.publicAcademics.structure}</p>
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.facultyChair}</span>
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{selectedProgram.dean || 'Academic Board'}</p>
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pt.publicAcademics.degreeCert}</span>
                                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{pt.publicAcademics.nationalAccreditation}</p>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <button 
                                onClick={() => setSelectedProgram(null)}
                                className="px-4 py-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-white text-xs font-bold cursor-pointer"
                            >
                                {pt.publicAcademics.closeWindow}
                            </button>
                            {onLogin && (
                                <button 
                                    onClick={() => { setSelectedProgram(null); onLogin(); }}
                                    className="px-5 py-2.5 rounded-xl text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                                    style={{ backgroundColor: theme.primaryColor, boxShadow: `0 4px 14px -2px ${theme.primaryColor}55` }}
                                >
                                    <ShieldCheck size={14} />
                                    <span>{pt.publicAcademics.accessAdmissions}</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Admissions & Academic Guidance Fast-Track Roadmap */}
            <section className="py-20 bg-slate-900 border-t border-slate-800 relative overflow-hidden text-white">
                <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-10" style={{ backgroundColor: theme.primaryColor }} />

                <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10 text-center">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-5 border" style={{ backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor, borderColor: `${theme.primaryColor}33` }}>
                        <Sparkles size={14} />
                        <span>
                            {theme.language === 'ar' ? 'بوابة الالتحاق والقبول الأكاديمي' : theme.language === 'so' ? 'Hagaha Diiwaangelinta & Aqbalaadda' : 'Admissions & Academic Enrollment'}
                        </span>
                    </div>

                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight mb-4" style={{ textWrap: 'balance' }}>
                        {theme.language === 'ar' ? 'ابدأ مسيرتك الأكاديمية والمهنية مع ' : theme.language === 'so' ? 'Diyaar ma u tahay inaad wax ka barato ' : 'Ready to Advance Your Higher Education at '}
                        <span className="text-transparent bg-clip-text" style={{ backgroundImage: `linear-gradient(135deg, ${theme.primaryColor}, #38bdf8, #818cf8)` }}>
                            {getUniversityDisplayName(universityInfo, theme.language)}
                        </span>
                        {theme.language === 'ar' ? '؟' : '?'}
                    </h2>

                    <p className="text-slate-300 max-w-2xl mx-auto text-xs sm:text-sm md:text-base mb-10 leading-relaxed">
                        {theme.language === 'ar' 
                            ? 'استكشف المعايير المعتمدة للالتحاق بالكليات، ومراحل القبول والتسجيل، والتواصل المباشر مع مكاتب الإرشاد الأكاديمي.' 
                            : theme.language === 'so'
                            ? 'Baro shuruudaha gelitaanka barnaamijyada, habka diiwaangelinta ardayda cusub, iyo sida aad u heli karto la-talin tacliineed oo toos ah.'
                            : 'Explore accredited degree admission prerequisites, structured enrollment steps, and direct departmental academic advisement.'}
                    </p>

                    {/* 3-Step Enrollment Roadmap */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10 text-start">
                        {/* Step 1 */}
                        <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold" style={{ backgroundColor: `${theme.primaryColor}25`, color: theme.primaryColor }}>
                                        <BookOpen size={18} />
                                    </div>
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 bg-white/5 px-2 py-0.5 rounded">
                                        01
                                    </span>
                                </div>
                                <h4 className="text-sm font-bold text-white mb-1.5">
                                    {theme.language === 'ar' ? 'اختيار الكلية والتخصص' : theme.language === 'so' ? 'Xulashada Kulliyadda' : 'Select Faculty & Degree'}
                                </h4>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    {theme.language === 'ar' ? 'استعراض الخطط الدراسية والمقررات المعتمدة لاختيار التخصص المناسب لطموحك.' : theme.language === 'so' ? 'Dooro barnaamijka shahaadada ee ku habboon mustaqbalkaaga iyo hadafkaaga xirfadeed.' : 'Explore accredited curricula and select your target undergraduate or professional pathway.'}
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-white/5 flex items-center text-[11px] font-semibold text-emerald-400">
                                <CheckCircle2 size={13} className="me-1.5 shrink-0" />
                                <span>{theme.language === 'ar' ? 'خطط معتمدة رسمياً' : theme.language === 'so' ? 'Manhaj Qaran oo La Aqoonsan Yahay' : 'Accredited Syllabus'}</span>
                            </div>
                        </div>

                        {/* Step 2 */}
                        <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold" style={{ backgroundColor: `${theme.primaryColor}25`, color: theme.primaryColor }}>
                                        <FileText size={18} />
                                    </div>
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 bg-white/5 px-2 py-0.5 rounded">
                                        02
                                    </span>
                                </div>
                                <h4 className="text-sm font-bold text-white mb-1.5">
                                    {theme.language === 'ar' ? 'تقديم الوثائق والمقابلة' : theme.language === 'so' ? 'Gudbinta Waraaqaha & Qiimaynta' : 'Submit Credentials & Review'}
                                </h4>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    {theme.language === 'ar' ? 'إرفاق شهادة الثانوية العامة واستيفاء شروط القبول المحددة لكل قسم أكاديمي.' : theme.language === 'so' ? 'Keen shahaadada dugsiga sare iyo aqoonsiga rasmiga ah si laguu mariyo qiimaynta.' : 'Submit official secondary certifications and complete departmental prerequisite checks.'}
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-white/5 flex items-center text-[11px] font-semibold text-indigo-400">
                                <ShieldCheck size={13} className="me-1.5 shrink-0" />
                                <span>{theme.language === 'ar' ? 'فحص معايير الوزارة' : theme.language === 'so' ? 'Waafaqsan Heerarka Tacliinta' : 'Council Verified'}</span>
                            </div>
                        </div>

                        {/* Step 3 */}
                        <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold" style={{ backgroundColor: `${theme.primaryColor}25`, color: theme.primaryColor }}>
                                        <GraduationCap size={18} />
                                    </div>
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 bg-white/5 px-2 py-0.5 rounded">
                                        03
                                    </span>
                                </div>
                                <h4 className="text-sm font-bold text-white mb-1.5">
                                    {theme.language === 'ar' ? 'إصدار القيد وبطاقة الطالب' : theme.language === 'so' ? 'Diiwaangelinta & Kaarka Ardayga' : 'Matriculation & Student ID'}
                                </h4>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    {theme.language === 'ar' ? 'استلام الرقم الجامعي المعتمد وتفعيل حساب البوابة الطلابية والبدء في الفصول.' : theme.language === 'so' ? 'Hel lambarka rasmiga ah ee ardayga (Student ID) iyo furaha bogga waxbarashada.' : 'Receive your registered Student ID, secure portal access, and commence lectures.'}
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-white/5 flex items-center text-[11px] font-semibold text-amber-400">
                                <Clock size={13} className="me-1.5 shrink-0" />
                                <span>{theme.language === 'ar' ? 'إجراءات فورية مؤتمتة' : theme.language === 'so' ? 'Hab Toos ah oo Degdeg ah' : 'Automated Clearance'}</span>
                            </div>
                        </div>
                    </div>

                    {/* Departmental Advising & Return Bar */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-slate-300">
                        <div className="flex flex-wrap items-center gap-4 text-start">
                            <span className="text-slate-400 font-medium">
                                {theme.language === 'ar' ? 'مكتب الإرشاد الأكاديمي والقبول:' : theme.language === 'so' ? 'Xafiiska La-talinta & Qoraalka:' : 'Admissions & Academic Advising:'}
                            </span>
                            <a href={`mailto:${universityInfo?.email || 'admissions@university.edu'}`} className="hover:text-white font-mono flex items-center gap-1.5 transition-colors">
                                <Mail size={13} style={{ color: theme.primaryColor }} />
                                <span>{universityInfo?.email || 'admissions@university.edu'}</span>
                            </a>
                            <span className="hidden sm:inline text-slate-600">•</span>
                            <a href={`tel:${universityInfo?.phone || '+252610000000'}`} className="hover:text-white font-mono flex items-center gap-1.5 transition-colors">
                                <Phone size={13} style={{ color: theme.primaryColor }} />
                                <span>{universityInfo?.phone || '+252 61 000 0000'}</span>
                            </a>
                        </div>

                        <button 
                            onClick={onBack}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shrink-0"
                        >
                            <ArrowLeft size={13} className={isRTL ? 'rotate-180' : ''} />
                            <span>{pt.nav.backToOverview}</span>
                        </button>
                    </div>
                </div>
            </section>

            {/* Institutional Standard Footer */}
            <footer className="bg-slate-950 text-slate-400 pt-16 pb-12 border-t border-slate-900">
                <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 text-start pb-12">
                    <div className="col-span-1 md:col-span-2">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm overflow-hidden shrink-0" style={{ backgroundColor: theme.primaryColor }}>
                                {universityInfo?.logoUrl ? (
                                    <img src={universityInfo.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                                ) : (
                                    <GraduationCap size={20} className="text-white" />
                                )}
                            </div>
                            <span className="font-black text-xl text-white tracking-tight">
                                {getUniversityDisplayName(universityInfo, theme.language)}
                            </span>
                        </div>
                        <p className="max-w-sm leading-relaxed text-sm">
                            {pt.footer.systemDesc}
                        </p>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-4 uppercase tracking-widest text-xs">{pt.footer.academicGov}</h4>
                        <ul className="space-y-3 text-sm">
                            <li><button onClick={onBack} className="hover:text-white transition-colors text-start">{pt.nav.backToOverview}</button></li>
                            <li><a href="#faculties" className="hover:text-white transition-colors">{pt.academicsPreview.degreeCatalog}</a></li>
                            <li><button onClick={() => setIsLookupModalOpen(true)} className="hover:text-white transition-colors text-start">{pt.nav.studentRegistry}</button></li>
                            {onLogin && <li><button onClick={onLogin} className="hover:text-white transition-colors text-start">{pt.nav.portalLogin}</button></li>}
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-4 uppercase tracking-widest text-xs">{pt.footer.complianceStandards}</h4>
                        <ul className="space-y-3 text-sm">
                            <li><span className="text-slate-400">{pt.footer.hecAccred}</span></li>
                            <li><span className="text-slate-400">{pt.footer.isoSec}</span></li>
                            <li><span className="text-slate-400">{pt.footer.tamperProofDossierFooter}</span></li>
                            <li><span className="text-slate-400">{pt.footer.dataProtection}</span></li>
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

            {/* Dossier Modal Overlay */}
            {isLookupModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeLookup} />
                    
                    {!dossierStudent ? (
                        <div className="relative bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-700 p-8 w-full max-w-md animate-in zoom-in-95 duration-200 z-10 text-center">
                            <button onClick={closeLookup} className="absolute top-4 right-4 rtl:right-auto rtl:left-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                                <X size={20} />
                            </button>
                            <div className="flex justify-center mb-6">
                                <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor }}>
                                    <Search size={32} />
                                </div>
                            </div>
                            <h3 className="text-2xl font-black text-center mb-2">{pt.lookupModal.title}</h3>
                            <p className="text-slate-500 text-center mb-8 text-sm">{pt.lookupModal.subtitle}</p>
                            
                            <form onSubmit={handleLookupSubmit} className="space-y-4">
                                <div>
                                    <input 
                                        type="text" 
                                        placeholder={pt.lookupModal.placeholder}
                                        value={idSearchQuery}
                                        onChange={e => setIdSearchQuery(e.target.value)}
                                        className="w-full px-5 py-4 rounded-xl bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none font-bold transition-all text-center uppercase"
                                        style={{ borderColor: idSearchQuery ? theme.primaryColor : undefined }}
                                        autoFocus
                                    />
                                    {idSearchError && (
                                        <p className="text-rose-500 text-xs font-bold mt-3 text-center flex items-center justify-center gap-1">
                                            <AlertCircle size={14}/> {idSearchError}
                                        </p>
                                    )}
                                </div>
                                <button 
                                    type="submit" 
                                    className="w-full h-14 text-white rounded-xl font-bold transition-all shadow-lg hover:opacity-95 cursor-pointer"
                                    style={{ backgroundColor: theme.primaryColor, boxShadow: `0 10px 25px -5px ${theme.primaryColor}55` }}
                                >
                                    {pt.lookupModal.retrieveBtn}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <div className="relative bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 z-10 text-start">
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
                                            <p className="text-white/90 font-medium mt-1">{dossierStudent.program} &bull; {dossierStudent.faculty}</p>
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
