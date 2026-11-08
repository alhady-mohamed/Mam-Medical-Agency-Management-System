import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useData } from '../services/dataService';
import { Course, Instructor, Student, Room, SchoolClass, Faculty, Program } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { 
  Plus, Pencil, Trash2, Search, BookOpen, Download, ChevronDown, FileText, Building2, Layers, 
  FileBadge, Users, Briefcase, FilterX, Hash, DoorOpen, Printer, Presentation, LayoutGrid, 
  Award, MapPin, Monitor, Upload, Database, ShieldCheck, Check, AlertCircle, Settings2, 
  ShieldAlert, FileSpreadsheet, CheckCircle, Calendar, Timer, User, Info, FileDown,
  ArrowRight, Zap, GraduationCap, ArrowUpRight, BarChart3, Clock,
  TableProperties, CheckCircle2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const Courses = () => {
  const { courses, addCourse, updateCourse, requestDeletion, faculties, instructors, rooms, classes, students, theme, t } = useData();
  const isRTL = theme.language === 'ar';
  const isSomali = theme.language === 'so';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [viewingCourse, setViewingCourse] = useState<Course | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  
  // Deletion States
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Filter States
  const [filterFaculty, setFilterFaculty] = useState('All');
  const [filterProgram, setFilterProgram] = useState('All');
  const [filterYear, setFilterYear] = useState('All');
  const [filterSemester, setFilterSemester] = useState('All');

  // Pagination State (High-Performance pagination to resolve page heaviness)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9); // 3x3 layout default

  // Export State
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  // Import States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<'input' | 'preview'>('input');
  const [importText, setImportText] = useState('');
  const [parsedCourses, setParsedCourses] = useState<{
    valid: boolean; 
    data?: Partial<Course>; 
    raw: string; 
    message?: string;
  }[]>([]);
  
  const [formData, setFormData] = useState<Partial<Course>>({
    name: '', code: '', faculty: '', program: '', credits: 3, description: '', year: 1, semester: 1, instructorIds: [], roomIds: []
  });

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Ultra high-performance indexed metrics calculation (eliminates render latency)
  const courseMetrics = useMemo(() => {
    // 1. Instructor lookup map
    const instructorMap = new Map<string, string>();
    instructors.forEach(inst => {
      instructorMap.set(inst.id, `${inst.firstName} ${inst.lastName}`);
    });

    // 2. Pre-index class associations and unique student IDs by course in a single pass
    const courseClassMap = new Map<string, { classNames: string[]; studentIds: Set<string> }>();
    classes.forEach(cls => {
      if (Array.isArray(cls.courseIds)) {
        cls.courseIds.forEach(cId => {
          let item = courseClassMap.get(cId);
          if (!item) {
            item = { classNames: [], studentIds: new Set<string>() };
            courseClassMap.set(cId, item);
          }
          item.classNames.push(cls.name);
          if (Array.isArray(cls.studentIds)) {
            cls.studentIds.forEach(sid => item!.studentIds.add(sid));
          }
        });
      }
    });

    const metrics: Record<string, { studentCount: number; classNames: string[]; instructorNames: string[] }> = {};
    courses.forEach(course => {
      const clsData = courseClassMap.get(course.id);
      const studentCount = clsData ? clsData.studentIds.size : 0;
      const classNames = clsData ? clsData.classNames : [];
      
      const instructorNames = (course.instructorIds || []).map(id => {
        return instructorMap.get(id) || (isRTL ? 'كادر غير محدد' : 'Unknown Staff');
      });

      metrics[course.id] = { 
        studentCount, 
        classNames,
        instructorNames
      };
    });
    return metrics;
  }, [courses, classes, instructors, isRTL]);

  const handleOpenAdd = () => {
    setEditingCourse(null);
    setFormData({ name: '', code: '', faculty: '', program: '', credits: 3, description: '', year: 1, semester: 1, instructorIds: [], roomIds: [] });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, course: Course) => {
    e.stopPropagation();
    setEditingCourse(course);
    setFormData(course);
    setIsModalOpen(true);
  };

  const handleDeleteRequest = (e: React.MouseEvent, course: Course) => {
    e.stopPropagation();
    setCourseToDelete(course);
    setDeleteReason('');
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (courseToDelete && deleteReason) {
      requestDeletion({
        entityType: 'Course',
        entityId: courseToDelete.id,
        entityName: `${courseToDelete.code}: ${courseToDelete.name}`,
        reason: deleteReason
      });
      setIsDeleteModalOpen(false);
      setCourseToDelete(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCourse) updateCourse({ ...editingCourse, ...formData } as Course);
    else addCourse({ ...formData, id: crypto.randomUUID() } as Course);
    setIsModalOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setImportText(ev.target?.result as string);
    reader.readAsText(file);
  };

  const parseImportData = () => {
    if (!importText.trim()) return;
    const lines = importText.split(/\r\n|\n/);
    const results = lines.map(line => {
      if (!line.trim() || line.toLowerCase().startsWith('name,') || line.toLowerCase().startsWith('course name')) return null;
      const parts = line.split(/[,\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 4) return { 
        valid: false, 
        raw: line, 
        message: isRTL ? 'يلزم 4 أعمدة كحد أدنى (الاسم، الرمز، الكلية، التخصص)' : 'Minimum 4 columns required (Name, Code, Faculty, Program)' 
      };
      
      const [name, code, facultyName, programName, creditsStr, desc] = parts;
      
      if (!name || !code) return { 
        valid: false, 
        raw: line, 
        message: isRTL ? 'اسم أو رمز المقرر مفقود' : 'Missing Module Name or Code' 
      };
      
      const facMatch = faculties.find(f => f.name.toLowerCase() === facultyName.toLowerCase());
      if (!facMatch) return { 
        valid: false, 
        raw: line, 
        message: isRTL ? `الكلية "${facultyName}" غير موجودة بالسجل` : `Faculty "${facultyName}" not found in registry` 
      };
      
      const progMatch = facMatch.programs.find(p => p.name.toLowerCase() === programName.toLowerCase());
      if (!progMatch) return { 
        valid: false, 
        raw: line, 
        message: isRTL ? `التخصص "${programName}" غير مدرج بكلية ${facMatch.name}` : `Program "${programName}" not in ${facMatch.name}` 
      };
      
      return {
        valid: true,
        data: { 
          name, 
          code: code.toUpperCase(), 
          faculty: facMatch.name, 
          program: progMatch.name, 
          credits: parseInt(creditsStr) || 3, 
          description: desc || '', 
          year: 1, 
          semester: 1, 
          instructorIds: [], 
          roomIds: [] 
        },
        raw: line
      };
    }).filter(Boolean) as any[];
    setParsedCourses(results);
    setImportStep('preview');
  };

  const confirmImport = () => {
    parsedCourses.filter(p => p.valid).forEach(p => addCourse({ ...p.data, id: crypto.randomUUID() } as Course));
    setIsImportModalOpen(false);
    setImportText('');
    setParsedCourses([]);
    setImportStep('input');
  };

  const downloadCourseTemplate = () => {
    const headers = "Name,Code,Faculty,Program,Credits,Description";
    const example = "Thermodynamics,ENG-102,Engineering,Mechanical Engineering,3,Core physics module\nData Structures,CS-201,Engineering,Computer Science,4,Fundamental algorithmic module";
    const blob = new Blob([`${headers}\n${example}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'course_catalog_template.csv';
    link.click();
  };

  const handleExportCSV = () => {
    const headers = ['Code', 'Name', 'Faculty', 'Program', 'Credits'];
    const rows = filteredCourses.map(c => [`"${c.code}"`, `"${c.name}"`, c.isGeneral ? `"General"` : `"${c.faculty}"`, c.isGeneral ? `"General"` : `"${c.program}"`, c.credits]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Catalog_Audit_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    setIsExportMenuOpen(false);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF('landscape');
    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, 297, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22); doc.text(t('academicCatalog'), 14, 20);
    doc.setFontSize(10); doc.text(`${t('officialAuditLog')} | Generated: ${new Date().toLocaleString()}`, 14, 30);
    autoTable(doc, {
      startY: 50,
      head: [[t('registryCode'), t('modularTitle'), t('placementDomain'), t('creditsUnit'), t('activeCensus')]],
      body: filteredCourses.map(c => [c.code, c.name, c.isGeneral ? t('generalInstitutional') : `${c.faculty} - ${c.program}`, c.credits, courseMetrics[c.id].studentCount]),
      theme: 'grid', headStyles: { fillColor: [30, 64, 175] }
    });
    doc.save(`Catalog_Audit_${new Date().toISOString().split('T')[0]}.pdf`);
    setIsExportMenuOpen(false);
  };

  const availablePrograms = useMemo(() => {
    if (filterFaculty === 'All') {
      const progs = new Set<string>();
      courses.forEach(c => progs.add(c.program));
      return Array.from(progs).sort();
    }
    return faculties.find(f => f.name === filterFaculty)?.programs.map(p => p.name).sort() || [];
  }, [filterFaculty, courses, faculties]);

  const filteredCourses = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return courses.filter(c => {
      const matchesSearch = !term || (c.name && c.name.toLowerCase().includes(term)) || (c.code && c.code.toLowerCase().includes(term));
      const matchesFaculty = filterFaculty === 'All' || c.faculty === filterFaculty || c.isGeneral;
      const matchesProgram = filterProgram === 'All' || c.program === filterProgram || c.isGeneral;
      const matchesYear = filterYear === 'All' || c.year?.toString() === filterYear;
      const matchesSemester = filterSemester === 'All' || c.semester?.toString() === filterSemester;
      return matchesSearch && matchesFaculty && matchesProgram && matchesYear && matchesSemester;
    });
  }, [courses, searchTerm, filterFaculty, filterProgram, filterYear, filterSemester]);

  // Reset pagination to first page when search or any filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterFaculty, filterProgram, filterYear, filterSemester, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / itemsPerPage));

  // Safeguard: auto-correct currentPage if outside valid range
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Paginated window of courses for ultra-smooth UI rendering
  const paginatedCourses = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredCourses.slice(start, start + itemsPerPage);
  }, [filteredCourses, currentPage, itemsPerPage]);

  const startIndex = filteredCourses.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endIndex = Math.min(filteredCourses.length, currentPage * itemsPerPage);

  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  }, [totalPages, currentPage]);

  return (
    <div className={`space-y-6 pb-20 ${isRTL ? 'text-right font-cairo' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Professional Master Header */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div className="flex items-center gap-4">
           <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl shadow-inner">
              <BookOpen size={32} />
           </div>
           <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">{t('academicCatalog')}</h2>
              <p className="text-sm text-gray-500 font-medium italic">{t('academicCatalogSub')}</p>
           </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full xl:w-auto">
          {/* Grouped Administrative Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-gray-50 dark:bg-slate-900/50 p-1.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-inner w-full sm:w-auto gap-1 sm:gap-0">
             <button 
                onClick={() => {
                  setImportStep('input');
                  setIsImportModalOpen(true);
                }}
                className="flex items-center justify-center sm:justify-start gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all group"
             >
                <TableProperties size={16} className="group-hover:rotate-12 transition-transform" /> 
                <span>{t('bulkSync')}</span>
             </button>
             <div className="hidden sm:block w-px h-8 bg-gray-200 dark:bg-slate-700 mx-1"></div>
             <div className="sm:hidden h-px w-full bg-gray-200 dark:bg-slate-700 my-1"></div>
             <div className="relative">
                <button 
                   onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                   className="w-full sm:w-auto flex items-center justify-center sm:justify-start gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-slate-800 transition-all"
                >
                   <Download size={16} /> 
                   <span>{t('registryExport')}</span> 
                   <ChevronDown size={14} className={`transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {isExportMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsExportMenuOpen(false)}></div>
                    <div className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-3 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-20 border border-gray-100 dark:border-slate-700 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-300`}>
                       <div className="px-4 py-3 text-[9px] font-black text-gray-400 uppercase tracking-widest border-b dark:border-slate-700 mb-1">{t('institutionalAuditFormats')}</div>
                       <button onClick={handleExportCSV} className="w-full text-left rtl:text-right px-4 py-3 text-sm flex items-center gap-3 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors group">
                          <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform"><FileText size={18}/></div>
                          <div className="flex flex-col">
                            <span className="font-black text-xs">{t('catalogCsv')}</span>
                            <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('excelCompatible')}</span>
                          </div>
                       </button>
                       <button onClick={handleExportPDF} className="w-full text-left rtl:text-right px-4 py-3 text-sm flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors group">
                          <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-lg group-hover:scale-110 transition-transform"><FileBadge size={18}/></div>
                          <div className="flex flex-col">
                            <span className="font-black text-xs">{t('catalogPdf')}</span>
                            <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('officialAuditLog')}</span>
                          </div>
                       </button>
                    </div>
                  </>
                )}
             </div>
          </div>

          <div className="relative group w-full sm:w-64 transition-all duration-300">
             <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors`} size={18} />
             <input 
                ref={searchInputRef}
                type="text" 
                placeholder={t('searchCatalog')} 
                className={`w-full ${isRTL ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3 rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm`}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
             />
          </div>

          <Button onClick={handleOpenAdd} className="h-12 px-8 rounded-2xl shadow-xl shadow-indigo-500/20 font-black uppercase text-[10px] tracking-widest bg-indigo-600 hover:bg-indigo-700 transition-all active:scale-95 shrink-0 flex items-center justify-center gap-2">
            <Plus size={20} /> <span>{t('defineNewModule')}</span>
          </Button>
        </div>
      </div>

      {/* Filter Matrix Bar */}
      <div className="bg-gray-50 dark:bg-slate-900/50 p-3 rounded-[1.5rem] border border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-3 shadow-inner">
        <div className="relative min-w-[160px] flex-1 sm:flex-none group">
          <Building2 className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors`} size={14} />
          <select 
            className={`w-full ${isRTL ? 'pr-9 pl-8' : 'pl-9 pr-8'} py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/50 dark:text-white appearance-none cursor-pointer text-[10px] font-black uppercase tracking-widest shadow-sm`}
            value={filterFaculty}
            onChange={(e) => { setFilterFaculty(e.target.value); setFilterProgram('All'); }}
          >
            <option value="All">{t('allFaculties')}</option>
            {faculties.map(f => <option key={f.id} value={f.name}>{f.name}</option>)}
          </select>
          <ChevronDown className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none`} size={12} />
        </div>

        <div className="relative min-w-[160px] flex-1 sm:flex-none group">
          <Layers className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors`} size={14} />
          <select 
            className={`w-full ${isRTL ? 'pr-9 pl-8' : 'pl-9 pr-8'} py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/50 dark:text-white appearance-none cursor-pointer text-[10px] font-black uppercase tracking-widest shadow-sm`}
            value={filterProgram}
            onChange={(e) => setFilterProgram(e.target.value)}
          >
            <option value="All">{t('allPrograms')}</option>
            {availablePrograms.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <ChevronDown className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none`} size={12} />
        </div>

        <div className={`flex gap-2 ${isRTL ? 'mr-auto' : 'ml-auto'}`}>
          {['1', '2', '3', '4'].map(year => (
            <button
               key={year}
               onClick={() => setFilterYear(filterYear === year ? 'All' : year)}
               className={`w-10 h-10 rounded-xl text-[10px] font-black transition-all border ${filterYear === year ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400'}`}
            >
               {isRTL ? `س${year}` : `Y${year}`}
            </button>
          ))}
          <div className="w-px h-10 bg-gray-200 dark:border-slate-700 mx-1"></div>
          {['1', '2', '3'].map(sem => (
            <button
               key={sem}
               onClick={() => setFilterSemester(filterSemester === sem ? 'All' : sem)}
               className={`w-10 h-10 rounded-xl text-[10px] font-black transition-all border ${filterSemester === sem ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400'}`}
            >
                {isRTL ? `ف${sem}` : `S${sem}`}
            </button>
          ))}
          
          <div className="w-px h-10 bg-gray-200 dark:border-slate-700 mx-1 hidden sm:block"></div>

          {/* Active Total Badge */}
          <div className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50/80 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded-xl border border-indigo-100 dark:border-indigo-800/60 shadow-sm text-[10px] font-black uppercase tracking-wider">
            <BookOpen size={14} className="shrink-0" />
            <span>{filteredCourses.length} {isSomali ? 'Koorso' : isRTL ? 'مقرر' : 'Courses'}</span>
          </div>
        </div>
      </div>

      {/* Catalog Grid (Fast Paginated Render) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
        {paginatedCourses.map(course => {
          const metrics = courseMetrics[course.id] || { studentCount: 0, classNames: [], instructorNames: [] };
          return (
            <div key={course.id} onClick={() => setViewingCourse(course)} className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border-t-8 border-t-indigo-600 shadow-sm group hover:shadow-2xl transition-all cursor-pointer relative overflow-hidden flex flex-col h-full min-h-[420px]">
                <div className="flex justify-between items-start mb-6">
                    <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-[1.5rem] shadow-inner group-hover:scale-110 transition-transform">
                      <BookOpen size={28} />
                    </div>
                    <div className={`flex flex-col ${isRTL ? 'items-start' : 'items-end'}`}>
                      <span className="text-[11px] font-mono font-black text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-xl border border-indigo-100 dark:border-indigo-800 uppercase tracking-tighter">
                        {course.code}
                      </span>
                      <span className="text-[9px] font-black text-gray-400 mt-1 uppercase tracking-widest">{course.credits} {t('creditsUnit')}</span>
                    </div>
                </div>
                
                <h3 className="text-xl font-black text-gray-900 dark:text-white leading-tight mb-4 group-hover:text-indigo-600 transition-colors">
                  {course.name}
                </h3>
                
                <div className="space-y-4 mb-8 flex-1">
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400"><Building2 size={16}/></div>
                      <div>
                         <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('placementDomain')}</p>
                         <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
                           {course.isGeneral ? (
                             <span className="text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-md">{t('generalInstitutional')}</span>
                           ) : (
                             `${course.faculty} • ${course.program}`
                           )}
                         </p>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400"><User size={16}/></div>
                      <div>
                         <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('assignedStaff')}</p>
                         <p className="text-xs font-bold text-gray-700 dark:text-gray-300">{metrics.instructorNames.length > 0 ? metrics.instructorNames.join(isRTL ? '، ' : ', ') : t('pendingAssignment')}</p>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400"><Layers size={16}/></div>
                      <div>
                         <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('modularLevel')}</p>
                         <p className="text-xs font-bold text-gray-700 dark:text-gray-300">{t('year')} {course.year} • {t('semester')} {course.semester}</p>
                      </div>
                   </div>
                </div>

                <div className="flex justify-between items-center pt-6 border-t border-gray-50 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <Users size={16} className="text-emerald-500" />
                    <span className="text-xs font-black text-emerald-600 uppercase tracking-widest">{metrics.studentCount} {t('activeCensus')}</span>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                    <button onClick={(e) => handleOpenEdit(e, course)} className="p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-xl transition-all" aria-label="Edit course"><Pencil size={18}/></button>
                    <button onClick={(e) => handleDeleteRequest(e, course)} className="p-2.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 rounded-xl transition-all" aria-label="Delete course"><Trash2 size={18}/></button>
                  </div>
                </div>

                <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-5 pointer-events-none group-hover:scale-125 transition-transform`}>
                   <Monitor size={150} />
                </div>
            </div>
          );
        })}
        {filteredCourses.length === 0 && (
           <div className="col-span-full py-32 text-center bg-white dark:bg-slate-800 rounded-[3rem] border border-gray-100 dark:border-slate-700 shadow-sm opacity-50">
              <FilterX size={48} className="mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-bold">{t('noCoursesMatch')}</p>
           </div>
        )}
      </div>

      {/* Modern High-Performance Pagination Bar */}
      {filteredCourses.length > 0 && (
        <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in duration-300">
          {/* Left: Range text & Items Per Page Selector */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-4 text-xs font-semibold text-gray-500 dark:text-gray-400">
            <span>
              {isSomali 
                ? `Muujinaya ${startIndex}–${endIndex} ee ${filteredCourses.length} koorso` 
                : isRTL 
                  ? `عرض ${startIndex}–${endIndex} من أصل ${filteredCourses.length} مقرر`
                  : `Showing ${startIndex}–${endIndex} of ${filteredCourses.length} courses`}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black text-gray-400 tracking-wider">
                {isSomali ? 'Bog kasta:' : isRTL ? 'لكل صفحة:' : 'Per page:'}
              </span>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs font-bold text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer shadow-inner"
              >
                <option value={6}>6</option>
                <option value={9}>9</option>
                <option value={12}>12</option>
                <option value={18}>18</option>
                <option value={24}>24</option>
              </select>
            </div>
          </div>

          {/* Right: Page Navigation Buttons */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-center">
              {/* First Page */}
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                title={isSomali ? 'Bogga Koowaad' : isRTL ? 'الصفحة الأولى' : 'First Page'}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-500 dark:text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all border border-gray-200/60 dark:border-slate-700 shadow-sm"
              >
                {isRTL ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
              </button>

              {/* Prev Page */}
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                title={isSomali ? 'Kii Hore' : isRTL ? 'السابق' : 'Previous'}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-500 dark:text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all border border-gray-200/60 dark:border-slate-700 shadow-sm"
              >
                {isRTL ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              </button>

              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {pageNumbers.map((page, idx) => {
                  if (page === '...') {
                    return (
                      <span key={`dots-${idx}`} className="px-1.5 text-xs font-black text-gray-400">
                        ...
                      </span>
                    );
                  }
                  const pageNum = Number(page);
                  const isActive = pageNum === currentPage;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-9 h-9 rounded-xl text-xs font-black transition-all ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 scale-105'
                          : 'bg-gray-50 dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 border border-gray-200/60 dark:border-slate-700'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              {/* Next Page */}
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                title={isSomali ? 'Kan Xiga' : isRTL ? 'التالي' : 'Next'}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-500 dark:text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all border border-gray-200/60 dark:border-slate-700 shadow-sm"
              >
                {isRTL ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
              </button>

              {/* Last Page */}
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                title={isSomali ? 'Bogga Ugu Dambeeya' : isRTL ? 'الصفحة الأخيرة' : 'Last Page'}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-500 dark:text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all border border-gray-200/60 dark:border-slate-700 shadow-sm"
              >
                {isRTL ? <ChevronsLeft size={15} /> : <ChevronsRight size={15} />}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Define Course Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCourse ? t('modifyCatalogModule') : t('defineNewCourseEntry')} size="lg">
        <form onSubmit={handleSubmit} className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input label={t('registryCode')} required placeholder="e.g. PHY-101" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})} />
            <Input label={t('modularTitle')} required placeholder="e.g. Introduction to Quantum Physics" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>

          <label className="flex items-center space-x-3 rtl:space-x-reverse p-4 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-700/80 transition-colors">
            <input 
               type="checkbox" 
               checked={formData.isGeneral || false} 
               onChange={e => {
                 const checked = e.target.checked;
                 setFormData({...formData, isGeneral: checked, faculty: checked ? 'All' : '', program: checked ? 'All' : ''});
               }} 
               className="w-5 h-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 bg-white dark:bg-slate-900" 
            />
            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">{t('generalCoursePrompt')}</p>
              <p className="text-xs text-gray-500">{t('generalCourseNote')}</p>
            </div>
          </label>

          {!formData.isGeneral && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <Select 
                  label={t('primaryFaculty')} 
                  required={!formData.isGeneral}
                  value={formData.faculty} 
                  onChange={e => setFormData({...formData, faculty: e.target.value, program: ''})} 
                  options={[{ value: '', label: t('selectFacultyPrompt') }, ...faculties.map(f => ({ value: f.name, label: f.name }))]} 
               />
               <Select 
                  label={t('targetProgram')} 
                  required={!formData.isGeneral}
                  disabled={!formData.faculty}
                  value={formData.program} 
                  onChange={e => setFormData({...formData, program: e.target.value})} 
                  options={[{ value: '', label: t('selectProgramPrompt') }, ...(faculties.find(f => f.name === formData.faculty)?.programs.map(p => ({ value: p.name, label: p.name })) || [])]} 
               />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <Input label={t('creditUnitValue')} type="number" required value={formData.credits === undefined ? '' : formData.credits} onChange={e => setFormData({...formData, credits: e.target.value ? parseInt(e.target.value) : 0})} />
             <div className="grid grid-cols-2 gap-3">
                <Select 
                  label={t('year')} 
                  value={formData.year?.toString()} 
                  onChange={e => setFormData({...formData, year: parseInt(e.target.value)})} 
                  options={[
                    { value: '1', label: `${t('year')} 1` },
                    { value: '2', label: `${t('year')} 2` },
                    { value: '3', label: `${t('year')} 3` },
                    { value: '4', label: `${t('year')} 4` }
                  ]} 
                />
                <Select 
                  label={t('semester')} 
                  value={formData.semester?.toString()} 
                  onChange={e => setFormData({...formData, semester: parseInt(e.target.value)})} 
                  options={[
                    { value: '1', label: `${t('semester')} 1` },
                    { value: '2', label: `${t('semester')} 2` },
                    { value: '3', label: `${t('semester')} 3` }
                  ]} 
                />
             </div>
          </div>

          <div className="space-y-1.5 px-1">
             <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('moduleSyllabus')}</label>
             <textarea 
               className="w-full h-32 p-5 text-sm font-medium border-2 border-gray-100 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900 focus:ring-8 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all"
               placeholder={t('moduleSyllabusPlaceholder')}
               value={formData.description}
               onChange={e => setFormData({...formData, description: e.target.value})}
             />
          </div>

          <div className="flex justify-end gap-3 pt-8 border-t dark:border-slate-700">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400">{t('discard')}</Button>
            <Button type="submit" className="h-12 px-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest shadow-2xl shadow-indigo-600/30 transition-all active:scale-95">
               {editingCourse ? t('synchronizeModule') : t('commitToCatalog')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Catalog Bulk Import */}
      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title={t('massCatalogSync')} size="xl">
          <div className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300">
             <div className="flex items-center space-x-6 rtl:space-x-reverse border-b dark:border-slate-700 pb-6">
                <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'input' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black transition-colors ${importStep === 'input' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>1</div>
                    <span className="text-[11px] font-black uppercase tracking-widest">{t('matrixProtocol')}</span>
                </div>
                <div className="h-px w-12 bg-gray-200 dark:border-slate-700"></div>
                <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'preview' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black transition-colors ${importStep === 'preview' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>2</div>
                    <span className="text-[11px] font-black uppercase tracking-widest">{t('catalogAuditVerification')}</span>
                </div>
             </div>

             {importStep === 'input' ? (
                <div className="space-y-8">
                   <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-indigo-50 dark:bg-indigo-900/10 p-8 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-900/30 flex flex-col justify-between relative overflow-hidden shadow-inner">
                         <div className="z-10">
                            <div className="flex items-center gap-3 mb-4">
                               <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm text-indigo-600">
                                  <FileSpreadsheet size={32} />
                               </div>
                               <h4 className="text-[10px] font-black text-indigo-700 dark:text-indigo-400 uppercase tracking-widest">{t('matrixProtocol')}</h4>
                            </div>
                            <p className="text-sm text-indigo-800 dark:text-indigo-200 leading-relaxed font-medium mb-6">
                               {isRTL ? 'قم بلصق بيانات المقررات أو استيراد ملف بصيغة CSV:' : 'Paste catalog data or use a file. Format:'} <br/>
                               <code className="bg-white/50 dark:bg-black/20 px-2 py-0.5 rounded font-mono text-[9px] font-bold" dir="ltr">Name, Code, Faculty, Program, Credits, Description</code>
                            </p>
                         </div>
                         <button 
                            onClick={downloadCourseTemplate} 
                            className="z-10 inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-600/20 transition-all active:scale-95 group"
                         >
                            <FileDown size={20} className="group-hover:translate-y-0.5 transition-transform" /> 
                            <span>{t('downloadTemplate')}</span>
                         </button>
                         <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-5 pointer-events-none transition-transform group-hover:scale-110`}><Database size={200} /></div>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2.5rem] border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center group hover:border-indigo-400 transition-all cursor-pointer relative overflow-hidden">
                         <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl shadow-sm mb-4 group-hover:scale-110 transition-transform">
                            <Upload size={48} className="text-indigo-500" />
                         </div>
                         <p className="text-[11px] text-gray-400 font-black uppercase tracking-widest mb-6">{t('dropRegistryFile')}</p>
                         <label className="cursor-pointer relative z-10">
                            <span className="bg-white dark:bg-slate-800 px-10 py-3.5 rounded-2xl border-2 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest hover:shadow-2xl hover:border-indigo-50 transition-all shadow-sm">{t('selectFile')}</span>
                            <input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} />
                         </label>
                      </div>
                   </div>

                   <div className="space-y-4">
                      <div className="flex items-center justify-between px-2">
                         <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            <LayoutGrid size={14} className="text-indigo-500" /> {t('manualCatalogEntry')}
                         </label>
                         <div className="flex items-center gap-2 text-[9px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-lg border border-indigo-100 dark:border-indigo-800">
                            <Zap size={10} /> {t('autoMapperActive')}
                         </div>
                      </div>
                      <textarea 
                        dir="ltr"
                        className="w-full h-56 p-6 text-xs font-mono border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-white dark:bg-slate-950 shadow-inner focus:ring-8 focus:ring-indigo-500/5 outline-none transition-all custom-scrollbar"
                        placeholder="Thermodynamics, ENG-102, Engineering, Mechanical Engineering, 3, Core module..."
                        value={importText}
                        onChange={e => setImportText(e.target.value)}
                      />
                   </div>

                   <div className="flex justify-between items-center pt-8 border-t dark:border-slate-700">
                      <button onClick={() => setImportText('')} className="text-rose-600 font-black uppercase text-[10px] tracking-widest hover:underline group flex items-center gap-2">
                         <Trash2 size={16} className="group-hover:rotate-12 transition-transform" /> 
                         <span>{t('wipeMatrixBoard')}</span>
                      </button>
                      <Button onClick={parseImportData} disabled={!importText.trim()} className="h-14 px-12 rounded-2xl bg-indigo-600 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-3">
                         <ShieldCheck size={24} /> 
                         <span>{t('verifyRegistryData')}</span>
                      </Button>
                   </div>
                </div>
             ) : (
                <div className="space-y-6">
                   <div className="flex justify-between items-center px-4">
                      <div className="flex items-center gap-3">
                         <ShieldCheck size={28} className="text-indigo-600" /> 
                         <div>
                            <h4 className="font-black text-gray-900 dark:text-white uppercase text-sm tracking-tight">{t('catalogAuditVerification')}</h4>
                            <span className="text-[9px] font-black uppercase text-gray-400 tracking-widest">{t('validatingCurricularUnits')} ({parsedCourses.length})</span>
                         </div>
                      </div>
                      <div className="flex gap-3">
                         <div className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-6 py-2 rounded-2xl border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2 shadow-sm">
                            <CheckCircle2 size={16} />
                            <span className="text-[11px] font-black uppercase tracking-widest">{parsedCourses.filter(p => p.valid).length} {t('verified')}</span>
                         </div>
                         {parsedCourses.filter(p => !p.valid).length > 0 && (
                            <div className="bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 px-6 py-2 rounded-2xl border border-rose-100 dark:border-rose-900/50 flex items-center gap-2 shadow-sm">
                               <AlertCircle size={16} />
                               <span className="text-[11px] font-black uppercase tracking-widest">{parsedCourses.filter(p => !p.valid).length} {t('blocked')}</span>
                            </div>
                         )}
                      </div>
                   </div>

                   <div className="max-h-[400px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-gray-50/50 dark:bg-slate-900/50 shadow-inner">
                      <table className="w-full text-left rtl:text-right">
                         <thead className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 sticky top-0 z-10 shadow-sm">
                            <tr>
                               <th className="px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest w-24">{t('auditStatus')}</th>
                               <th className="px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('moduleDesignation')}</th>
                               <th className="px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest text-right rtl:text-left">{t('verdict')}</th>
                            </tr>
                         </thead>
                         <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                            {parsedCourses.map((item, i) => (
                               <tr key={i} className={item.valid ? 'hover:bg-white dark:hover:bg-slate-800/50 transition-colors' : 'bg-rose-50/50 dark:bg-rose-900/10 animate-pulse'}>
                                  <td className="px-8 py-6">
                                     {item.valid ? <CheckCircle2 size={24} className="text-emerald-500" /> : <AlertCircle size={24} className="text-rose-500" />}
                                  </td>
                                  <td className="px-8 py-6">
                                     <div className="flex flex-col">
                                        <span className={`font-black uppercase text-sm ${item.valid ? 'text-gray-900 dark:text-white' : 'text-rose-600'}`}>{item.data?.name}</span>
                                        <span className="text-[10px] font-mono text-gray-400 font-bold uppercase tracking-tighter">{item.data?.code || 'ID VOID'}</span>
                                     </div>
                                  </td>
                                  <td className="px-8 py-6 text-right rtl:text-left">
                                     {item.valid ? (
                                       <span className="text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-4 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-800 shadow-sm">{t('verifiedPass')}</span>
                                     ) : (
                                       <span className="text-[11px] font-bold text-rose-600 italic leading-tight">{item.message}</span>
                                     )}
                                  </td>
                               </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>

                   <div className="flex justify-between pt-8 border-t dark:border-slate-700">
                      <Button variant="secondary" onClick={() => setImportStep('input')} className="rounded-2xl px-12 h-14 font-black uppercase text-[10px] tracking-widest transition-all shadow-sm">{t('backToMatrix')}</Button>
                      <Button onClick={confirmImport} disabled={parsedCourses.filter(p => p.valid).length === 0} className="h-14 px-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-3">
                         <Zap size={24} /> {t('commitValidModules')} ({parsedCourses.filter(p => p.valid).length})
                      </Button>
                   </div>
                </div>
             )}
          </div>
      </Modal>

      {/* Security Deletion Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title={t('curriculumPurgeTitle')}>
         <form onSubmit={confirmDeleteRequest} className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div className="bg-rose-50 dark:bg-rose-900/20 p-6 rounded-[1.5rem] border border-rose-100 dark:border-rose-900/30 flex items-start gap-5">
               <ShieldAlert className="text-rose-600 shrink-0 mt-0.5" size={28} />
               <div>
                  <h4 className="text-[11px] font-black uppercase tracking-widest text-rose-700 dark:text-rose-400 mb-1">{t('authorizationSequenceRequired')}</h4>
                  <p className="text-xs text-rose-800 dark:text-rose-200 font-medium leading-relaxed">
                    {t('purgeCurriculumWarning')} <span className="font-black text-rose-950 dark:text-rose-100">"{courseToDelete?.code}: {courseToDelete?.name}"</span>.
                  </p>
               </div>
            </div>
            <div className="space-y-1.5 px-1">
               <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('purgeJustification')}</label>
               <textarea required className="w-full h-32 px-5 py-4 border-2 border-gray-100 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900 text-sm focus:ring-8 focus:ring-rose-500/5 outline-none transition-all" placeholder={t('purgeReasonPlaceholder')} value={deleteReason} onChange={e => setDeleteReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-700">
               <Button type="button" variant="ghost" onClick={() => setIsDeleteModalOpen(false)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400">{t('abort')}</Button>
               <Button type="submit" className="h-12 px-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-rose-600/20 transition-all active:scale-95">{t('requestPurgeClearance')}</Button>
            </div>
         </form>
      </Modal>

      {/* Detailed Course Specification Modal */}
      <Modal isOpen={!!viewingCourse} onClose={() => setViewingCourse(null)} title={t('curriculumUnitDossier')} size="3xl">
        {viewingCourse && (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300 p-2">
            <div className="bg-gradient-to-br from-indigo-700 to-blue-800 p-10 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center gap-8">
              <div className="relative z-10 w-32 h-32 rounded-[2rem] border-4 border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-center text-5xl font-black shadow-inner">
                {viewingCourse.name[0]}
              </div>
              <div className={`relative z-10 flex-1 text-center ${isRTL ? 'md:text-right' : 'md:text-left'} space-y-2`}>
                <div className={`flex flex-wrap items-center justify-center ${isRTL ? 'md:justify-start' : 'md:justify-start'} gap-3`}>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] bg-white/20 px-3 py-1 rounded-full border border-white/10 backdrop-blur-sm">{t('certifiedSyllabusUnit')}</span>
                  <span className="text-[10px] font-mono font-bold opacity-60">ID: {viewingCourse.code}</span>
                </div>
                <h3 className="text-4xl font-black tracking-tight leading-none">{viewingCourse.name}</h3>
                <p className="text-lg font-bold text-indigo-100 opacity-90">{viewingCourse.credits} {t('creditUnits')} • {t('year')} {viewingCourse.year} / {t('semester')} {viewingCourse.semester}</p>
              </div>
              <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-10`}>
                <BookOpen size={200} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="space-y-6">
                  <div className="space-y-3">
                     <h4 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-400">
                       <Info size={14} className="text-indigo-500" /> {t('syllabusNarrative')}
                     </h4>
                     <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-medium p-6 bg-gray-50 dark:bg-slate-900/50 rounded-3xl border border-gray-100 dark:border-slate-800 italic">
                        "{viewingCourse.description || t('noSyllabusText')}"
                     </p>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm space-y-6">
                     <div className="flex justify-between items-center">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t('resourceRegistry')}</h4>
                        <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-xl"><Users size={16}/></div>
                     </div>
                     <div className="space-y-4">
                        <div className="flex justify-between items-center py-2 border-b dark:border-slate-700">
                           <span className="text-sm font-medium text-gray-500">{t('academicCensus')}</span>
                           <span className="text-2xl font-black text-emerald-600">{courseMetrics[viewingCourse.id].studentCount} {t('studentsUnit')}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b dark:border-slate-700">
                           <span className="text-sm font-medium text-gray-500">{t('activeProctors')}</span>
                           <span className="text-sm font-black text-gray-700 dark:text-gray-300">{courseMetrics[viewingCourse.id].instructorNames.length || 0} {t('assignedStaffUnit')}</span>
                        </div>
                        <div className="pt-2">
                           <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">{t('enrolledClusters')}</p>
                           <div className="flex flex-wrap gap-2">
                              {courseMetrics[viewingCourse.id].classNames.map(cn => (
                                 <span key={cn} className="px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-[10px] font-black border border-indigo-100/50 rounded-lg">{cn}</span>
                              ))}
                              {courseMetrics[viewingCourse.id].classNames.length === 0 && <span className="text-xs text-gray-400 italic">{t('noClustersAssigned')}</span>}
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </div>

            <div className="pt-8 border-t dark:border-slate-700 flex justify-between items-center">
               <Button variant="secondary" className="rounded-xl px-8 h-12 text-[10px] font-black uppercase tracking-widest transition-all hover:bg-gray-100 border-gray-200" onClick={() => {
                  const c = viewingCourse;
                  const doc = new jsPDF();
                  doc.setFillColor(30, 64, 175);
                  doc.rect(0,0,210,50,'F');
                  doc.setTextColor(255,255,255);
                  doc.setFontSize(22); doc.text(c.name.toUpperCase(), 14, 25);
                  doc.setFontSize(10); doc.text(`UNIT DOSSIER | Code: ${c.code} | Generated: ${new Date().toLocaleDateString()}`, 14, 38);
                  doc.setTextColor(0,0,0);
                  autoTable(doc, {
                     startY: 60,
                     body: [
                        [t('institutionalPlacement'), c.isGeneral ? t('generalInstitutional') : `${c.faculty} - ${c.program}`],
                        [t('modularTitle'), c.name],
                        [t('registryCode'), c.code],
                        [t('creditUnits'), `${c.credits}`],
                        [t('modularLevel'), `${t('year')} ${c.year} / ${t('semester')} ${c.semester}`],
                        [t('academicCensus'), `${courseMetrics[c.id].studentCount} ${t('studentsUnit')}`],
                        [t('status'), t('statusOperational')]
                     ],
                     theme: 'grid',
                     headStyles: { fillColor: [30, 64, 175] }
                  });
                  doc.save(`Course_Dossier_${c.code}.pdf`);
               }}>
                  <Printer size={18} className={isRTL ? 'ml-2' : 'mr-2'} /> <span>{t('printOfficialDossier')}</span>
               </Button>
               <Button variant="ghost" onClick={() => setViewingCourse(null)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 hover:text-gray-900 transition-all">{t('dismissDossier')}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
