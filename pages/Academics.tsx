
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useData } from '../services/dataService';
import { Faculty, Program, Room, Shift, Instructor, SchoolClass, Course } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { 
  Building2, Plus, Pencil, Trash2, Search, Layers, 
  Landmark, ShieldAlert, 
  Briefcase, 
  Timer, Clock, 
  Users, ArrowRight, 
  CheckCircle2, FileText, Download, ChevronDown, FileBadge,
  DollarSign,
  Monitor,
  Activity,
  Zap,
  ArrowUpRight,
  Database,
  FileSpreadsheet,
  AlertCircle,
  TableProperties,
  FilterX,
  FileDown,
  UserCheck,
  Mail,
  Phone,
  Award,
  Scale,
  CalendarDays,
  Target,
  Upload,
  ShieldCheck,
  Presentation,
  BookOpen,
  LayoutGrid,
  ListChecks,
  PieChart,
  CalendarCheck,
  GraduationCap,
  Library,
  CheckSquare,
  Square,
  LayoutDashboard
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

type AcademicTab = 'faculties' | 'classes' | 'facilities' | 'shifts';
type ClassDetailTab = 'overview' | 'curriculum' | 'attendance' | 'roster';
type FacultyDetailTab = 'overview' | 'classes' | 'instructors' | 'students';

export const Academics = () => {
  const { 
    faculties, addFaculty, updateFaculty,
    rooms, addRoom, updateRoom, deleteRoom,
    shifts, addShift, updateShift, deleteShift,
    instructors,
    classes, addClass, updateClass, deleteClass,
    students, requestDeletion, courses, attendance, currentUser,
    theme, t, canAccessTab, canPerformAction
  } = useData();

  const isRTL = theme?.language === 'ar';

  const allAcademicTabs = useMemo(() => [
    { id: 'faculties' as AcademicTab, label: t('facultiesTab'), icon: Landmark, permName: 'Faculties' },
    { id: 'classes' as AcademicTab, label: t('classesTab'), icon: Presentation, permName: 'Classes' },
    { id: 'facilities' as AcademicTab, label: t('facilitiesTab'), icon: Building2, permName: 'Facilities' },
    { id: 'shifts' as AcademicTab, label: t('shiftsTab'), icon: Clock, permName: 'Shifts' }
  ], [t]);

  const accessibleAcademicTabs = useMemo(() => {
    return allAcademicTabs.filter(tab => canAccessTab('academics', tab.permName));
  }, [allAcademicTabs, canAccessTab]);

  const [activeTab, setActiveTab] = useState<AcademicTab>(() => {
    const accessible = allAcademicTabs.filter(tab => canAccessTab('academics', tab.permName));
    return accessible[0]?.id || 'faculties';
  });

  useEffect(() => {
    if (accessibleAcademicTabs.length > 0 && !accessibleAcademicTabs.some(t => t.id === activeTab)) {
      setActiveTab(accessibleAcademicTabs[0].id);
    }
  }, [accessibleAcademicTabs, activeTab]);

  const currentTabPermName = useMemo(() => {
    if (activeTab === 'faculties') return 'Faculties';
    if (activeTab === 'classes') return 'Classes';
    if (activeTab === 'facilities') return 'Facilities';
    return 'Shifts';
  }, [activeTab]);

  const canWriteCurrent = canPerformAction('academics', currentTabPermName, 'write');
  const canUpdateCurrent = canPerformAction('academics', currentTabPermName, 'update');
  const canImportCurrent = canPerformAction('academics', currentTabPermName, 'import');
  const canExportCurrent = canPerformAction('academics', currentTabPermName, 'export');

  const [classDetailTab, setClassDetailTab] = useState<ClassDetailTab>('overview');
  const [facultyDetailTab, setFacultyDetailTab] = useState<FacultyDetailTab>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter States for Classes
  const [filterFaculty, setFilterFaculty] = useState('All');
  const [filterProgram, setFilterProgram] = useState('All');
  const [filterYear, setFilterYear] = useState('All');
  const [filterSemester, setFilterSemester] = useState('All');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Active' | 'Completed' | 'Graduated'>('All');
  
  // Assign Modules State
  const [isAssignModulesOpen, setIsAssignModulesOpen] = useState(false);
  const [tempSelectedModules, setTempSelectedModules] = useState<string[]>([]);

  // Display Preferences
  const [shiftTimeFormat, setShiftTimeFormat] = useState<'12h' | '24h'>('12h');

  // Modals & Editing
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [viewingItem, setViewingItem] = useState<any>(null);
  
  // Export Menus
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  // Bulk Import States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<'input' | 'preview'>('input');
  const [importText, setImportText] = useState('');
  const [parsedItems, setParsedItems] = useState<any[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Deletion States
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{id: string, name: string, type: string} | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Form Data States
  const [facFormData, setFacFormData] = useState<Partial<Faculty>>({ name: '', code: '', dean: '', budget: 0, programs: [] });
  const [newProgram, setNewProgram] = useState<Program>({ name: '', durationYears: 4, semestersPerYear: 2 });
  const [roomFormData, setRoomFormData] = useState<Partial<Room>>({ name: '', capacity: 30, type: 'Classroom', building: '' });
  const [shiftFormData, setShiftFormData] = useState<Partial<Shift>>({ name: '', startTime: '08:00', endTime: '16:00' });
  const [classFormData, setClassFormData] = useState<Partial<SchoolClass>>({ name: '', faculty: '', program: '', year: 1, semester: 1, startDate: new Date().toISOString().split('T')[0], instructorId: '', shiftId: '', roomId: '', status: 'Active', courseIds: [], studentIds: [] });

  // Reset pagination on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, filterFaculty, filterProgram, filterYear, filterSemester, filterStatus]);

  // Overall Academic Institutional Metrics
  const academicMetrics = useMemo(() => {
    const totalPrograms = faculties.reduce((acc, f) => acc + (f.programs?.length || 0), 0);
    const totalEnrolledStudents = classes.reduce((acc, c) => acc + (c.studentIds?.length || 0), 0);
    const totalFacilityCapacity = rooms.reduce((acc, r) => acc + (r.capacity || 0), 0);
    return {
      totalFaculties: faculties.length,
      totalPrograms,
      totalClasses: classes.length,
      totalEnrolledStudents,
      totalFacilities: rooms.length,
      totalFacilityCapacity,
      totalShifts: shifts.length
    };
  }, [faculties, classes, rooms, shifts]);

  const availablePrograms = useMemo(() => {
    if (filterFaculty === 'All') {
      const all = new Set<string>();
      faculties.forEach(f => (f.programs || []).forEach(p => all.add(p.name)));
      return Array.from(all);
    }
    const target = faculties.find(f => f.name === filterFaculty);
    return target ? (target.programs || []).map(p => p.name) : [];
  }, [faculties, filterFaculty]);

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

  // --- Utility Functions ---
  const formatTime = (timeStr: string) => {
    if (!timeStr) return '--:--';
    if (shiftTimeFormat === '24h') return timeStr;
    const [hours, minutes] = timeStr.split(':').map(Number);
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    return `${hour12}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  };

  // --- Handlers ---
  const handleOpenAdd = () => {
    setEditingItem(null);
    if (activeTab === 'faculties') setFacFormData({ name: '', code: '', dean: '', budget: 0, programs: [] });
    if (activeTab === 'facilities') setRoomFormData({ name: '', capacity: 30, type: 'Classroom', building: '' });
    if (activeTab === 'shifts') setShiftFormData({ name: '', startTime: '08:00', endTime: '16:00' });
    if (activeTab === 'classes') setClassFormData({ name: '', faculty: '', program: '', year: 1, semester: 1, startDate: new Date().toISOString().split('T')[0], instructorId: '', shiftId: '', roomId: '', status: 'Active', courseIds: [], studentIds: [] });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, item: any) => {
    e.stopPropagation();
    setEditingItem(item);
    if (activeTab === 'faculties') setFacFormData(item);
    if (activeTab === 'facilities') setRoomFormData(item);
    if (activeTab === 'shifts') setShiftFormData(item);
    if (activeTab === 'classes') setClassFormData(item);
    setIsModalOpen(true);
  };

  const handleDeleteRequest = (e: React.MouseEvent, id: string, name: string, type: string) => {
    e.stopPropagation();
    setDeleteTarget({ id, name, type });
    setDeleteReason('');
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteTarget && deleteReason) {
      requestDeletion({
        entityType: deleteTarget.type as any,
        entityId: deleteTarget.id,
        entityName: deleteTarget.name,
        reason: deleteReason
      });
      setIsDeleteModalOpen(false);
      setDeleteTarget(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'faculties') {
      if (editingItem) updateFaculty({ ...editingItem, ...facFormData } as Faculty);
      else addFaculty({ ...facFormData, id: crypto.randomUUID() } as Faculty);
    } else if (activeTab === 'facilities') {
      if (editingItem) updateRoom({ ...editingItem, ...roomFormData } as Room);
      else addRoom({ ...roomFormData, id: crypto.randomUUID() } as Room);
    } else if (activeTab === 'shifts') {
      if (editingItem) updateShift({ ...editingItem, ...shiftFormData } as Shift);
      else addShift({ ...shiftFormData, id: crypto.randomUUID() } as Shift);
    } else if (activeTab === 'classes') {
      if (editingItem) updateClass({ ...editingItem, ...classFormData } as SchoolClass);
      else addClass({ ...classFormData, id: crypto.randomUUID(), courseIds: [], studentIds: [], examIds: [], status: 'Active' } as SchoolClass);
    }
    setIsModalOpen(false);
  };

  // --- Assign Modules Handlers ---
  const handleOpenAssignModules = () => {
    if (viewingItem) {
       setTempSelectedModules([...(viewingItem.courseIds || [])]);
       setIsAssignModulesOpen(true);
    }
  };

  const toggleModuleSelection = (courseId: string) => {
    setTempSelectedModules(prev => 
      prev.includes(courseId) 
        ? prev.filter(id => id !== courseId) 
        : [...prev, courseId]
    );
  };

  const handleSaveModules = () => {
     if (viewingItem) {
        const updatedClass = { ...viewingItem, courseIds: tempSelectedModules };
        updateClass(updatedClass);
        setViewingItem(updatedClass);
        setIsAssignModulesOpen(false);
     }
  };

  // --- Bulk Import Engine ---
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
      if (!line.trim() || line.toLowerCase().startsWith('name,') || line.toLowerCase().startsWith('label,')) return null;
      const parts = line.split(/[,\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
      
      if (activeTab === 'faculties') {
        if (parts.length < 3) return { valid: false, raw: line, message: 'Minimum 3 columns required' };
        const [name, code, dean, budgetStr, programsStr] = parts;
        let programs: Program[] = [];
        if (programsStr) {
          programs = programsStr.split(';').map(p => {
            const sp = p.split('|').map(s => s.trim());
            return { name: sp[0], durationYears: parseInt(sp[1]) || 4, semestersPerYear: parseInt(sp[2]) || 3 };
          });
        }
        return { valid: true, data: { name, code, dean, budget: parseFloat(budgetStr) || 0, programs }, raw: line };
      }

      if (activeTab === 'classes') {
         if (parts.length < 5) return { valid: false, raw: line, message: 'Identity block missing fields' };
         const [name, facultyName, programName, yearStr, semStr] = parts;
         const facultyMatch = faculties.find(f => f.name.toLowerCase() === facultyName.toLowerCase());
         if (!facultyMatch) return { valid: false, raw: line, message: `Faculty "${facultyName}" not found` };
         return { valid: true, data: { name, faculty: facultyMatch.name, program: programName, year: parseInt(yearStr)||1, semester: parseInt(semStr)||1, startDate: new Date().toISOString().split('T')[0], instructorId: '', roomId: '', shiftId: '', studentIds: [], courseIds: [], status: 'Active' }, raw: line };
      }

      if (activeTab === 'facilities') {
        if (parts.length < 3) return { valid: false, raw: line, message: 'Minimum 3 columns required' };
        const [name, building, capacity, type] = parts;
        return { valid: true, data: { name, building, capacity: parseInt(capacity)||30, type: (type || 'Classroom') as any }, raw: line };
      }

      if (activeTab === 'shifts') {
        if (parts.length < 3) return { valid: false, raw: line, message: 'Minimum 3 columns required' };
        const [name, start, end] = parts;
        return { valid: true, data: { name, startTime: start, endTime: end }, raw: line };
      }

      return null;
    }).filter(Boolean);

    setParsedItems(results);
    setImportStep('preview');
  };

  const confirmImport = async () => {
    setIsImporting(true);
    const validItems = parsedItems.filter(p => p.valid);
    const batchSize = 100;
    
    for (let i = 0; i < validItems.length; i += batchSize) {
      const batch = validItems.slice(i, i + batchSize);
      
      // Simulate yielding to main thread to prevent UI freezing
      await new Promise(resolve => setTimeout(resolve, 50)); 
      
      batch.forEach(p => {
        const id = crypto.randomUUID();
        if (activeTab === 'faculties') addFaculty({ ...p.data, id });
        if (activeTab === 'facilities') addRoom({ ...p.data, id });
        if (activeTab === 'shifts') addShift({ ...p.data, id });
        if (activeTab === 'classes') addClass({ ...p.data, id });
      });
      setImportProgress(Math.round(((i + batch.length) / validItems.length) * 100));
    }

    setIsImporting(false);
    setImportProgress(0);
    setIsImportModalOpen(false);
    setImportText('');
    setParsedItems([]);
    setImportStep('input');
  };

  const downloadRegistryTemplate = () => {
    let headers = "";
    let example = "";
    if (activeTab === 'faculties') {
      headers = "Name,Code,Dean,Budget,Programs(ProgName|Years|Sems;...)";
      example = "Engineering,ENG,Prof. Smith,500000,Computer Science|4|3;Mechanical Eng|4|2";
    } else if (activeTab === 'facilities') {
      headers = "Name,Building,Capacity,Type(Classroom/Lab/Office)";
      example = "Cyber Lab,Innovation Hub,40,Lab";
    } else if (activeTab === 'shifts') {
      headers = "Name,StartTime(HH:MM),EndTime(HH:MM)";
      example = "Morning Session,08:00,14:00";
    } else if (activeTab === 'classes') {
      headers = "ClassName,Faculty,Program,Year,Semester";
      example = "CS-202-A,Engineering,Computer Science,2,3";
    }
    const blob = new Blob([`${headers}\n${example}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTab}_import_template.csv`;
    link.click();
  };

  // --- Export Functions ---
  const exportRegistryCSV = () => {
    let headers: string[] = [];
    let rows: any[][] = [];
    if (activeTab === 'faculties') {
      headers = ['Name', 'Code', 'Dean', 'Budget', 'Programs'];
      rows = filteredData.map((f: any) => [f.name, f.code, f.dean, f.budget, f.programs.map((p: any) => p.name).join(';')]);
    } else if (activeTab === 'facilities') {
      headers = ['Name', 'Building', 'Capacity', 'Type'];
      rows = filteredData.map((r: any) => [r.name, r.building, r.capacity, r.type]);
    } else if (activeTab === 'shifts') {
      headers = ['Name', 'Start', 'End'];
      rows = filteredData.map((s: any) => [s.name, s.startTime, s.endTime]);
    } else if (activeTab === 'classes') {
      headers = ['Name', 'Faculty', 'Program', 'Year', 'Semester', 'Census', 'Status'];
      rows = filteredData.map((c: any) => [c.name, c.faculty, c.program, c.year, c.semester, c.studentIds.length, c.status]);
    }
    const csvContent = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${activeTab}_registry_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    setIsExportMenuOpen(false);
  };

  const exportRegistryPDF = () => {
    const doc = new jsPDF('landscape');
    const primary = (activeTab === 'facilities' ? [16, 185, 129] : activeTab === 'shifts' ? [245, 158, 11] : activeTab === 'classes' ? [147, 51, 234] : [30, 64, 175]) as [number, number, number];
    doc.setFillColor(primary[0], primary[1], primary[2]);
    doc.rect(0, 0, 297, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22); doc.setFont("helvetica", "bold");
    doc.text(`INSTITUTIONAL ${activeTab.toUpperCase()} REGISTRY`, 14, 20);
    doc.setFontSize(10); doc.setFont("helvetica", "normal");
    doc.text(`Official Audit Log | Generated: ${new Date().toLocaleString()}`, 14, 30);
    doc.setTextColor(0, 0, 0);

    let body: any[] = [];
    let head: string[][] = [];
    if (activeTab === 'faculties') {
      head = [['Name', 'Code', 'Dean', 'Budget', 'Programs']];
      body = filteredData.map((f: any) => [f.name, f.code, f.dean, `$${(f.budget||0).toLocaleString()}`, f.programs.map((p: any) => p.name).join('\n')]);
    } else if (activeTab === 'facilities') {
      head = [['Name', 'Building', 'Capacity', 'Type']];
      body = filteredData.map((r: any) => [r.name, r.building, r.capacity, r.type]);
    } else if (activeTab === 'shifts') {
      head = [['Name', 'Timeline']];
      body = filteredData.map((s: any) => [s.name, `${s.startTime} - ${s.endTime}`]);
    } else if (activeTab === 'classes') {
      head = [['Class Label', 'Faculty', 'Program', 'Level', 'Students', 'Status']];
      body = filteredData.map((c: any) => [c.name, c.faculty, c.program, `Y${c.year}S${c.semester}`, c.studentIds.length, c.status || 'Active']);
    }
    autoTable(doc, {
      startY: 45,
      head,
      body,
      theme: 'grid',
      headStyles: { fillColor: primary }
    });
    doc.save(`${activeTab}_Audit_${new Date().toISOString().split('T')[0]}.pdf`);
    setIsExportMenuOpen(false);
  };

  // --- Filtered Data ---
  const filteredData = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (activeTab === 'faculties') {
        let base = faculties.filter(f => f.name.toLowerCase().includes(term) || f.code.toLowerCase().includes(term) || (f.dean && f.dean.toLowerCase().includes(term)));
        // RBAC: If Faculty Head has an assigned faculty, force filter
        if (currentUser?.role === 'Faculty Head' && currentUser.assignedFacultyId) {
            base = base.filter(f => f.id === currentUser.assignedFacultyId);
        }
        return base;
    }
    if (activeTab === 'facilities') {
      return rooms.filter(r => r.name.toLowerCase().includes(term) || r.building.toLowerCase().includes(term) || r.type.toLowerCase().includes(term));
    }
    if (activeTab === 'shifts') {
      return shifts.filter(s => s.name.toLowerCase().includes(term));
    }
    if (activeTab === 'classes') {
      return classes.filter(c => {
         const matchesSearch = c.name.toLowerCase().includes(term) || c.faculty.toLowerCase().includes(term) || c.program.toLowerCase().includes(term);
         const matchesFaculty = filterFaculty === 'All' || c.faculty === filterFaculty;
         const matchesProgram = filterProgram === 'All' || c.program === filterProgram;
         const matchesYear = filterYear === 'All' || c.year.toString() === filterYear;
         const matchesSemester = filterSemester === 'All' || c.semester.toString() === filterSemester;
         const matchesStatus = filterStatus === 'All' || (c.status || 'Active') === filterStatus;
         return matchesSearch && matchesFaculty && matchesProgram && matchesYear && matchesSemester && matchesStatus;
      });
    }
    return [];
  }, [activeTab, searchTerm, faculties, rooms, shifts, classes, currentUser, filterFaculty, filterProgram, filterYear, filterSemester, filterStatus]);

  const availableProgramsForForm = useMemo(() => {
    const activeFac = activeTab === 'classes' ? classFormData.faculty : '';
    if (!activeFac) return [];
    return faculties.find(f => f.name === activeFac)?.programs || [];
  }, [classFormData.faculty, faculties, activeTab]);

  const paginatedData = useMemo(() => {
     const startIndex = (currentPage - 1) * itemsPerPage;
     return filteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredData, currentPage]);
  
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const getAddLabel = () => {
    if (activeTab === 'faculties') return t('addFaculty');
    if (activeTab === 'classes') return t('addClass');
    if (activeTab === 'facilities') return t('addFacility');
    return t('addShift');
  };

  const getSearchPlaceholder = () => {
    if (activeTab === 'faculties') return t('searchFaculties');
    if (activeTab === 'classes') return t('searchClasses');
    if (activeTab === 'facilities') return t('searchFacilities');
    return t('searchShifts');
  };

  return (
    <div className={`space-y-6 pb-20 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
       {/* Master Header */}
       <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
          <div className="flex items-center gap-4">
             <div className={`p-3 rounded-2xl transition-colors duration-500 shrink-0 ${
                activeTab === 'facilities' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600' : 
                activeTab === 'shifts' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600' :
                activeTab === 'classes' ? 'bg-purple-50 dark:bg-purple-900/30 text-purple-600' :
                'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600'
             }`}>
                {activeTab === 'facilities' ? <Building2 size={32} /> : 
                 activeTab === 'shifts' ? <Clock size={32} /> :
                 activeTab === 'classes' ? <Presentation size={32} /> :
                 <Landmark size={32} />}
             </div>
             <div>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">{t('academicResourcesTitle')}</h2>
                <p className="text-sm text-gray-500 font-medium italic">{t('academicResourcesSubtitle')}</p>
             </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full xl:w-auto">
             {(canImportCurrent || canExportCurrent) && (
                <div className="flex bg-gray-50 dark:bg-slate-900/50 p-1.5 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-inner">
                   {canImportCurrent && (
                      <button onClick={() => setIsImportModalOpen(true)} className="flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all group">
                         <TableProperties size={16} className="group-hover:rotate-12 transition-transform" /> {t('bulkSync')}
                      </button>
                   )}
                   {canImportCurrent && canExportCurrent && (
                      <>
                         <div className="hidden sm:block w-px h-8 bg-gray-200 dark:bg-slate-700 mx-1"></div>
                         <div className="sm:hidden h-px w-full bg-gray-200 dark:bg-slate-700 my-1"></div>
                      </>
                   )}
                   {canExportCurrent && (
                      <div className="relative">
                         <button onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} className="flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700 transition-all">
                            <Download size={16} /> {t('registryExport')} <ChevronDown size={14} className={isExportMenuOpen ? 'rotate-180' : ''} />
                         </button>
                         {isExportMenuOpen && (
                            <>
                               <div className="fixed inset-0 z-10" onClick={() => setIsExportMenuOpen(false)}></div>
                               <div className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-3 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-20 border border-gray-100 dark:border-slate-700 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-300`}>
                                  <div className="px-4 py-3 text-[9px] font-black text-gray-400 uppercase tracking-widest border-b dark:border-slate-700 mb-1">{t('auditFormats')}</div>
                                  <button onClick={exportRegistryCSV} className="w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors group">
                                     <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform"><FileText size={18}/></div>
                                     <div className="flex flex-col"><span className="font-black text-xs">{t('registryCsv')}</span><span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('excelSpreadsheet')}</span></div>
                                  </button>
                                  <button onClick={exportRegistryPDF} className="w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors group">
                                     <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-lg group-hover:scale-110 transition-transform"><FileBadge size={18}/></div>
                                     <div className="flex flex-col"><span className="font-black text-xs">{t('registryPdf')}</span><span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('officialAuditLog')}</span></div>
                                  </button>
                               </div>
                            </>
                         )}
                      </div>
                   )}
                </div>
             )}

             <div className="relative group w-full sm:w-64 transition-all duration-300">
                <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors`} size={18} />
                <input 
                  ref={searchInputRef} 
                  type="text" 
                  placeholder={getSearchPlaceholder()} 
                  className={`w-full ${isRTL ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3 rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm`} 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)} 
                />
             </div>

             {canWriteCurrent && (
                <Button onClick={handleOpenAdd} className={`h-12 px-7 rounded-2xl shadow-xl font-black uppercase text-[10px] tracking-widest transition-all active:scale-95 shrink-0 ${
                   activeTab === 'facilities' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20 text-white' : 
                   activeTab === 'shifts' ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20 text-white' :
                   activeTab === 'classes' ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-500/20 text-white' :
                   'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20 text-white'
                }`}>
                   <Plus size={18} className={isRTL ? "ml-2" : "mr-2"} /> {getAddLabel()}
                </Button>
             )}
          </div>
       </div>

       {/* Executive KPI Metric Row - Only displays metrics for permitted tabs */}
       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {canAccessTab('academics', 'Faculties') && (
             <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">{t('facultiesTab')}</p>
                   <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{academicMetrics.totalFaculties}</h3>
                   <span className="text-[11px] font-semibold text-indigo-600">{academicMetrics.totalPrograms} {t('programs')}</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center shrink-0">
                   <Landmark size={24} />
                </div>
             </div>
          )}

          {canAccessTab('academics', 'Classes') && (
             <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">{t('classesTab')}</p>
                   <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{academicMetrics.totalClasses}</h3>
                   <span className="text-[11px] font-semibold text-purple-600">{academicMetrics.totalEnrolledStudents} {t('enrolledStudents')}</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 flex items-center justify-center shrink-0">
                   <Presentation size={24} />
                </div>
             </div>
          )}

          {canAccessTab('academics', 'Facilities') && (
             <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">{t('facilitiesTab')}</p>
                   <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{academicMetrics.totalFacilities}</h3>
                   <span className="text-[11px] font-semibold text-emerald-600">{academicMetrics.totalFacilityCapacity} {t('paxUnit')}</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 flex items-center justify-center shrink-0">
                   <Building2 size={24} />
                </div>
             </div>
          )}

          {canAccessTab('academics', 'Shifts') && (
             <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">{t('shiftsTab')}</p>
                   <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{academicMetrics.totalShifts}</h3>
                   <span className="text-[11px] font-semibold text-amber-600">{t('shiftCycle')}</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center shrink-0">
                   <Clock size={24} />
                </div>
             </div>
          )}
       </div>

       {accessibleAcademicTabs.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm animate-in fade-in duration-300">
             <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
             <h3 className="text-base font-black text-gray-900 dark:text-white uppercase tracking-tight">{t('accessDenied')}</h3>
             <p className="text-xs text-gray-500 font-medium mt-1">{t('noPermissionMessage') || 'You do not have permission to view academic tabs. Please contact your system administrator.'}</p>
          </div>
       ) : (
          /* Tab Switcher */
          <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-900/50 rounded-[1.5rem] w-fit border border-slate-200 dark:border-slate-800">
             {accessibleAcademicTabs.map(tab => (
               <button 
                 key={tab.id}
                 onClick={() => { setActiveTab(tab.id as AcademicTab); setSearchTerm(''); }}
                 className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-md border border-slate-100 dark:border-slate-700' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
               >
                 <tab.icon size={16} />
                 {tab.label}
               </button>
             ))}
          </div>
       )}

       {/* Secondary Filter Bar for Classes */}
       {activeTab === 'classes' && (
          <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex flex-wrap items-center gap-3">
             <div className="flex-1 min-w-[160px]">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t('faculty')}</label>
                <select 
                   value={filterFaculty} 
                   onChange={(e) => { setFilterFaculty(e.target.value); setFilterProgram('All'); }} 
                   className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                   <option value="All">{t('allFaculties') || 'All Faculties'}</option>
                   {faculties.map(f => (
                      <option key={f.id} value={f.name}>{f.name}</option>
                   ))}
                </select>
             </div>

             <div className="flex-1 min-w-[160px]">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t('programs')}</label>
                <select 
                   value={filterProgram} 
                   onChange={(e) => setFilterProgram(e.target.value)} 
                   className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                   <option value="All">{t('allPrograms') || 'All Programs'}</option>
                   {availablePrograms.map(p => (
                      <option key={p} value={p}>{p}</option>
                   ))}
                </select>
             </div>

             <div className="w-24">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t('allYears') || 'Year'}</label>
                <select 
                   value={filterYear} 
                   onChange={(e) => setFilterYear(e.target.value)} 
                   className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                   <option value="All">All Y</option>
                   <option value="1">Year 1</option>
                   <option value="2">Year 2</option>
                   <option value="3">Year 3</option>
                   <option value="4">Year 4</option>
                   <option value="5">Year 5</option>
                </select>
             </div>

             <div className="w-24">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t('allSemesters') || 'Sem'}</label>
                <select 
                   value={filterSemester} 
                   onChange={(e) => setFilterSemester(e.target.value)} 
                   className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                   <option value="All">All S</option>
                   <option value="1">Sem 1</option>
                   <option value="2">Sem 2</option>
                   <option value="3">Sem 3</option>
                </select>
             </div>

             <div className="w-32">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">{t('statusHeader') || 'Status'}</label>
                <select 
                   value={filterStatus} 
                   onChange={(e) => setFilterStatus(e.target.value as any)} 
                   className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                   <option value="All">All Status</option>
                   <option value="Active">{t('active') || 'Active'}</option>
                   <option value="Completed">Completed</option>
                   <option value="Graduated">Graduated</option>
                </select>
             </div>

             {(filterFaculty !== 'All' || filterProgram !== 'All' || filterYear !== 'All' || filterSemester !== 'All' || filterStatus !== 'All') && (
                <div className="self-end pb-0.5">
                   <button 
                      onClick={() => { setFilterFaculty('All'); setFilterProgram('All'); setFilterYear('All'); setFilterSemester('All'); setFilterStatus('All'); }}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors flex items-center gap-1.5"
                   >
                      <FilterX size={14} /> Clear
                   </button>
                </div>
             )}
          </div>
       )}

       {/* Enhanced Content Sections */}
       <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          {paginatedData.length === 0 ? (
             <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-12 border border-gray-100 dark:border-slate-700 shadow-sm text-center max-w-xl mx-auto my-8">
                <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center">
                   <Landmark size={36} />
                </div>
                <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2">{t('noRecordsFound') || 'No records found'}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-6">
                   {searchTerm || filterFaculty !== 'All' || filterProgram !== 'All' 
                     ? (t('tryAdjustingFilters') || 'Try adjusting your search criteria or filters to locate desired academic records.') 
                     : (t('startByAddingRecord') || 'No academic resources recorded yet. Get started by registering a new entry.')}
                </p>
                <div className="flex justify-center gap-3">
                   {(searchTerm || filterFaculty !== 'All' || filterProgram !== 'All' || filterYear !== 'All' || filterSemester !== 'All' || filterStatus !== 'All') && (
                      <Button variant="secondary" onClick={() => { setSearchTerm(''); setFilterFaculty('All'); setFilterProgram('All'); setFilterYear('All'); setFilterSemester('All'); setFilterStatus('All'); }} className="rounded-xl px-6 h-11 text-xs font-bold">
                         <FilterX size={14} className={isRTL ? "ml-1.5" : "mr-1.5"} /> {t('clearFilters') || 'Clear Filters'}
                      </Button>
                   )}
                   <Button onClick={handleOpenAdd} className="rounded-xl px-6 h-11 text-xs font-bold bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
                      <Plus size={16} className={isRTL ? "ml-1.5" : "mr-1.5"} /> {t('registerNew') || 'Register New'}
                   </Button>
                </div>
             </div>
          ) : activeTab === 'faculties' ? (
             <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {paginatedData.map((faculty: Faculty) => (
                  <div key={faculty.id} onClick={() => { setViewingItem(faculty); setFacultyDetailTab('overview'); }} className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-xl transition-all border-t-8 border-t-indigo-600 group cursor-pointer relative overflow-hidden">
                     <div className="flex justify-between items-start mb-6">
                        <div>
                           <h3 className="text-xl font-black text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors">{faculty.name}</h3>
                           <span className="inline-block mt-1 text-[10px] font-mono font-black bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 px-3 py-0.5 rounded-lg border border-indigo-100">{faculty.code}</span>
                        </div>
                        <div className="p-3 bg-gray-50 dark:bg-slate-900 rounded-2xl text-indigo-600 group-hover:scale-110 transition-transform"><Landmark size={24} /></div>
                     </div>
                     <div className="space-y-4 mb-8">
                        <div className="flex items-center gap-4">
                           <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-xl"><Briefcase size={18} /></div>
                           <div><p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('dean') || 'Dean'}</p><p className="text-sm font-bold text-gray-800 dark:text-gray-200">{faculty.dean || (t('unassigned') || 'TBD')}</p></div>
                        </div>
                        <div className="flex items-center gap-4">
                           <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-xl"><Layers size={18} /></div>
                           <div><p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('programs') || 'Programs'}</p><p className="text-sm font-bold text-gray-800 dark:text-gray-200">{faculty.programs.length} {t('activeUnits') || 'Active Units'}</p></div>
                        </div>
                     </div>
                     <div className="flex justify-between items-center pt-4 border-t dark:border-slate-700">
                        <span className="text-[10px] font-black uppercase text-indigo-600 group-hover:translate-x-1 transition-transform flex items-center gap-2">
                           {t('viewFacultyProfile') || 'View Faculty Profile'} <ArrowRight size={14} className={isRTL ? "rotate-180" : ""}/>
                        </span>
                        {canUpdateCurrent && (
                           <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                              <button onClick={(e) => handleOpenEdit(e, faculty)} className="p-2 text-gray-400 hover:text-indigo-600 rounded-xl transition-all"><Pencil size={18}/></button>
                              <button onClick={(e) => handleDeleteRequest(e, faculty.id, faculty.name, 'Faculty')} className="p-2 text-gray-400 hover:text-rose-600 rounded-xl transition-all"><Trash2 size={18}/></button>
                           </div>
                        )}
                     </div>
                  </div>
                ))}
             </div>
          ) : activeTab === 'classes' ? (
             <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {paginatedData.map(cls => {
                   const instructor = instructors.find(i => i.id === cls.instructorId);
                   const room = rooms.find(r => r.id === cls.roomId);
                   const shift = shifts.find(s => s.id === cls.shiftId);
                   const isGraduated = ['Graduated', 'Completed'].includes(cls.status || 'Active');
                   return (
                    <div key={cls.id} onClick={() => { setViewingItem(cls); setClassDetailTab('overview'); }} className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border border-gray-100 dark:border-slate-700 shadow-sm group hover:shadow-2xl transition-all border-t-8 border-t-purple-600 cursor-pointer relative overflow-hidden flex flex-col h-full">
                       <div className="flex justify-between items-start mb-6">
                          <div>
                             <h3 className="text-xl font-black text-gray-900 dark:text-white leading-tight group-hover:text-purple-600 transition-colors">{cls.name}</h3>
                             <div className="flex gap-2 mt-1">
                                <p className="text-[10px] font-mono font-black text-purple-500 bg-purple-50 dark:bg-purple-900/30 px-2 py-0.5 rounded-lg border border-purple-100 uppercase w-fit">Y{cls.year} • S{cls.semester}</p>
                                {isGraduated && <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100 uppercase">{t('graduatedStatus') || 'Graduated'}</span>}
                             </div>
                          </div>
                          <div className="p-3 bg-purple-50 dark:bg-purple-900/30 text-purple-600 rounded-2xl group-hover:scale-110 transition-transform"><Presentation size={24} /></div>
                       </div>
                       
                       <div className="space-y-4 mb-8 flex-1">
                          <div className="flex items-center gap-4">
                             <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400 group-hover:text-purple-500 transition-colors"><Building2 size={18}/></div>
                             <div>
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{t('academicUnit') || 'Academic Unit'}</p>
                                <p className="text-xs font-bold text-gray-700 dark:text-gray-300">{cls.faculty} • {cls.program}</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-4">
                             <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400 group-hover:text-amber-500 transition-colors"><UserCheck size={18}/></div>
                             <div>
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{t('leadInstructor') || 'Lead Instructor'}</p>
                                <p className="text-xs font-bold text-gray-700 dark:text-gray-300">{instructor ? `Prof. ${instructor.lastName}` : (t('unassigned') || 'Unassigned')}</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-4">
                             <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-xl"><LayoutGrid size={18}/></div>
                             <div>
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{t('locationAndTime') || 'Location & Time'}</p>
                                <p className="text-xs font-bold text-gray-700 dark:text-gray-300">{room?.name || (t('tbd') || 'TBD')} • {shift?.name || (t('flexible') || 'Flexible')}</p>
                             </div>
                          </div>
                       </div>

                       <div className="flex justify-between items-center pt-6 border-t border-gray-50 dark:border-slate-700">
                          <div className="flex items-center gap-2">
                             <Users size={16} className="text-purple-500" />
                             <span className="text-[10px] font-black uppercase text-gray-500">{cls.studentIds.length} {t('studentsUnit') || 'Students'}</span>
                          </div>
                          {canUpdateCurrent && (
                             <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                <button onClick={(e) => handleOpenEdit(e, cls)} className="p-2.5 text-gray-400 hover:text-purple-600 rounded-xl transition-all"><Pencil size={18}/></button>
                                <button onClick={(e) => handleDeleteRequest(e, cls.id, cls.name, 'Class')} className="p-2.5 text-gray-400 hover:text-rose-600 rounded-xl transition-all"><Trash2 size={18}/></button>
                             </div>
                          )}
                       </div>
                    </div>
                   );
                })}
             </div>
          ) : activeTab === 'facilities' ? (
             <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                {paginatedData.map((room: Room) => {
                  return (
                    <div key={room.id} onClick={() => setViewingItem(room)} className="bg-white dark:bg-slate-800 rounded-[2rem] p-6 border border-gray-100 dark:border-slate-700 shadow-sm group hover:shadow-xl transition-all cursor-pointer relative overflow-hidden flex flex-col border-t-8 border-t-emerald-500">
                       <div className="flex justify-between items-start mb-4">
                          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform"><Building2 size={24} /></div>
                          <span className="text-[10px] font-black uppercase text-gray-400 bg-gray-50 dark:bg-slate-900 px-2 py-0.5 rounded-lg border">{room.type}</span>
                       </div>
                       <h3 className="text-lg font-black text-gray-900 dark:text-white mb-1 group-hover:text-emerald-600 transition-colors">{room.name}</h3>
                       <p className="text-xs text-gray-500 font-bold uppercase tracking-tighter mb-4 flex-1">{room.building}</p>
                       <div className="space-y-3 mb-6">
                          <div className="flex items-center justify-between text-[10px] font-black uppercase text-gray-400">
                             <span>{t('capacityLoad') || 'Capacity Load'}</span>
                             <span className="text-emerald-600 font-bold">{room.capacity} {t('paxUnit') || 'Pax'}</span>
                          </div>
                       </div>
                       <div className="flex justify-between items-center pt-4 border-t dark:border-slate-700">
                          <span className="text-[10px] font-black uppercase text-emerald-600 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                             {t('facilityHub') || 'Facility Hub'} <ArrowRight size={12} className={isRTL ? "rotate-180" : ""}/>
                          </span>
                          {canUpdateCurrent && (
                             <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                <button onClick={(e) => handleOpenEdit(e, room)} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-gray-50 rounded-xl transition-all"><Pencil size={16}/></button>
                                <button onClick={(e) => { e.stopPropagation(); deleteRoom(room.id); }} className="p-2 text-gray-400 hover:text-rose-50 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={16}/></button>
                             </div>
                          )}
                       </div>
                    </div>
                  );
                })}
             </div>
          ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
               {paginatedData.map((shift: Shift) => (
                 <div key={shift.id} onClick={() => setViewingItem(shift)} className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-6 border border-gray-100 dark:border-slate-700 shadow-sm group hover:shadow-xl flex flex-col justify-between cursor-pointer border-t-8 border-t-amber-500 relative overflow-hidden">
                    <div className="flex justify-between items-start mb-6">
                       <div className="p-3 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-2xl group-hover:scale-110 transition-transform"><Clock size={24} /></div>
                       <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100">{t('shiftCycle') || 'Cycle'}</span>
                    </div>
                    <div>
                       <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2 group-hover:text-amber-600 transition-colors">{shift.name}</h3>
                       <div className="flex items-center gap-2 text-xs font-mono font-bold text-gray-500 dark:text-gray-400">
                          <Timer size={14} /> {formatTime(shift.startTime)} — {formatTime(shift.endTime)}
                       </div>
                    </div>
                    <div className="flex justify-between items-center pt-6 mt-6 border-t dark:border-slate-700">
                       <span className="text-[10px] font-black uppercase text-amber-600 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                          {t('shiftTimeline') || 'Timeline'} <ArrowRight size={12} className={isRTL ? "rotate-180" : ""}/>
                       </span>
                       {canUpdateCurrent && (
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                             <button onClick={(e) => handleOpenEdit(e, shift)} className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"><Pencil size={18}/></button>
                             <button onClick={(e) => { e.stopPropagation(); deleteShift(shift.id); }} className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={18}/></button>
                          </div>
                       )}
                    </div>
                 </div>
               ))}
             </div>
          )}
       </div>

       {totalPages > 1 && (
         <div className="flex justify-center items-center gap-2 mt-8">
           <Button variant="secondary" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="h-10 px-4 rounded-xl text-xs font-bold shadow-sm">
             {t('previous') || 'Previous'}
           </Button>
           <span className="text-xs font-bold text-gray-500">
             {t('page') || 'Page'} {currentPage} {t('of') || 'of'} {totalPages}
           </span>
           <Button variant="secondary" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="h-10 px-4 rounded-xl text-xs font-bold shadow-sm">
             {t('next') || 'Next'}
           </Button>
         </div>
       )}

       {/* Viewing Detail Modals */}
       <Modal isOpen={!!viewingItem} onClose={() => setViewingItem(null)} title={t('institutionalAuditRegistry') || 'Institutional Audit Registry'} size="3xl">
          {viewingItem && (() => {
             if (activeTab === 'faculties') {
                const facClasses = classes.filter(c => c.faculty === viewingItem.name);
                const facInstructors = instructors.filter(i => i.faculty === viewingItem.name);
                const facStudents = students.filter(s => s.faculty === viewingItem.name);

                return (
                   <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300 p-2">
                      <div className="bg-gradient-to-br from-indigo-700 to-indigo-900 p-10 rounded-[3rem] text-white relative overflow-hidden shadow-xl">
                         <div className="relative z-10">
                            <span className="px-4 py-1.5 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-white/10 backdrop-blur-sm shadow-sm mb-4 inline-block">
                               {t('institutionalFacultyDomain') || 'Institutional Faculty Domain'}
                            </span>
                            <h3 className="text-5xl font-black tracking-tighter leading-none mb-2">{viewingItem.name}</h3>
                            <p className="text-xl font-bold text-indigo-100 opacity-90">
                               {t('leadAdmin') || 'Lead Admin'}: {viewingItem.dean || (t('searchPending') || 'Search Pending')}
                            </p>
                         </div>
                         <div className={`absolute top-0 ${isRTL ? 'left-0 -rotate-12' : 'right-0 rotate-12'} p-8 opacity-10 pointer-events-none transition-transform`}><Landmark size={300} /></div>
                      </div>

                      <div className="flex p-1.5 bg-gray-100 dark:bg-slate-800 rounded-2xl w-fit border border-gray-200 dark:border-slate-700 overflow-x-auto">
                        {[
                           { id: 'overview', label: t('overview') || 'Overview', icon: LayoutDashboard },
                           { id: 'classes', label: t('classesTab') || 'Classes', icon: Presentation },
                           { id: 'instructors', label: t('instructors') || 'Instructors', icon: GraduationCap },
                           { id: 'students', label: t('students') || 'Students', icon: Users }
                        ].map(tab => (
                           <button
                              key={tab.id}
                              onClick={() => setFacultyDetailTab(tab.id as FacultyDetailTab)}
                              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${facultyDetailTab === tab.id ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                           >
                              <tab.icon size={14} /> {tab.label}
                           </button>
                        ))}
                     </div>

                     {facultyDetailTab === 'overview' && (
                        <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
                           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('totalBudget') || 'Total Budget'}</p>
                                 <p className="text-2xl font-black text-emerald-600">${(viewingItem.budget || 0).toLocaleString()}</p>
                              </div>
                              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('programs') || 'Programs'}</p>
                                 <p className="text-2xl font-black text-indigo-600">{viewingItem.programs.length}</p>
                              </div>
                              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('totalStudents') || 'Total Students'}</p>
                                 <p className="text-2xl font-black text-blue-600">{facStudents.length}</p>
                              </div>
                              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('staffCount') || 'Staff Count'}</p>
                                 <p className="text-2xl font-black text-amber-600">{facInstructors.length}</p>
                              </div>
                              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('activeClasses') || 'Active Classes'}</p>
                                 <p className="text-2xl font-black text-purple-600">{facClasses.length}</p>
                              </div>
                           </div>
                           
                           <div className="bg-gray-50 dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 shadow-inner">
                              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b dark:border-slate-700 pb-3 flex items-center gap-2 mb-4">
                                 <Layers size={14} className="text-indigo-500" /> {t('academicPrograms') || 'Academic Programs'}
                              </h4>
                              <div className="flex flex-wrap gap-3">
                                 {viewingItem.programs.map((p: Program, idx: number) => (
                                    <span key={idx} className="px-4 py-2 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-gray-300 shadow-sm">
                                       {p.name} <span className="text-gray-400 text-[9px] uppercase ml-1">({p.durationYears} {t('yearsLabel') || 'Y'})</span>
                                    </span>
                                 ))}
                                 {viewingItem.programs.length === 0 && <span className="text-xs text-gray-400 italic">{t('noProgramsDefined') || 'No programs defined.'}</span>}
                              </div>
                           </div>
                        </div>
                     )}

                     {facultyDetailTab === 'classes' && (
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                           <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                              <div className="max-h-[400px] overflow-y-auto">
                                 <table className="w-full text-left" dir={isRTL ? "rtl" : "ltr"}>
                                    <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0">
                                       <tr>
                                          <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('classNameHeader') || 'Class Name'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('programHeader') || 'Program'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('levelHeader') || 'Level'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">{t('studentsHeader') || 'Students'}</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-slate-700">
                                       {facClasses.map(c => (
                                          <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                                             <td className="px-8 py-3"><span className="text-xs font-bold text-gray-900 dark:text-white">{c.name}</span></td>
                                             <td className="px-6 py-3"><span className="text-xs text-gray-500">{c.program}</span></td>
                                             <td className="px-6 py-3"><span className="text-[10px] font-mono font-bold bg-gray-100 dark:bg-slate-700 px-2 py-1 rounded text-gray-600 dark:text-gray-300">Y{c.year} S{c.semester}</span></td>
                                             <td className="px-6 py-3 text-right"><span className="text-xs font-black text-purple-600">{c.studentIds.length}</span></td>
                                          </tr>
                                       ))}
                                       {facClasses.length === 0 && <tr><td colSpan={4} className="py-12 text-center text-xs text-gray-400 italic">{t('noClassesFoundFaculty') || 'No classes found for this faculty.'}</td></tr>}
                                    </tbody>
                                 </table>
                              </div>
                           </div>
                        </div>
                     )}

                     {facultyDetailTab === 'instructors' && (
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                           <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                              <div className="max-h-[400px] overflow-y-auto">
                                 <table className="w-full text-left" dir={isRTL ? "rtl" : "ltr"}>
                                    <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0">
                                       <tr>
                                          <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('nameHeader') || 'Name'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('emailHeader') || 'Email'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('subjectHeader') || 'Subject'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">{t('statusHeader') || 'Status'}</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-slate-700">
                                       {facInstructors.map(i => (
                                          <tr key={i.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                                             <td className="px-8 py-3"><span className="text-xs font-bold text-gray-900 dark:text-white">{i.firstName} {i.lastName}</span></td>
                                             <td className="px-6 py-3"><span className="text-xs text-gray-500">{i.email}</span></td>
                                             <td className="px-6 py-3"><span className="text-xs font-bold text-gray-700 dark:text-gray-300">{i.subject}</span></td>
                                             <td className="px-6 py-3 text-right"><span className={`text-[9px] font-black px-2 py-1 rounded uppercase ${i.status === 'Active' ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'}`}>{i.status === 'Active' ? (t('active') || 'Active') : i.status}</span></td>
                                          </tr>
                                       ))}
                                       {facInstructors.length === 0 && <tr><td colSpan={4} className="py-12 text-center text-xs text-gray-400 italic">{t('noInstructorsFoundFaculty') || 'No instructors found for this faculty.'}</td></tr>}
                                    </tbody>
                                 </table>
                              </div>
                           </div>
                        </div>
                     )}

                     {facultyDetailTab === 'students' && (
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                           <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                              <div className="max-h-[400px] overflow-y-auto">
                                 <table className="w-full text-left" dir={isRTL ? "rtl" : "ltr"}>
                                    <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0">
                                       <tr>
                                          <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('idHeader') || 'ID'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('nameHeader') || 'Name'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('programHeader') || 'Program'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">{t('statusHeader') || 'Status'}</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-slate-700">
                                       {facStudents.map(s => (
                                          <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                                             <td className="px-8 py-3"><span className="text-[10px] font-mono font-bold text-gray-500">{s.studentId}</span></td>
                                             <td className="px-6 py-3"><span className="text-xs font-bold text-gray-900 dark:text-white">{s.firstName} {s.lastName}</span></td>
                                             <td className="px-6 py-3"><span className="text-xs text-gray-500">{s.program}</span></td>
                                             <td className="px-6 py-3 text-right"><span className={`text-[9px] font-black px-2 py-1 rounded uppercase ${s.status === 'Active' ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50'}`}>{s.status === 'Active' ? (t('active') || 'Active') : s.status}</span></td>
                                          </tr>
                                       ))}
                                       {facStudents.length === 0 && <tr><td colSpan={4} className="py-12 text-center text-xs text-gray-400 italic">{t('noStudentsFoundFaculty') || 'No students found for this faculty.'}</td></tr>}
                                    </tbody>
                                 </table>
                              </div>
                           </div>
                        </div>
                     )}
                   </div>
                );
             } else if (activeTab === 'classes') {
               const instructor = instructors.find(i => i.id === viewingItem.instructorId);
               const room = rooms.find(r => r.id === viewingItem.roomId);
               const shift = shifts.find(s => s.id === viewingItem.shiftId);
               const status = viewingItem.status || 'Active';
               const enrolledStudents = students.filter(s => viewingItem.studentIds.includes(s.id));
               
               const classCourses = courses.filter(c => viewingItem.courseIds.includes(c.id));
               const coursesBySemester = classCourses.reduce((acc, course) => {
                  const key = `Semester ${course.semester}`;
                  if (!acc[key]) acc[key] = [];
                  acc[key].push(course);
                  return acc;
               }, {} as Record<string, Course[]>);
               
               const sortedSemesters = Object.keys(coursesBySemester).sort((a, b) => {
                   return parseInt(a.replace('Semester ', '')) - parseInt(b.replace('Semester ', ''));
               });
               
               const classAttendance = attendance.filter(a => viewingItem.studentIds.includes(a.studentId));
               const totalAttendance = classAttendance.length;
               const presentCount = classAttendance.filter(a => a.status === 'Present').length;
               const attendanceRate = totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

               return (
                  <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300 p-2">
                     <div className="bg-gradient-to-br from-purple-700 to-indigo-800 p-10 rounded-[3rem] text-white relative overflow-hidden shadow-xl">
                        <div className="relative z-10">
                           <div className="flex gap-2 mb-4">
                              <span className="px-4 py-1.5 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-white/10 backdrop-blur-sm shadow-sm inline-block">
                                 {t('instructionalCohort') || 'Instructional Cohort'}
                              </span>
                              <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border backdrop-blur-sm shadow-sm inline-block ${status === 'Active' ? 'bg-emerald-500/20 border-emerald-400/50' : 'bg-amber-500/20 border-amber-400/50'}`}>
                                 {status === 'Active' ? (t('active') || 'Active') : (t('graduatedStatus') || status)}
                              </span>
                           </div>
                           <h3 className="text-5xl font-black tracking-tighter leading-none mb-2">{viewingItem.name}</h3>
                           <p className="text-xl font-bold text-purple-100 opacity-90">{viewingItem.faculty} • {viewingItem.program}</p>
                        </div>
                        <div className={`absolute top-0 ${isRTL ? 'left-0 -rotate-12' : 'right-0 rotate-12'} p-8 opacity-10 pointer-events-none`}><Presentation size={300} /></div>
                     </div>

                     <div className="flex p-1.5 bg-gray-100 dark:bg-slate-800 rounded-2xl w-fit border border-gray-200 dark:border-slate-700">
                        {[
                           { id: 'overview', label: t('overview') || 'Overview', icon: LayoutGrid },
                           { id: 'curriculum', label: t('curriculumTab') || 'Curriculum', icon: BookOpen },
                           { id: 'attendance', label: t('attendance') || 'Attendance', icon: CalendarCheck },
                           { id: 'roster', label: t('rosterTab') || 'Student Roster', icon: Users }
                        ].map(tab => (
                           <button
                              key={tab.id}
                              onClick={() => setClassDetailTab(tab.id as ClassDetailTab)}
                              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${classDetailTab === tab.id ? 'bg-white dark:bg-slate-700 text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                           >
                              <tab.icon size={14} /> {tab.label}
                           </button>
                        ))}
                     </div>
                     
                     {classDetailTab === 'overview' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-left-4 duration-300">
                           <div className="bg-gray-50 dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 space-y-6 shadow-inner">
                              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b dark:border-slate-700 pb-3 flex items-center gap-2">
                                 <LayoutGrid size={14} className="text-purple-500" /> {t('operationalContext') || 'Operational Context'}
                              </h4>
                              <div className="space-y-4">
                                 <div className="flex justify-between items-center">
                                    <span className="text-sm font-bold text-gray-500">{t('leadInstructor') || 'Instructor'}</span>
                                    <span className="text-sm font-black text-gray-900 dark:text-white">{instructor ? `Prof. ${instructor.lastName}` : (t('unassigned') || 'Unassigned')}</span>
                                 </div>
                                 <div className="flex justify-between items-center">
                                    <span className="text-sm font-bold text-gray-500">{t('buildingLabel') || 'Facility'}</span>
                                    <span className="text-sm font-black text-gray-900 dark:text-white">{room?.name || (t('tbd') || 'TBD')}</span>
                                 </div>
                                 <div className="flex justify-between items-center">
                                    <span className="text-sm font-bold text-gray-500">{t('shiftTimeline') || 'Schedule'}</span>
                                    <span className="text-sm font-black text-gray-900 dark:text-white">{shift?.name || (t('flexible') || 'Flexible')}</span>
                                 </div>
                                 <div className="flex justify-between items-center">
                                    <span className="text-sm font-bold text-gray-500">{t('academicLevel') || 'Academic Level'}</span>
                                    <span className="text-sm font-black text-purple-600 bg-purple-50 px-2 py-0.5 rounded-lg">Y{viewingItem.year} • S{viewingItem.semester}</span>
                                 </div>
                              </div>
                           </div>
                           
                           <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col justify-center items-center text-center space-y-4">
                              <div className="p-4 bg-purple-50 dark:bg-purple-900/30 text-purple-600 rounded-full mb-2"><Users size={32} /></div>
                              <div>
                                 <p className="text-4xl font-black text-gray-900 dark:text-white mb-1">{viewingItem.studentIds.length}</p>
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('enrolledStudents') || 'Enrolled Students'}</p>
                              </div>
                           </div>
                        </div>
                     )}

                     {classDetailTab === 'curriculum' && (
                        <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">
                           <div className="flex justify-between items-center">
                              <div className="flex items-center gap-3">
                                 <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-xl"><Library size={18}/></div>
                                 <div>
                                    <h4 className="text-lg font-black text-gray-900 dark:text-white">{t('assignedModules') || 'Assigned Modules'}</h4>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('curriculumBySemester') || 'Curriculum by Semester'}</p>
                                 </div>
                              </div>
                              {canUpdateCurrent && (
                                 <Button onClick={handleOpenAssignModules} size="sm" className="rounded-xl px-4 h-9 text-[10px] font-black uppercase tracking-widest bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20 active:scale-95 transition-all">
                                    {t('assignModules') || 'Assign Modules'}
                                 </Button>
                              )}
                           </div>

                           <div className="space-y-6">
                              {sortedSemesters.length > 0 ? sortedSemesters.map(semesterKey => (
                                 <div key={semesterKey} className="bg-white dark:bg-slate-800 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                                    <div className="px-6 py-4 bg-gray-50/50 dark:bg-slate-900/50 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
                                       <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600">{semesterKey}</span>
                                       <span className="text-[9px] font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border dark:border-slate-600 text-gray-400">{coursesBySemester[semesterKey].length} {t('modulesLabel') || 'Modules'}</span>
                                    </div>
                                    <div className="divide-y divide-gray-50 dark:divide-slate-700/50">
                                       {coursesBySemester[semesterKey].map(c => (
                                          <div key={c.id} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors">
                                             <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-700 text-slate-400 flex items-center justify-center font-bold text-xs border border-slate-100 dark:border-slate-600">
                                                   {c.code.split('-')[0]}
                                                </div>
                                                <div>
                                                   <p className="text-sm font-black text-gray-900 dark:text-white leading-tight">{c.name}</p>
                                                   <p className="text-[9px] font-bold text-gray-400 uppercase mt-0.5">{c.code} • {c.credits} {t('creditsLabel') || 'Credits'}</p>
                                                </div>
                                             </div>
                                             <span className="text-[9px] font-bold text-gray-400 bg-gray-50 dark:bg-slate-900 px-2 py-1 rounded border dark:border-slate-600">
                                                Y{c.year}
                                             </span>
                                          </div>
                                       ))}
                                    </div>
                                 </div>
                              )) : (
                                 <div className="py-12 text-center border-2 border-dashed border-gray-100 dark:border-slate-700 rounded-[2rem] bg-gray-50/30 dark:bg-slate-900/30">
                                    <BookOpen size={32} className="mx-auto mb-3 text-gray-300" />
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t('noModulesAssignedYet') || 'No modules assigned yet'}</p>
                                 </div>
                              )}
                           </div>
                        </div>
                     )}

                     {classDetailTab === 'attendance' && (
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-[2rem] border border-emerald-100 dark:border-emerald-800 text-center">
                                 <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">{t('presenceRate') || 'Presence Rate'}</p>
                                 <p className="text-3xl font-black text-emerald-700 dark:text-emerald-400">{attendanceRate.toFixed(1)}%</p>
                              </div>
                              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 text-center shadow-sm">
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('totalRecords') || 'Total Records'}</p>
                                 <p className="text-3xl font-black text-gray-900 dark:text-white">{totalAttendance}</p>
                              </div>
                              <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 text-center shadow-sm">
                                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('fullAttendance') || 'Full Attendance'}</p>
                                 <p className="text-3xl font-black text-blue-600">{presentCount}</p>
                              </div>
                           </div>
                           
                           <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                              <div className="px-8 py-6 border-b dark:border-slate-700">
                                 <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                                    <ListChecks size={16} className="text-amber-500" /> {t('recentActivityLog') || 'Recent Activity Log'}
                                 </h4>
                              </div>
                              <div className="max-h-[300px] overflow-y-auto">
                                 <table className="w-full text-left" dir={isRTL ? "rtl" : "ltr"}>
                                    <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0">
                                       <tr>
                                          <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('dateHeader') || 'Date'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('studentHeader') || 'Student'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">{t('statusHeader') || 'Status'}</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-slate-700">
                                       {classAttendance.slice(0, 50).map(record => {
                                          const st = students.find(s => s.id === record.studentId);
                                          return (
                                             <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                                                <td className="px-8 py-3"><span className="text-xs font-mono font-bold text-gray-500">{record.date}</span></td>
                                                <td className="px-6 py-3"><span className="text-xs font-bold text-gray-900 dark:text-white">{st ? `${st.firstName} ${st.lastName}` : (t('unassigned') || 'Unknown')}</span></td>
                                                <td className="px-6 py-3 text-right">
                                                   <span className={`text-[10px] font-black px-2 py-1 rounded uppercase ${record.status === 'Present' ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'}`}>
                                                      {record.status === 'Present' ? (t('presentStatus') || 'Present') : record.status}
                                                   </span>
                                                </td>
                                             </tr>
                                          );
                                       })}
                                       {classAttendance.length === 0 && <tr><td colSpan={3} className="py-12 text-center text-xs text-gray-400 italic">{t('noAttendanceRecords') || 'No attendance records found.'}</td></tr>}
                                    </tbody>
                                 </table>
                              </div>
                           </div>
                        </div>
                     )}

                     {classDetailTab === 'roster' && (
                        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                           <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                              <div className="px-8 py-6 border-b dark:border-slate-700 flex justify-between items-center">
                                 <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                                    <Users size={16} className="text-blue-500" /> {t('activeStudentRoster') || 'Active Student Roster'}
                                 </h4>
                                 <span className="text-[10px] font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-600 px-3 py-1 rounded-full">{enrolledStudents.length} {t('studentsUnit') || 'Students'}</span>
                              </div>
                              <div className="max-h-[400px] overflow-y-auto">
                                 <table className="w-full text-left" dir={isRTL ? "rtl" : "ltr"}>
                                    <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0">
                                       <tr>
                                          <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('idHeader') || 'ID'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('nameHeader') || 'Name'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('emailHeader') || 'Email'}</th>
                                          <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">{t('statusHeader') || 'Status'}</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-slate-700">
                                       {enrolledStudents.map(s => (
                                          <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                                             <td className="px-8 py-3"><span className="font-mono text-xs font-bold text-gray-500">{s.studentId}</span></td>
                                             <td className="px-6 py-3"><span className="text-sm font-bold text-gray-900 dark:text-white">{s.firstName} {s.lastName}</span></td>
                                             <td className="px-6 py-3"><span className="text-xs text-gray-500">{s.email}</span></td>
                                             <td className="px-6 py-3 text-right">
                                                <span className={`text-[9px] font-black px-2 py-1 rounded uppercase ${s.status === 'Active' ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50'}`}>{s.status === 'Active' ? (t('active') || 'Active') : s.status}</span>
                                             </td>
                                          </tr>
                                       ))}
                                       {enrolledStudents.length === 0 && (
                                          <tr><td colSpan={4} className="py-12 text-center text-xs text-gray-400 italic">{t('noCohortStudents') || 'No students currently enrolled in this cohort.'}</td></tr>
                                       )}
                                    </tbody>
                                 </table>
                              </div>
                           </div>
                        </div>
                     )}
                  </div>
               );
             } else if (activeTab === 'facilities') {
               const roomClasses = classes.filter(c => c.roomId === viewingItem.id);
               const totalStudentsScheduled = roomClasses.reduce((acc, c) => acc + (c.studentIds?.length || 0), 0);
               return (
                 <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300 p-2">
                   <div className="bg-gradient-to-br from-emerald-600 to-teal-800 p-10 rounded-[3rem] text-white relative overflow-hidden shadow-xl">
                     <div className="relative z-10">
                       <div className="flex gap-2 mb-4">
                         <span className="px-4 py-1.5 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-white/10 backdrop-blur-sm shadow-sm inline-block">
                           {t('facilityHub') || 'Institutional Facility Hub'}
                         </span>
                         <span className="px-4 py-1.5 bg-emerald-500/30 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-white/20 backdrop-blur-sm shadow-sm inline-block">
                           {viewingItem.type}
                         </span>
                       </div>
                       <h3 className="text-4xl sm:text-5xl font-black tracking-tighter leading-none mb-2">{viewingItem.name}</h3>
                       <p className="text-xl font-bold text-emerald-100 opacity-90">{viewingItem.building}</p>
                     </div>
                     <div className={`absolute top-0 ${isRTL ? 'left-0 -rotate-12' : 'right-0 rotate-12'} p-8 opacity-10 pointer-events-none`}><Building2 size={300} /></div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                     <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('capacityLoad') || 'Capacity Load'}</p>
                       <p className="text-3xl font-black text-emerald-600">{viewingItem.capacity} {t('paxUnit') || 'Pax'}</p>
                     </div>
                     <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('activeClasses') || 'Active Cohorts'}</p>
                       <p className="text-3xl font-black text-indigo-600">{roomClasses.length}</p>
                     </div>
                     <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('scheduledStudents') || 'Scheduled Students'}</p>
                       <p className="text-3xl font-black text-purple-600">{totalStudentsScheduled}</p>
                     </div>
                   </div>

                   <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                     <div className="px-8 py-6 border-b dark:border-slate-700 flex justify-between items-center">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                         <Presentation size={16} className="text-emerald-500" /> {t('assignedCohorts') || 'Assigned Cohorts & Classes'}
                       </h4>
                       <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 px-3 py-1 rounded-full">{roomClasses.length} {t('classesTab') || 'Classes'}</span>
                     </div>
                     <div className="max-h-[300px] overflow-y-auto">
                       <table className="w-full text-left" dir={isRTL ? "rtl" : "ltr"}>
                         <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0">
                           <tr>
                             <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('classNameHeader') || 'Class Name'}</th>
                             <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('faculty') || 'Faculty'}</th>
                             <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('studentsHeader') || 'Enrolled'}</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y dark:divide-slate-700">
                           {roomClasses.map(c => (
                             <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                               <td className="px-8 py-3"><span className="text-xs font-bold text-gray-900 dark:text-white">{c.name}</span></td>
                               <td className="px-6 py-3"><span className="text-xs text-gray-500">{c.faculty} • {c.program}</span></td>
                               <td className="px-6 py-3"><span className="text-xs font-black text-emerald-600">{c.studentIds.length} {t('studentsUnit') || 'Students'}</span></td>
                             </tr>
                           ))}
                           {roomClasses.length === 0 && (
                             <tr><td colSpan={3} className="py-12 text-center text-xs text-gray-400 italic">{t('noClassesAssignedRoom') || 'No classes currently scheduled in this facility.'}</td></tr>
                           )}
                         </tbody>
                       </table>
                     </div>
                   </div>

                   {canUpdateCurrent && (
                     <div className="flex justify-end gap-3 pt-2">
                       <Button onClick={(e) => { setViewingItem(null); handleOpenEdit(e, viewingItem); }} className="rounded-xl px-6 h-10 text-[10px] font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-2">
                         <Pencil size={14} /> {t('editFacility') || 'Edit Facility'}
                       </Button>
                     </div>
                   )}
                 </div>
               );
             } else if (activeTab === 'shifts') {
               const shiftClasses = classes.filter(c => c.shiftId === viewingItem.id);
               const totalStudentsScheduled = shiftClasses.reduce((acc, c) => acc + (c.studentIds?.length || 0), 0);
               return (
                 <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300 p-2">
                   <div className="bg-gradient-to-br from-amber-600 to-orange-800 p-10 rounded-[3rem] text-white relative overflow-hidden shadow-xl">
                     <div className="relative z-10">
                       <div className="flex gap-2 mb-4">
                         <span className="px-4 py-1.5 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-white/10 backdrop-blur-sm shadow-sm inline-block">
                           {t('shiftCycle') || 'Instructional Shift Cycle'}
                         </span>
                       </div>
                       <h3 className="text-4xl sm:text-5xl font-black tracking-tighter leading-none mb-2">{viewingItem.name}</h3>
                       <p className="text-xl font-bold text-amber-100 opacity-90 font-mono">
                         {formatTime(viewingItem.startTime)} — {formatTime(viewingItem.endTime)}
                       </p>
                     </div>
                     <div className={`absolute top-0 ${isRTL ? 'left-0 -rotate-12' : 'right-0 rotate-12'} p-8 opacity-10 pointer-events-none`}><Clock size={300} /></div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                     <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('shiftDuration') || 'Operating Window'}</p>
                       <p className="text-lg font-black text-amber-600 font-mono mt-2">{formatTime(viewingItem.startTime)} - {formatTime(viewingItem.endTime)}</p>
                     </div>
                     <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('activeClasses') || 'Active Cohorts'}</p>
                       <p className="text-3xl font-black text-indigo-600">{shiftClasses.length}</p>
                     </div>
                     <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm text-center">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('enrolledStudents') || 'Enrolled Students'}</p>
                       <p className="text-3xl font-black text-purple-600">{totalStudentsScheduled}</p>
                     </div>
                   </div>

                   <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
                     <div className="px-8 py-6 border-b dark:border-slate-700 flex justify-between items-center">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                         <Presentation size={16} className="text-amber-500" /> {t('assignedCohorts') || 'Assigned Cohorts & Classes'}
                       </h4>
                       <span className="text-[10px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-600 px-3 py-1 rounded-full">{shiftClasses.length} {t('classesTab') || 'Classes'}</span>
                     </div>
                     <div className="max-h-[300px] overflow-y-auto">
                       <table className="w-full text-left" dir={isRTL ? "rtl" : "ltr"}>
                         <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0">
                           <tr>
                             <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('classNameHeader') || 'Class Name'}</th>
                             <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('faculty') || 'Faculty'}</th>
                             <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('studentsHeader') || 'Enrolled'}</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y dark:divide-slate-700">
                           {shiftClasses.map(c => (
                             <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                               <td className="px-8 py-3"><span className="text-xs font-bold text-gray-900 dark:text-white">{c.name}</span></td>
                               <td className="px-6 py-3"><span className="text-xs text-gray-500">{c.faculty} • {c.program}</span></td>
                               <td className="px-6 py-3"><span className="text-xs font-black text-amber-600">{c.studentIds.length} {t('studentsUnit') || 'Students'}</span></td>
                             </tr>
                           ))}
                           {shiftClasses.length === 0 && (
                             <tr><td colSpan={3} className="py-12 text-center text-xs text-gray-400 italic">{t('noClassesAssignedShift') || 'No classes currently assigned to this shift.'}</td></tr>
                           )}
                         </tbody>
                       </table>
                     </div>
                   </div>

                   {canUpdateCurrent && (
                     <div className="flex justify-end gap-3 pt-2">
                       <Button onClick={(e) => { setViewingItem(null); handleOpenEdit(e, viewingItem); }} className="rounded-xl px-6 h-10 text-[10px] font-black uppercase tracking-widest bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-2">
                         <Pencil size={14} /> {t('editShift') || 'Edit Shift'}
                       </Button>
                     </div>
                   )}
                 </div>
               );
             }
             return null;
          })()}
          <div className="pt-8 border-t dark:border-slate-700 flex justify-end">
             <Button variant="ghost" onClick={() => setViewingItem(null)} className="rounded-xl px-12 h-12 text-[10px] font-black uppercase tracking-[0.3em] text-gray-400 hover:text-gray-900 dark:hover:text-white transition-all">
                {t('dismissRegistryAudit') || 'Dismiss Registry Audit'}
             </Button>
          </div>
       </Modal>

       {/* Assign Modules Modal */}
       <Modal isOpen={isAssignModulesOpen} onClose={() => setIsAssignModulesOpen(false)} title={t('assignCurriculumModules') || "Assign Curriculum Modules"} size="xl">
          <div className="space-y-6 p-2" dir={isRTL ? 'rtl' : 'ltr'}>
             <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-3xl border border-indigo-100 dark:border-indigo-800">
                <h4 className="text-sm font-black text-indigo-800 dark:text-indigo-200 uppercase tracking-tight mb-2">{t('cohortSpecification') || 'Cohort Specification'}</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">{t('cohortSpecificationDesc') || 'Select courses from the catalog to assign to this class.'} (<strong>{viewingItem?.faculty}</strong> - <strong>{viewingItem?.program}</strong>)</p>
             </div>

             <div className="max-h-[400px] overflow-y-auto pr-2 custom-scrollbar space-y-6">
                {(() => {
                   if (!viewingItem) return null;
                   const availableCourses = courses.filter(c => c.isGeneral || (c.faculty === viewingItem.faculty && c.program === viewingItem.program));
                   
                   const grouped = availableCourses.reduce((acc, c) => {
                      const key = `${t('semester') || 'Semester'} ${c.semester} (${t('year') || 'Year'} ${c.year})`;
                      if (!acc[key]) acc[key] = [];
                      acc[key].push(c);
                      return acc;
                   }, {} as Record<string, Course[]>);

                   const sortedKeys = Object.keys(grouped).sort();

                   if (sortedKeys.length === 0) return <div className="text-center py-10 text-gray-400 font-bold text-xs uppercase tracking-widest">{t('noMatchingCoursesInCatalog') || 'No matching courses found in catalog.'}</div>;

                   return sortedKeys.map(groupKey => (
                      <div key={groupKey} className="space-y-3">
                         <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b dark:border-slate-700 pb-1">{groupKey}</h5>
                         <div className="grid grid-cols-1 gap-2">
                            {grouped[groupKey].map(course => {
                               const isSelected = tempSelectedModules.includes(course.id);
                               return (
                                  <div 
                                     key={course.id} 
                                     onClick={() => toggleModuleSelection(course.id)}
                                     className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all cursor-pointer ${isSelected ? 'bg-indigo-50 border-indigo-500 dark:bg-indigo-900/30 dark:border-indigo-500' : 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 hover:border-indigo-200'}`}
                                  >
                                     <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-lg ${isSelected ? 'bg-indigo-500 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-400'}`}>
                                           {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                                        </div>
                                        <div>
                                           <p className={`text-xs font-black ${isSelected ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-700 dark:text-gray-300'}`}>{course.name}</p>
                                           <p className="text-[9px] font-bold text-gray-400 uppercase">{course.code} • {course.credits} {t('creditsUnit') || 'Credits'}</p>
                                        </div>
                                     </div>
                                     {isSelected && <span className="text-[9px] font-black uppercase text-indigo-600 bg-white dark:bg-slate-900 px-2 py-0.5 rounded">{t('selected') || 'Selected'}</span>}
                                  </div>
                               );
                            })}
                         </div>
                      </div>
                   ));
                })()}
             </div>

             <div className="pt-6 border-t dark:border-slate-700 flex justify-end gap-3">
                <Button variant="ghost" onClick={() => setIsAssignModulesOpen(false)} className="rounded-xl px-8 h-12 text-[10px] font-black uppercase text-gray-400">{t('cancel') || 'Cancel'}</Button>
                <Button onClick={handleSaveModules} className="h-12 px-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/20 active:scale-95">{t('saveAssignments') || 'Save Assignments'}</Button>
             </div>
          </div>
       </Modal>

       {/* Unified Resource Modal (Add/Edit) */}
       <Modal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          title={`${editingItem ? (t('updateResource') || 'Update') : (t('registerNewResource') || 'Register New')} ${
            activeTab === 'faculties' ? (t('faculty') || 'Faculty') :
            activeTab === 'classes' ? (t('class') || 'Class') :
            activeTab === 'facilities' ? (t('facility') || 'Facility') :
            (t('shift') || 'Shift')
          }`} 
          size='md'
       >
          <form onSubmit={handleSubmit} className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300" dir={isRTL ? 'rtl' : 'ltr'}>
             {activeTab === 'faculties' && (
                <>
                   <div className="grid grid-cols-2 gap-4">
                      <Input label={t('registryCodeLabel') || "Registry Code"} required value={facFormData.code} onChange={e => setFacFormData({...facFormData, code: e.target.value.toUpperCase()})} />
                      <Input label={t('facultyNameLabel') || "Faculty Name"} required value={facFormData.name} onChange={e => setFacFormData({...facFormData, name: e.target.value})} />
                   </div>
                   <Input label={t('appointedDean') || "Appointed Dean"} value={facFormData.dean} onChange={e => setFacFormData({...facFormData, dean: e.target.value})} />
                   <Input label={t('estimatedBudget') || "Estimated Budget"} type="number" value={facFormData.budget} onChange={e => setFacFormData({...facFormData, budget: parseFloat(e.target.value)})} />
                   
                   <div className="space-y-4 pt-4">
                     <label className="text-xs font-black text-gray-500 uppercase tracking-widest px-1">{t('programsUnderFaculty') || 'Programs under this Faculty'}</label>
                     <div className="space-y-3">
                       {facFormData.programs?.map((p, idx) => (
                         <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700">
                           <div>
                             <p className="text-sm font-bold text-gray-900 dark:text-white">{p.name}</p>
                             <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">{p.durationYears} {t('yearsLabel') || 'Years'} • {p.semestersPerYear} {t('semestersPerYearLabel') || 'Semesters/Year'}</p>
                           </div>
                           <div className="flex gap-2">
                             <button type="button" onClick={() => { setNewProgram(p); setFacFormData({...facFormData, programs: facFormData.programs?.filter((_, i) => i !== idx)}); }} className="p-2 text-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
                               <Pencil size={16} />
                             </button>
                             <button type="button" onClick={() => setFacFormData({...facFormData, programs: facFormData.programs?.filter((_, i) => i !== idx)})} className="p-2 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/30 rounded-lg transition-colors">
                               <Trash2 size={16} />
                             </button>
                           </div>
                         </div>
                       ))}
                       <div className="flex gap-2 items-start mt-2">
                         <div className="flex-1">
                           <Input placeholder={t('programNamePlaceholder') || "Program Name (e.g. B.Sc Computer Science)"} value={newProgram.name} onChange={e => setNewProgram({...newProgram, name: e.target.value})} />
                         </div>
                         <div className="w-24">
                           <Input type="number" placeholder={t('yearsLabel') || "Years"} value={newProgram.durationYears || ''} onChange={e => setNewProgram({...newProgram, durationYears: parseInt(e.target.value) || 0})} />
                         </div>
                         <div className="w-32">
                           <Input type="number" placeholder={t('semestersPerYearLabel') || "Semesters/Year"} value={newProgram.semestersPerYear || ''} onChange={e => setNewProgram({...newProgram, semestersPerYear: parseInt(e.target.value) || 0})} />
                         </div>
                         <button type="button" onClick={() => { if(newProgram.name) { setFacFormData({...facFormData, programs: [...(facFormData.programs || []), newProgram]}); setNewProgram({ name: '', durationYears: 4, semestersPerYear: 2 }); } }} className="w-12 h-[42px] bg-gray-100 dark:bg-slate-800 hover:bg-indigo-100 hover:text-indigo-600 dark:hover:bg-indigo-900/30 dark:hover:text-indigo-400 rounded-xl flex items-center justify-center transition-colors">
                           <Plus size={18} />
                         </button>
                       </div>
                     </div>
                   </div>
                </>
             )}

             {activeTab === 'facilities' && (
                <>
                   <Input label={t('roomNameLabel') || "Room Name / ID"} required value={roomFormData.name} onChange={e => setRoomFormData({...roomFormData, name: e.target.value})} />
                   <div className="grid grid-cols-2 gap-4">
                      <Input label={t('buildingLabel') || "Building"} required value={roomFormData.building} onChange={e => setRoomFormData({...roomFormData, building: e.target.value})} />
                      <Input label={t('capacityLabel') || "Capacity"} type="number" required value={roomFormData.capacity === undefined ? '' : roomFormData.capacity} onChange={e => setRoomFormData({...roomFormData, capacity: e.target.value ? parseInt(e.target.value) : 0})} />
                   </div>
                   <Select label={t('facilityTypeLabel') || "Facility Type"} value={roomFormData.type} onChange={e => setRoomFormData({...roomFormData, type: e.target.value as any})} options={[{value:'Classroom', label: t('classroomType') || 'Classroom'}, {value:'Lab', label: t('labType') || 'Lab'}, {value:'Lecture Hall', label: t('lectureHallType') || 'Lecture Hall'}, {value:'Office', label: t('officeType') || 'Office'}]} />
                </>
             )}

             {activeTab === 'shifts' && (
                <div className="space-y-6">
                   <Input label={t('shiftIdentityLabel') || "Shift Identity"} required value={shiftFormData.name} onChange={e => setShiftFormData({...shiftFormData, name: e.target.value})} />
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-500 uppercase tracking-widest px-1">{t('shiftCycleCommencement') || 'Cycle Commencement'}</label>
                        <input type="time" required className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none" value={shiftFormData.startTime} onChange={e => setShiftFormData({...shiftFormData, startTime: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-500 uppercase tracking-widest px-1">{t('shiftCycleConclusion') || 'Cycle Conclusion'}</label>
                        <input type="time" required className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900 text-sm font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none" value={shiftFormData.endTime} onChange={e => setShiftFormData({...shiftFormData, endTime: e.target.value})} />
                      </div>
                   </div>
                </div>
             )}

             {activeTab === 'classes' && (
               <div className="space-y-6">
                  <Input label={t('classNameLabel') || "Class Name"} required value={classFormData.name} onChange={e => setClassFormData({...classFormData, name: e.target.value})} placeholder="e.g. CS-202-A" />
                  <div className="grid grid-cols-2 gap-4">
                     <Select label={t('faculty') || "Faculty"} required value={classFormData.faculty} onChange={e => setClassFormData({...classFormData, faculty: e.target.value, program: ''})} options={[{value:'', label: t('selectFacultyPrompt') || 'Select...'}, ...faculties.map(f => ({value: f.name, label: f.name}))]} />
                     <Select label={t('targetProgram') || "Program"} required disabled={!classFormData.faculty} value={classFormData.program} onChange={e => setClassFormData({...classFormData, program: e.target.value})} options={[{value:'', label: t('selectProgramPrompt') || 'Select...'}, ...(faculties.find(f => f.name === classFormData.faculty)?.programs.map(p => ({value: p.name, label: p.name})) || [])]} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <Select label={t('year') || "Year"} value={classFormData.year?.toString()} onChange={e => setClassFormData({...classFormData, year: parseInt(e.target.value)})} options={[{value:'1', label:`${t('year') || 'Year'} 1`},{value:'2', label:`${t('year') || 'Year'} 2`},{value:'3', label:`${t('year') || 'Year'} 3`},{value:'4', label:`${t('year') || 'Year'} 4`}]} />
                     <Select label={t('semester') || "Semester"} value={classFormData.semester?.toString()} onChange={e => setClassFormData({...classFormData, semester: parseInt(e.target.value)})} options={[{value:'1', label:`${t('semester') || 'Sem'} 1`},{value:'2', label:`${t('semester') || 'Sem'} 2`},{value:'3', label:`${t('semester') || 'Sem'} 3`}]} />
                  </div>
                  <Select label={t('leadInstructor') || "Lead Instructor"} required value={classFormData.instructorId} onChange={e => setClassFormData({...classFormData, instructorId: e.target.value})} options={[{value: '', label: t('selectInstructorPrompt') || 'Select Instructor...'}, ...instructors.map(i => ({ value: i.id, label: `Prof. ${i.lastName}` }))]} />
                  <div className="grid grid-cols-2 gap-4">
                     <Select label={t('scheduleShiftLabel') || "Schedule Shift"} required value={classFormData.shiftId} onChange={e => setClassFormData({...classFormData, shiftId: e.target.value})} options={[{value:'', label: t('selectShiftPrompt') || 'Select Shift...'}, ...shifts.map(s => ({value: s.id, label: `${s.name} (${s.startTime}-${s.endTime})`}))]} />
                     <Select label={t('allocatedRoomLabel') || "Allocated Room"} required value={classFormData.roomId} onChange={e => setClassFormData({...classFormData, roomId: e.target.value})} options={[{value:'', label: t('selectRoomPrompt') || 'Select Room...'}, ...rooms.map(r => ({value: r.id, label: `${r.name} (${r.capacity} ${t('paxUnit') || 'pax'})`}))]} />
                  </div>
                  <Input label={t('startDateLabel') || "Start Date"} type="date" required value={classFormData.startDate} onChange={e => setClassFormData({...classFormData, startDate: e.target.value})} />
                  <Select label={t('status') || "Status"} value={classFormData.status} onChange={e => setClassFormData({...classFormData, status: e.target.value as any})} options={[{value: 'Active', label: t('activeStatus') || 'Active'}, {value: 'Completed', label: t('completedStatus') || 'Completed'}, {value: 'Graduated', label: t('graduatedStatus') || 'Graduated'}]} />
               </div>
             )}

             <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-700">
                <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="rounded-xl px-8 text-[10px] font-black uppercase text-gray-400">{t('discard') || 'Discard'}</Button>
                <Button type="submit" className="h-12 px-10 rounded-2xl bg-indigo-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/20">{t('commitRegistryRecord') || 'Commit Registry Record'}</Button>
             </div>
          </form>
       </Modal>

       {/* Enhanced Bulk Import Modal */}
       <Modal 
          isOpen={isImportModalOpen} 
          onClose={() => setIsImportModalOpen(false)} 
          title={`${t('institutionalSyncTitle') || 'Institutional'} ${
            activeTab === 'faculties' ? (t('facultiesTab') || 'Faculties') :
            activeTab === 'classes' ? (t('classesTab') || 'Classes') :
            activeTab === 'facilities' ? (t('facilitiesTab') || 'Facilities') :
            (t('shiftsTab') || 'Shifts')
          } ${t('bulkSync') || 'Synchronization'}`} 
          size="xl"
       >
          <div className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300" dir={isRTL ? 'rtl' : 'ltr'}>
             <div className="flex items-center space-x-6 rtl:space-x-reverse border-b dark:border-slate-700 pb-6">
                 <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'input' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                     <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black transition-colors ${importStep === 'input' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>1</div>
                     <span className="text-[11px] font-black uppercase tracking-widest">{t('importMatrixStep') || 'Import Matrix'}</span>
                 </div>
                 <div className="h-px w-12 bg-gray-200 dark:border-slate-700"></div>
                 <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'preview' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                     <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black transition-colors ${importStep === 'preview' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>2</div>
                     <span className="text-[11px] font-black uppercase tracking-widest">{t('registryAuditStep') || 'Registry Audit'}</span>
                 </div>
             </div>

             {importStep === 'input' ? (
                <div className="space-y-8">
                   <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-indigo-50 dark:bg-indigo-900/10 p-6 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-900/30 flex flex-col justify-between relative overflow-hidden shadow-inner">
                         <div className="z-10">
                            <div className="flex items-center gap-3 mb-4">
                               <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm text-indigo-600">
                                  <FileSpreadsheet size={24} />
                               </div>
                               <h4 className="text-[10px] font-black text-indigo-700 dark:text-indigo-400 uppercase tracking-widest">{t('matrixProtocol') || 'Matrix Protocol'}</h4>
                            </div>
                            <p className="text-xs text-indigo-800 dark:text-indigo-200 leading-relaxed font-medium mb-6">
                               {t('formatSchemaNotice') || `Format: Columns specific to ${activeTab} registry schema.`}
                            </p>
                         </div>
                         <button onClick={downloadRegistryTemplate} className="z-10 inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition-all active:scale-95 group">
                            <FileDown size={18} className="group-hover:translate-y-0.5 transition-transform" /> {t('downloadTemplate') || 'Download Template'}
                         </button>
                         <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none transition-transform group-hover:scale-110"><Database size={150} /></div>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2.5rem] border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center group hover:border-indigo-400 transition-all cursor-pointer relative overflow-hidden">
                         <div className="p-5 bg-white dark:bg-slate-800 rounded-3xl shadow-sm mb-4 group-hover:scale-110 transition-transform"><Upload size={36} className="text-indigo-500" /></div>
                         <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-6">{t('dropRegistryFilePrompt') || 'Drop registry file or browse disk'}</p>
                         <label className="cursor-pointer relative z-10"><span className="bg-white dark:bg-slate-800 px-10 py-3.5 rounded-2xl border-2 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest hover:shadow-2xl hover:border-indigo-50 transition-all shadow-sm">{t('selectFileLabel') || 'Select File'}</span><input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} /></label>
                      </div>
                   </div>

                   <textarea className="w-full h-56 p-6 text-xs font-mono border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-white dark:bg-slate-950 shadow-inner focus:ring-8 focus:ring-indigo-500/5 transition-all outline-none" placeholder={t('pasteMatrixPlaceholder') || "Paste matrix data here..."} value={importText} onChange={e => setImportText(e.target.value)} />
                   
                   <div className="flex justify-between items-center pt-8 border-t dark:border-slate-700">
                      <button onClick={() => setImportText('')} className="text-rose-600 font-black uppercase text-[10px] tracking-widest hover:underline flex items-center gap-2 group"><Trash2 size={16} className="group-hover:rotate-12 transition-transform" /> {t('wipeMatrixButton') || 'Wipe Matrix'}</button>
                      <Button onClick={parseImportData} disabled={!importText.trim()} className="h-14 px-12 rounded-2xl bg-indigo-600 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-3"><ShieldCheck size={20} /> {t('verifyAuditRegistry') || 'Verify & Audit Registry'}</Button>
                   </div>
                </div>
             ) : (
                <div className="space-y-6">
                   <div className="max-h-[400px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-gray-50/30 dark:bg-slate-900/30 shadow-inner">
                      <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                         <thead className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 sticky top-0 z-10 shadow-sm">
                            <tr><th className="px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest w-24">{t('status') || 'Status'}</th><th className="px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('institutionalIdentifier') || 'Institutional Identifier'}</th><th className={`px-8 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('auditMessage') || 'Audit Message'}</th></tr>
                         </thead>
                         <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                            {parsedItems.map((item, i) => (
                               <tr key={i} className={item.valid ? 'hover:bg-white dark:hover:bg-slate-800/50 transition-colors' : 'bg-rose-50/50 dark:bg-rose-900/10 animate-pulse'}>
                                  <td className="px-8 py-6">{item.valid ? (<div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shadow-sm"><CheckCircle2 size={20} /></div>) : (<div className="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-900/30 text-rose-600 flex items-center justify-center border border-rose-100 shadow-sm"><AlertCircle size={20} /></div>)}</td>
                                  <td className="px-8 py-6"><div className="flex flex-col"><span className={`font-black uppercase text-sm ${item.valid ? 'text-gray-900 dark:text-white' : 'text-rose-600'}`}>{item.data?.name}</span><span className="text-[10px] font-mono text-gray-400 font-bold uppercase tracking-tighter">{item.data?.code || item.data?.faculty || (t('registryNode') || 'Registry Node')}</span></div></td>
                                  <td className={`px-8 py-6 ${isRTL ? 'text-left' : 'text-right'}`}>{item.valid ? (<span className="text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">{t('verifiedPass') || 'Verified Pass'}</span>) : (<span className="text-[11px] font-bold text-rose-600 italic leading-tight">{item.message}</span>)}</td>
                               </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>
                   <div className="flex justify-between pt-8 border-t dark:border-slate-700">
                      <Button variant="secondary" onClick={() => setImportStep('input')} disabled={isImporting} className="rounded-2xl px-10 h-14 font-black uppercase text-[10px] tracking-widest shadow-sm">{t('backToWorkspace') || 'Back to Workspace'}</Button>
                      <Button onClick={confirmImport} disabled={parsedItems.filter(p => p.valid).length === 0 || isImporting} className="h-14 px-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-emerald-600/30 transition-all active:scale-95 flex items-center gap-3">
                         {isImporting ? `${t('importingPercent') || 'Importing...'} ${importProgress}%` : <><Zap size={20} /> {t('commitVerifiedRecords') || 'Commit Verified Records'} ({parsedItems.filter(p => p.valid).length})</>}
                      </Button>
                   </div>
                   {isImporting && (
                      <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2.5 mt-4 overflow-hidden">
                         <div className="bg-emerald-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${importProgress}%` }}></div>
                      </div>
                   )}
                </div>
             )}
          </div>
       </Modal>

       {/* Security Deletion Modal */}
       <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title={t('securityDataPurgeTitle') || "Security Protocol: Data Purge Authorization"}>
          <form onSubmit={confirmDeleteRequest} className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
             <div className="bg-rose-50 dark:bg-rose-900/20 p-5 rounded-2xl border border-rose-100 flex items-start gap-4 shadow-inner">
                <ShieldAlert className="text-rose-600 shrink-0" size={24} />
                <p className="text-xs text-rose-800 dark:text-rose-200 font-medium">{t('purgeInitiatePrompt') || 'You are initiating a purge for'} <span className="font-black text-rose-950 dark:text-rose-100">"{deleteTarget?.name}"</span>. {t('purgeImmutableWarning') || 'This action is immutable once authorized.'}</p>
             </div>
             <div className="space-y-1.5 px-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('purgeJustification') || 'Purge Justification'}</label>
                <textarea required className="w-full h-32 px-5 py-4 border-2 border-gray-100 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900 text-sm focus:ring-8 focus:ring-rose-500/5 outline-none transition-all shadow-inner" placeholder={t('reasonForRemoval') || "Reason for removal..."} value={deleteReason} onChange={e => setDeleteReason(e.target.value)} />
             </div>
             <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-700">
                <Button type="button" variant="ghost" onClick={() => setIsDeleteModalOpen(false)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400">{t('abort') || 'Abort'}</Button>
                <Button type="submit" className="h-12 px-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-rose-600/20 transition-all active:scale-95">{t('authorizePurge') || 'Authorize Purge'}</Button>
             </div>
          </form>
       </Modal>
    </div>
  );
};
