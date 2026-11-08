import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useData } from '../services/dataService';
import { AttendanceRecord, Student, SchoolClass } from '../types';
import { Button, Modal } from '../components/ui';
import { 
  Search, Download, ChevronDown, Calendar, 
  ClipboardCheck, CheckCircle2, UserCheck, Users, 
  TableProperties, XCircle, Clock, 
  ChevronLeft, ChevronRight, Layers, FileText, FileBadge
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// Memoized Individual Row for high-performance rendering (0ms lag on button clicks)
interface StudentRowProps {
  student: Student;
  studentClass: string;
  currentStatus?: 'Present' | 'Absent' | 'Excused';
  onSetStatus: (studentId: string, status: 'Present' | 'Absent' | 'Excused') => void;
  isRTL: boolean;
}

const StudentRow = React.memo<StudentRowProps>(({
  student,
  studentClass,
  currentStatus,
  onSetStatus,
  isRTL
}) => {
  const isPresent = currentStatus === 'Present';
  const isAbsent = currentStatus === 'Absent';
  const isExcused = currentStatus === 'Excused';

  return (
    <tr className="hover:bg-slate-800/30 transition-colors">
      {/* STUDENT NAME */}
      <td className={`px-6 sm:px-8 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
        <div className="flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0 select-none">
            {student.firstName[0] || 'S'}{student.lastName[0] || ''}
          </div>
          <span className="font-bold text-sm text-white tracking-wide truncate max-w-xs">
            {student.firstName} {student.lastName}
          </span>
        </div>
      </td>

      {/* ID */}
      <td className={`px-6 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
        <span className="font-mono text-xs font-semibold text-slate-400">
          {student.studentId}
        </span>
      </td>

      {/* CLASS */}
      <td className={`px-6 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
        <span className="text-xs font-semibold text-slate-300">
          {studentClass}
        </span>
      </td>

      {/* STATUS ACTION */}
      <td className="px-6 sm:px-8 py-4">
        <div className="flex items-center justify-center sm:justify-end gap-2.5">
          {/* Present Button */}
          <button
            type="button"
            onClick={() => onSetStatus(student.id, 'Present')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isPresent
                ? 'bg-emerald-950/90 text-emerald-400 border border-emerald-500 shadow-xs shadow-emerald-500/30'
                : 'bg-transparent text-slate-400 border border-slate-700/80 hover:border-emerald-500/60 hover:text-emerald-400 hover:bg-emerald-950/30'
            }`}
          >
            <CheckCircle2 size={16} className={isPresent ? "text-emerald-400" : "text-slate-400"} />
            <span>Present</span>
          </button>

          {/* Absent Button */}
          <button
            type="button"
            onClick={() => onSetStatus(student.id, 'Absent')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isAbsent
                ? 'bg-rose-950/90 text-rose-400 border border-rose-500 shadow-xs shadow-rose-500/30'
                : 'bg-transparent text-slate-400 border border-slate-700/80 hover:border-rose-500/60 hover:text-rose-400 hover:bg-rose-950/30'
            }`}
          >
            <XCircle size={16} className={isAbsent ? "text-rose-400" : "text-slate-400"} />
            <span>Absent</span>
          </button>

          {/* Excused Button */}
          <button
            type="button"
            onClick={() => onSetStatus(student.id, 'Excused')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isExcused
                ? 'bg-amber-950/90 text-amber-400 border border-amber-500 shadow-xs shadow-amber-500/30'
                : 'bg-transparent text-slate-400 border border-slate-700/80 hover:border-amber-500/60 hover:text-amber-400 hover:bg-amber-950/30'
            }`}
          >
            <Clock size={16} className={isExcused ? "text-amber-400" : "text-slate-400"} />
            <span>Excused</span>
          </button>
        </div>
      </td>
    </tr>
  );
});

StudentRow.displayName = 'StudentRow';

export const Attendance = () => {
  const { 
    attendance, students, classes,
    addAttendance, updateAttendance,
    theme, t, universityInfo
  } = useData();

  const isRTL = theme?.language === 'ar';
  
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedClassId, setSelectedClassId] = useState<string>(() => classes[0]?.id || 'All');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Present' | 'Absent' | 'Excused' | 'Unmarked'>('All');
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;

  // Immediate optimistic status override map (0ms UI feedback when clicking Present/Absent/Excused)
  const [optimisticOverrides, setOptimisticOverrides] = useState<Map<string, 'Present' | 'Absent' | 'Excused'>>(new Map());

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Synchronize default class when classes are loaded
  useEffect(() => {
    if (classes.length > 0 && selectedClassId === 'All' && classes[0]?.id) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes]);

  // Clear optimistic overrides when date or class changes
  useEffect(() => {
    setOptimisticOverrides(new Map());
    setCurrentPage(1);
  }, [selectedDate, selectedClassId]);

  // Bulk Import States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<'input' | 'preview'>('input');
  const [importText, setImportText] = useState('');
  const [parsedAttendance, setParsedAttendance] = useState<{
    valid: boolean;
    data?: Partial<AttendanceRecord>;
    raw: string;
    message?: string;
    studentName?: string;
    studentIdDisplay?: string;
  }[]>([]);

  // Keyboard shortcut for search (Ctrl+K or Cmd+K)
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

  // HIGH-PERFORMANCE: Pre-index student class names into an O(1) Map
  const studentClassMap = useMemo(() => {
    const map = new Map<string, string>();
    classes.forEach(c => {
      c.studentIds?.forEach(id => {
        map.set(id, c.name);
      });
    });
    return map;
  }, [classes]);

  // Helper to determine which class a student belongs to with O(1) speed
  const getStudentClassName = useCallback((student: Student): string => {
    const fromMap = studentClassMap.get(student.id);
    if (fromMap) return fromMap;
    if (student.grade && student.grade !== 'Undergraduate') return student.grade;
    return `${student.faculty ? student.faculty.substring(0, 3).toUpperCase() : 'CLS'}-Yr${student.year || 1}`;
  }, [studentClassMap]);

  // Currently selected class object
  const currentClass = useMemo<SchoolClass | undefined>(() => {
    if (!selectedClassId || selectedClassId === 'All') return undefined;
    return classes.find(c => c.id === selectedClassId);
  }, [classes, selectedClassId]);

  // HIGH-PERFORMANCE: Pre-index attendance records for the selected date into an O(1) Map
  // Eliminates O(N*M) heavy array scans
  const attendanceMapForDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (let i = 0; i < attendance.length; i++) {
      const rec = attendance[i];
      if (rec.date === selectedDate) {
        map.set(rec.studentId, rec);
      }
    }
    return map;
  }, [attendance, selectedDate]);

  // Filter students by selected class and search term
  const displayedStudents = useMemo(() => {
    let list = students;

    if (selectedClassId && selectedClassId !== 'All') {
      const cls = classes.find(c => c.id === selectedClassId);
      if (cls) {
        if (cls.studentIds && cls.studentIds.length > 0) {
          const idSet = new Set(cls.studentIds);
          list = students.filter(s => idSet.has(s.id));
        } else {
          // Fallback if class doesn't have studentIds assigned yet: match faculty/program
          const matched = students.filter(s => s.faculty === cls.faculty && s.program === cls.program);
          list = matched.length > 0 ? matched : students;
        }
      }
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(s => 
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(term) ||
        s.studentId.toLowerCase().includes(term)
      );
    }

    if (statusFilter !== 'All') {
      list = list.filter(s => {
        const opt = optimisticOverrides.get(s.id);
        const current = opt || attendanceMapForDate.get(s.id)?.status;
        if (statusFilter === 'Unmarked') return !current;
        return current === statusFilter;
      });
    }

    return list;
  }, [students, classes, selectedClassId, searchTerm, statusFilter, optimisticOverrides, attendanceMapForDate]);

  // Attendance stats computed with O(N) single pass and O(1) map lookups
  const stats = useMemo(() => {
    const total = displayedStudents.length;
    let present = 0;
    let absent = 0;
    let excused = 0;
    let unmarked = 0;

    for (let i = 0; i < displayedStudents.length; i++) {
      const s = displayedStudents[i];
      const opt = optimisticOverrides.get(s.id);
      const current = opt || attendanceMapForDate.get(s.id)?.status;

      if (current === 'Present') present++;
      else if (current === 'Absent') absent++;
      else if (current === 'Excused' || current === 'Late') excused++;
      else unmarked++;
    }

    const rate = total > 0 ? ((present / total) * 100).toFixed(1) : '0.0';
    return { total, present, absent, excused, unmarked, rate };
  }, [displayedStudents, optimisticOverrides, attendanceMapForDate]);

  // Paginated students for smooth DOM rendering (no UI freeze even with 500+ records)
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return displayedStudents.slice(start, start + pageSize);
  }, [displayedStudents, currentPage]);

  const totalPages = Math.max(1, Math.ceil(displayedStudents.length / pageSize));

  // Set individual student status with instant 0ms optimistic response
  const handleSetStatus = useCallback((studentId: string, status: 'Present' | 'Absent' | 'Excused') => {
    // 1. Instant local visual update
    setOptimisticOverrides(prev => {
      const next = new Map(prev);
      next.set(studentId, status);
      return next;
    });

    // 2. Persist to Firestore asynchronously
    const existing = attendanceMapForDate.get(studentId);
    if (existing) {
      if (existing.status !== status) {
        updateAttendance({ ...existing, status });
      }
    } else {
      addAttendance({
        id: crypto.randomUUID(),
        studentId,
        date: selectedDate,
        status
      });
    }
  }, [attendanceMapForDate, selectedDate, updateAttendance, addAttendance]);

  // Batch action: Mark all displayed students as Present or Absent
  const handleMarkAll = useCallback((status: 'Present' | 'Absent') => {
    // 1. Instant local visual update
    setOptimisticOverrides(prev => {
      const next = new Map(prev);
      displayedStudents.forEach(s => next.set(s.id, status));
      return next;
    });

    // 2. Persist to database in background
    displayedStudents.forEach(student => {
      const existing = attendanceMapForDate.get(student.id);
      if (existing) {
        if (existing.status !== status) {
          updateAttendance({ ...existing, status });
        }
      } else {
        addAttendance({
          id: crypto.randomUUID(),
          studentId: student.id,
          date: selectedDate,
          status
        });
      }
    });
  }, [displayedStudents, attendanceMapForDate, selectedDate, updateAttendance, addAttendance]);

  // Date navigation helpers
  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = isRTL
      ? ['التاريخ', 'رقم القيد', 'اسم الطالب', 'الفصل', 'حالة الحضور']
      : ['Date', 'Student ID', 'Student Name', 'Class', 'Status'];
    const rows = displayedStudents.map(student => {
      const opt = optimisticOverrides.get(student.id);
      const record = attendanceMapForDate.get(student.id);
      return [
        selectedDate,
        `"${student.studentId}"`,
        `"${student.firstName} ${student.lastName}"`,
        `"${getStudentClassName(student)}"`,
        opt || record?.status || 'Unmarked'
      ];
    });
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Attendance_${currentClass?.name || 'Class'}_${selectedDate}.csv`;
    link.click();
    setIsExportMenuOpen(false);
  };

  // PDF Export
  const handleExportPDF = () => {
    const doc = new jsPDF('portrait');
    const primary: [number, number, number] = [30, 64, 175];
    doc.setFillColor(primary[0], primary[1], primary[2]);
    doc.rect(0, 0, 210, 36, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18); doc.setFont("helvetica", "bold");
    const instName = (universityInfo?.name && universityInfo.name !== 'University Name') ? universityInfo.name.toUpperCase() : "EDUBAHSANE UNIVERSITY";
    doc.text(`${instName}`, 14, 16);
    doc.setFontSize(10); doc.setFont("helvetica", "normal");
    doc.text(`Class: ${currentClass?.name || 'All Classes'} | Date: ${selectedDate} | Present: ${stats.present}/${stats.total} (${stats.rate}%)`, 14, 28);
    doc.setTextColor(0, 0, 0);

    autoTable(doc, {
      startY: 44,
      head: [['Student ID', 'Student Name', 'Class', 'Attendance Status']],
      body: displayedStudents.map(student => {
        const opt = optimisticOverrides.get(student.id);
        const record = attendanceMapForDate.get(student.id);
        return [
          student.studentId,
          `${student.firstName} ${student.lastName}`,
          getStudentClassName(student),
          opt || record?.status || 'Unmarked'
        ];
      }),
      theme: 'grid',
      headStyles: { fillColor: primary }
    });

    doc.save(`Attendance_${currentClass?.name || 'Class'}_${selectedDate}.pdf`);
    setIsExportMenuOpen(false);
  };

  // Bulk Import
  const handleParseImport = () => {
    if (!importText.trim()) return;
    const lines = importText.trim().split('\n');
    const results = lines.map(line => {
      if (!line.trim()) return null;
      const parts = line.split(/[,\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 2) {
        return { valid: false, raw: line, message: 'Registry ID and Status required' };
      }
      
      let date = selectedDate;
      let studentIdStr = parts[0];
      let statusStr = parts[1];

      if (parts.length >= 3) {
        date = parts[0];
        studentIdStr = parts[1];
        statusStr = parts[2];
      }

      let status: AttendanceRecord['status'] | undefined;
      const sLower = statusStr.toLowerCase();
      if (sLower === 'present' || statusStr === 'حاضر' || sLower === 'jooga') status = 'Present';
      else if (sLower === 'absent' || statusStr === 'غائب' || sLower === 'maqan') status = 'Absent';
      else if (sLower === 'excused' || statusStr === 'معذور' || sLower === 'cudurdaar leh') status = 'Excused';
      else {
        return { valid: false, raw: line, message: `Invalid status: "${statusStr}"` };
      }
      
      const studentMatch = students.find(s => s.studentId.toLowerCase() === studentIdStr.toLowerCase());
      if (!studentMatch) {
        return { valid: false, raw: line, message: `Student ID "${studentIdStr}" not in registry`, studentIdDisplay: studentIdStr };
      }
      
      return {
        valid: true,
        studentName: `${studentMatch.firstName} ${studentMatch.lastName}`,
        studentIdDisplay: studentMatch.studentId,
        data: { date: date || selectedDate, studentId: studentMatch.id, status },
        raw: line
      };
    }).filter(Boolean) as any[];

    setParsedAttendance(results);
    setImportStep('preview');
  };

  const confirmImport = () => {
    parsedAttendance.filter(p => p.valid).forEach(p => {
      const existing = attendance.find(a => a.date === p.data?.date && a.studentId === p.data?.studentId);
      if (existing) {
        updateAttendance({ ...existing, status: p.data?.status || 'Present' });
      } else {
        addAttendance({ ...p.data, id: crypto.randomUUID() } as AttendanceRecord);
      }
    });
    setIsImportModalOpen(false);
    setImportText('');
    setParsedAttendance([]);
    setImportStep('input');
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className={`space-y-6 pb-20 animate-in fade-in duration-300 ${isRTL ? 'text-right' : 'text-left'}`}>
      
      {/* 1. Header Banner & Class Selector */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div className="flex items-center gap-4">
           <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-2xl shadow-inner shrink-0 border border-indigo-100 dark:border-indigo-900/40">
              <ClipboardCheck size={32} />
           </div>
           <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                {t('institutionalAttendance') || 'Diiwaanka Joogitaanka (Attendance)'}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                {currentClass 
                  ? `${currentClass.name} • ${currentClass.faculty} • ${currentClass.program}`
                  : 'Xulo fasalka si aad si deg-deg ah ugu qaaddo xaadirinta'}
              </p>
           </div>
        </div>
        
        {/* Controls: Class Chooser + Date Navigator */}
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          
          {/* Class Dropdown Selector */}
          <div className="flex items-center bg-gray-50 dark:bg-slate-800/80 px-4 py-2.5 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm gap-2.5">
             <Layers size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
             <div className="flex flex-col">
               <span className="text-[9px] font-black uppercase tracking-wider text-gray-400 dark:text-gray-500">
                 {isRTL ? 'الفصل الدراسي' : 'Class / Cohort'}
               </span>
               <select 
                 value={selectedClassId} 
                 onChange={e => setSelectedClassId(e.target.value)}
                 aria-label="Dooro Fasalka (Class)"
                 className="bg-transparent text-sm font-black text-gray-900 dark:text-white outline-none cursor-pointer pr-4"
               >
                 {classes.map(c => (
                   <option key={c.id} value={c.id} className="dark:bg-slate-900 text-gray-900 dark:text-white">
                     {c.name} ({c.studentIds?.length || 0} arday)
                   </option>
                 ))}
                 <option value="All" className="dark:bg-slate-900 text-gray-900 dark:text-white">
                   {isRTL ? 'جميع الفصول (الكل)' : 'All Classes (All Students)'}
                 </option>
               </select>
             </div>
          </div>

          {/* Date Picker with Prev / Today / Next controls */}
          <div className="flex items-center bg-gray-50 dark:bg-slate-800/80 px-2 py-1.5 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm">
             <button 
               onClick={handlePrevDay} 
               className="p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
               title="Maalintii Hore (Previous Day)"
             >
               <ChevronLeft size={16} />
             </button>
             <div className="flex items-center gap-2 px-2">
               <Calendar size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
               <input 
                  type="date" 
                  aria-label="Taariikhda (Date)"
                  className="bg-transparent text-xs font-black uppercase outline-none text-gray-900 dark:text-white cursor-pointer"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
               />
             </div>
             <button 
               onClick={handleNextDay} 
               className="p-2 hover:bg-white dark:hover:bg-slate-700 rounded-xl text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
               title="Maalinta Xigta (Next Day)"
             >
               <ChevronRight size={16} />
             </button>
             <button 
               onClick={handleToday} 
               className="ms-1 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 rounded-lg shadow-xs hover:bg-indigo-50 transition-colors cursor-pointer"
             >
               {isRTL ? 'اليوم' : 'Today'}
             </button>
          </div>

          {/* Export Menu Dropdown */}
          <div className="relative">
             <button 
               onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} 
               className="flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-slate-700 transition-all cursor-pointer"
             >
                <Download size={16} /> 
                <span className="hidden sm:inline">{t('registryExport') || 'Export'}</span>
                <ChevronDown size={14} className={isExportMenuOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
             </button>
             {isExportMenuOpen && (
               <>
                 <div className="fixed inset-0 z-10" onClick={() => setIsExportMenuOpen(false)}></div>
                 <div className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-20 border border-gray-100 dark:border-slate-700 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-200`}>
                    <button onClick={handleExportCSV} className="w-full text-start px-3 py-2.5 text-xs font-bold flex items-center gap-2.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded-xl transition-colors cursor-pointer">
                       <FileText size={16} /> <span>Export CSV (Excel)</span>
                    </button>
                    <button onClick={handleExportPDF} className="w-full text-start px-3 py-2.5 text-xs font-bold flex items-center gap-2.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-700 dark:text-rose-400 rounded-xl transition-colors cursor-pointer">
                       <FileBadge size={16} /> <span>Export PDF Document</span>
                    </button>
                 </div>
               </>
             )}
          </div>

          {/* Bulk Import */}
          <button 
            onClick={() => setIsImportModalOpen(true)} 
            className="flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/50 hover:bg-indigo-100 transition-colors cursor-pointer"
            title="Soo geli CSV (Bulk Import)"
          >
             <TableProperties size={16} />
             <span className="hidden sm:inline">Bulk Sync</span>
          </button>
        </div>
      </div>

      {/* 2. Class Summary & Attendance Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
         <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-2xl shrink-0"><Users size={24}/></div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{isRTL ? 'إجمالي الطلاب' : 'Ardayda Fasalka'}</p>
               <p className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{stats.total}</p>
            </div>
         </div>

         <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-2xl shrink-0"><CheckCircle2 size={24}/></div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{isRTL ? 'حاضر' : 'Jooga (Present)'}</p>
               <p className="text-2xl font-black text-emerald-600 mt-0.5">{stats.present}</p>
            </div>
         </div>

         <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-2xl shrink-0"><XCircle size={24}/></div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{isRTL ? 'غائب' : 'Maqan (Absent)'}</p>
               <p className="text-2xl font-black text-rose-600 mt-0.5">{stats.absent}</p>
            </div>
         </div>

         <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-2xl shrink-0"><Clock size={24}/></div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{isRTL ? 'معذور' : 'Cudurdaar (Excused)'}</p>
               <p className="text-2xl font-black text-amber-600 mt-0.5">{stats.excused}</p>
            </div>
         </div>

         <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 p-5 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-2xl shrink-0"><UserCheck size={24}/></div>
            <div>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{isRTL ? 'نسبة الحضور' : 'Heerka Joogitaanka'}</p>
               <p className="text-2xl font-black text-indigo-600 mt-0.5">{stats.rate}%</p>
            </div>
         </div>
      </div>

      {/* 3. Class Table Toolbar: Search, Batch Actions & Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-[2rem] border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
         
         {/* Live Search in Class */}
         <div className="relative flex-1 max-w-md group">
            <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none`} size={18} />
            <input 
               ref={searchInputRef}
               type="text" 
               placeholder="Raadi magaca ama ID-ga ardayga... (Ctrl+K)" 
               className={`w-full ${isRTL ? 'pr-11 pl-4 text-right' : 'pl-11 pr-4 text-left'} py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/80 text-sm font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all`}
               value={searchTerm}
               onChange={e => setSearchTerm(e.target.value)}
            />
         </div>

         {/* Batch Actions & Filter Chips */}
         <div className="flex flex-wrap items-center gap-2.5 justify-end">
            <button 
              onClick={() => handleMarkAll('Present')}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              title="Kala saar dhammaan ardayda fasalka: Dhammaan Jooga"
            >
              <CheckCircle2 size={15} />
              <span>Mark All Present</span>
            </button>

            <button 
              onClick={() => handleMarkAll('Absent')}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              title="Kala saar dhammaan ardayda fasalka: Dhammaan Maqan"
            >
              <XCircle size={15} />
              <span>Mark All Absent</span>
            </button>

            {/* Status Filter Dropdown */}
            <select 
               value={statusFilter} 
               onChange={e => setStatusFilter(e.target.value as any)}
               aria-label="Kala saar xaaladda (Status Filter)"
               className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/80 text-xs font-bold text-gray-700 dark:text-gray-300 outline-none cursor-pointer"
            >
               <option value="All">All Statuses</option>
               <option value="Present">Present Only</option>
               <option value="Absent">Absent Only</option>
               <option value="Excused">Excused Only</option>
               <option value="Unmarked">Unmarked Only</option>
            </select>
         </div>
      </div>

      {/* 4. Exact Table from Screenshot - High Performance with Memoized Rows */}
      <div className="bg-[#0b101b] dark:bg-[#070b14] rounded-[2rem] shadow-xl border border-slate-800/80 overflow-hidden">
         <div className="overflow-x-auto">
            <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
               <thead className="bg-[#0e1424] border-b border-slate-800/90 text-slate-400 font-bold text-[11px] uppercase tracking-wider">
                  <tr>
                     <th className={`px-6 sm:px-8 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                       STUDENT NAME
                     </th>
                     <th className={`px-6 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                       ID
                     </th>
                     <th className={`px-6 py-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                       CLASS
                     </th>
                     <th className="px-6 sm:px-8 py-4 text-center sm:text-end">
                       STATUS ACTION
                     </th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-800/60">
                  {paginatedStudents.map((student) => {
                     const opt = optimisticOverrides.get(student.id);
                     const record = attendanceMapForDate.get(student.id);
                     const currentStatus = opt || record?.status;
                     const studentClass = getStudentClassName(student);

                     return (
                        <StudentRow 
                          key={student.id}
                          student={student}
                          studentClass={studentClass}
                          currentStatus={currentStatus}
                          onSetStatus={handleSetStatus}
                          isRTL={isRTL}
                        />
                     );
                  })}

                  {displayedStudents.length === 0 && (
                     <tr>
                        <td colSpan={4} className="py-24 text-center">
                           <Search size={44} className="mx-auto mb-3 text-slate-600" />
                           <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                             {searchTerm ? 'Ma jiro arday la helay oo magacan ama ID-gan leh' : 'Fasalkan ma lahan arday ku qoran'}
                           </p>
                           {selectedClassId !== 'All' && (
                             <button 
                               onClick={() => setSelectedClassId('All')}
                               className="mt-3 px-4 py-1.5 rounded-xl bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold hover:bg-indigo-600/50 transition-colors cursor-pointer"
                             >
                               Eeg Dhammaan Fasalada
                             </button>
                           )}
                        </td>
                     </tr>
                  )}
               </tbody>
            </table>
         </div>

         {/* Pagination Footer (Smooth navigation if more than 50 students) */}
         {totalPages > 1 && (
           <div className="px-6 py-4 border-t border-slate-800/80 bg-[#0e1424] flex items-center justify-between text-xs text-slate-400">
             <span>
               Showing {Math.min(displayedStudents.length, (currentPage - 1) * pageSize + 1)} - {Math.min(displayedStudents.length, currentPage * pageSize)} of {displayedStudents.length} students
             </span>
             <div className="flex items-center gap-2">
               <button
                 disabled={currentPage === 1}
                 onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                 className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
                 title="Previous Page"
               >
                 <ChevronLeft size={16} />
               </button>
               <span className="font-bold text-slate-200 px-2">
                 {currentPage} / {totalPages}
               </span>
               <button
                 disabled={currentPage === totalPages}
                 onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                 className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
                 title="Next Page"
               >
                 <ChevronRight size={16} />
               </button>
             </div>
           </div>
         )}
      </div>

      {/* BULK IMPORT MODAL */}
      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title="Bulk Sync Attendance Matrix">
        <div dir={isRTL ? 'rtl' : 'ltr'} className={isRTL ? 'text-right' : 'text-left'}>
          {importStep === 'input' ? (
            <div className="space-y-4 p-2">
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Ku dhaji diiwaanka qaab qoraal ah (CSV) ama qaab qoraal ah. Tiirarka: <code>Student_ID, Status</code> (tusaale: <code>UNI-2023-0001, Present</code>).
              </p>
              <textarea 
                rows={7} 
                className="w-full p-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 font-mono text-xs outline-none focus:border-indigo-500"
                placeholder={`UNI-2023-0001, Present\nUNI-2022-0045, Absent`}
                value={importText}
                onChange={e => setImportText(e.target.value)}
              />
              <div className="flex justify-end gap-3 pt-3">
                <Button variant="outline" onClick={() => setIsImportModalOpen(false)}>Ka Noqo</Button>
                <Button onClick={handleParseImport} disabled={!importText.trim()} className="bg-indigo-600 text-white font-bold">Hubi Xogta</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 p-2">
              <div className="max-h-60 overflow-y-auto space-y-2">
                {parsedAttendance.map((p, idx) => (
                  <div key={idx} className={`p-2.5 rounded-xl border text-xs flex justify-between items-center ${p.valid ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 text-emerald-800 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 text-rose-800 dark:text-rose-300'}`}>
                    <span>{p.studentName || p.raw}</span>
                    <span className="font-bold uppercase text-[10px]">{p.valid ? p.data?.status : p.message}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <Button variant="outline" onClick={() => setImportStep('input')}>Dib u Noqo</Button>
                <Button onClick={confirmImport} className="bg-indigo-600 text-white font-bold">Xaqiiji & Kaydi</Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

    </div>
  );
};
