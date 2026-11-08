import React, { useState, useMemo } from 'react';
import { useData } from '../services/dataService';
import { Exam, ExamResult, Student, Instructor, SchoolClass } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { 
  Plus, Trash2, Pencil, Search, Calendar, Clock, Award, Download, ChevronDown, 
  FileText, ClipboardList, ShieldAlert, FileSpreadsheet, FileBadge, 
  Settings2, Database, Eye, Save, Activity, TrendingUp, Percent, 
  Users, FileDown, CheckCircle2, User, FilterX, Presentation, Hash,
  History, FileType, Printer, GraduationCap, ArrowRight,
  Upload, AlertCircle, ShieldCheck, Filter, TableProperties, Zap,
  Loader2, Check, X, ArrowUpRight, BarChart3, Info, BookOpen
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const Exams = () => {
  const { 
    exams, instructors, students, examResults,
    addExam, updateExam, requestDeletion, faculties, 
    addExamResult, updateExamResult, courses,
    classes, updateClass, shifts, universityInfo,
    theme, t
  } = useData();

  const isRTL = theme?.language === 'ar';
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [viewingExam, setViewingExam] = useState<Exam | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isResultExportMenuOpen, setIsResultExportMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [tempScores, setTempScores] = useState<Record<string, number>>({});
  const [isSavingResults, setIsSavingResults] = useState(false);
  const [innerStudentSearch, setInnerStudentSearch] = useState('');

  const [isResultImportOpen, setIsResultImportOpen] = useState(false);
  const [resultImportText, setResultImportText] = useState('');
  const [parsedResultImports, setParsedResultImports] = useState<{
    valid: boolean;
    studentId: string;
    studentName?: string;
    score: number;
    message?: string;
  }[]>([]);
  const [resultImportStep, setResultImportStep] = useState<'input' | 'preview'>('input');

  const [isStudentHistoryModalOpen, setIsStudentHistoryModalOpen] = useState(false);
  const [selectedHistoryStudentId, setSelectedHistoryStudentId] = useState('');

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{id: string, name: string, type: 'Exam' | 'ExamResult'} | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<'input' | 'preview'>('input');
  const [importText, setImportText] = useState('');
  const [parsedExams, setParsedExams] = useState<{
    valid: boolean;
    data?: Partial<Exam>;
    raw: string;
    message?: string;
  }[]>([]);

  const [formData, setFormData] = useState<Partial<Exam>>({
    subject: '', date: '', durationMinutes: 60, totalMarks: 100, instructorId: '', faculty: '', program: '', year: 1, semester: 1, classId: '', courseId: '', shiftId: ''
  });
  const [durationUnit, setDurationUnit] = useState<'min' | 'hour'>('min');

  const handleOpenAdd = () => {
    setEditingExam(null);
    setFormData({ subject: '', date: '', durationMinutes: 60, totalMarks: 100, instructorId: '', faculty: '', program: '', year: 1, semester: 1, classId: '', courseId: '', shiftId: '' });
    setDurationUnit('min');
    setIsModalOpen(true);
  };

  const handleOpenDetail = (exam: Exam) => {
    setViewingExam(exam);
    setInnerStudentSearch('');
    const initialScores: Record<string, number> = {};
    examResults
      .filter(r => r.examId === exam.id)
      .forEach(r => { initialScores[r.studentId] = r.score; });
    setTempScores(initialScores);
  };

  const availableClassesForForm = useMemo(() => {
    return classes.filter(c => {
      const matchFaculty = !formData.faculty || c.faculty === formData.faculty;
      const matchProgram = !formData.program || c.program === formData.program;
      return matchFaculty && matchProgram;
    });
  }, [classes, formData.faculty, formData.program]);

  const availableCoursesForForm = useMemo(() => {
    return courses.filter(c => {
      const matchFaculty = !formData.faculty || c.faculty === formData.faculty || c.isGeneral;
      const matchProgram = !formData.program || c.program === formData.program || c.isGeneral;
      return matchFaculty && matchProgram;
    });
  }, [courses, formData.faculty, formData.program]);

  const handleClassSelection = (clsId: string) => {
    const cls = classes.find(c => c.id === clsId);
    if (cls) {
      setFormData(prev => ({
        ...prev,
        classId: cls.id,
        faculty: cls.faculty,
        program: cls.program,
        year: cls.year,
        semester: cls.semester
      }));
    } else {
      setFormData(prev => ({ ...prev, classId: '' }));
    }
  };

  const handleDeleteRequest = (id: string, name: string, type: 'Exam' | 'ExamResult') => {
    setDeleteTarget({ id, name, type });
    setDeleteReason('');
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteTarget && deleteReason) {
      requestDeletion({
        entityType: deleteTarget.type,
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
    const newId = crypto.randomUUID();
    const examId = editingExam ? editingExam.id : newId;
    const examData = { ...formData, id: examId } as Exam;

    if (editingExam) {
        updateExam(examData);
    } else {
        addExam(examData);
        if (formData.classId) {
            const cls = classes.find(c => c.id === formData.classId);
            if (cls) {
                updateClass({ ...cls, examIds: [...(cls.examIds || []), examId] });
            }
        }
    }
    setIsModalOpen(false);
  };

  const saveResults = async () => {
    if (!viewingExam) return;
    setIsSavingResults(true);
    await new Promise(r => setTimeout(r, 600));

    Object.entries(tempScores).forEach(([studentId, score]) => {
      const existing = examResults.find(r => r.examId === viewingExam.id && r.studentId === studentId);
      if (existing) {
        updateExamResult({ ...existing, score, date: new Date().toISOString().split('T')[0] });
      } else {
        addExamResult({
          id: crypto.randomUUID(),
          examId: viewingExam.id,
          studentId,
          score,
          date: new Date().toISOString().split('T')[0]
        });
      }
    });

    setIsSavingResults(false);
    setViewingExam(null);
  };

  const filteredExams = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return exams.filter(e => 
      e.subject.toLowerCase().includes(term) ||
      e.faculty.toLowerCase().includes(term) ||
      e.program.toLowerCase().includes(term)
    );
  }, [exams, searchTerm]);

  const targetStudents = useMemo(() => {
    if (!viewingExam) return [];
    let baseStudents = students.filter(s => 
      s.faculty === viewingExam.faculty && 
      s.program === viewingExam.program && 
      s.year === viewingExam.year && 
      s.semester === viewingExam.semester
    );

    if (viewingExam.classId) {
        const cls = classes.find(c => c.id === viewingExam.classId);
        if (cls) {
            baseStudents = students.filter(s => cls.studentIds.includes(s.id));
        }
    }

    if (!innerStudentSearch) return baseStudents;
    const lower = innerStudentSearch.toLowerCase();
    return baseStudents.filter(s => 
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(lower) || 
      s.studentId.toLowerCase().includes(lower)
    );
  }, [viewingExam, students, innerStudentSearch, classes]);

  const assessmentStats = useMemo(() => {
    if (!viewingExam) return null;
    const results = examResults.filter(r => r.examId === viewingExam.id);
    const scores = results.map(r => r.score);
    const avg = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    const highest = scores.length > 0 ? Math.max(...scores) : 0;
    const passingCount = results.filter(r => (r.score / viewingExam.totalMarks) * 100 >= 50).length;
    const passRate = results.length > 0 ? (passingCount / results.length) * 100 : 0;
    return { avg, highest, passRate, totalResults: results.length };
  }, [viewingExam, examResults]);

  const selectedHistoryStudent = useMemo(() => {
    return students.find(s => s.id === selectedHistoryStudentId) || null;
  }, [selectedHistoryStudentId, students]);

  const studentHistoryData = useMemo(() => {
    if (!selectedHistoryStudent) return null;
    const results = examResults.filter(r => r.studentId === selectedHistoryStudent.id);
    const detailed = results.map(r => {
      const exam = exams.find(e => e.id === r.examId);
      const course = exam?.courseId ? courses.find(c => c.id === exam.courseId) : null;
      const percentage = exam ? (r.score / exam.totalMarks) * 100 : 0;
      return {
        id: r.id,
        subject: exam?.subject || 'Unknown Assessment',
        courseCode: course?.code || '---',
        credits: course?.credits || 0,
        date: exam?.date || r.date,
        score: r.score,
        total: exam?.totalMarks || 100,
        percentage,
        status: percentage >= 50 ? 'PASS' : 'FAIL',
        gp: percentage >= 90 ? 4.0 : percentage >= 80 ? 3.5 : percentage >= 70 ? 3.0 : percentage >= 60 ? 2.5 : percentage >= 50 ? 2.0 : 0
      };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const avg = detailed.length > 0 ? detailed.reduce((acc, curr) => acc + curr.percentage, 0) / detailed.length : 0;
    const passRate = detailed.length > 0 ? (detailed.filter(d => d.status === 'PASS').length / detailed.length) * 100 : 0;
    const totalCredits = detailed.reduce((acc, curr) => acc + (curr.status === 'PASS' ? curr.credits : 0), 0);

    return { results: detailed, avg, passRate, totalCredits };
  }, [selectedHistoryStudent, examResults, exams, courses]);

  const handleExportCSV = () => {
    const headers = [
      t('registryId') || 'Registry ID', 
      t('objective') || 'Subject', 
      t('chronology') || 'Date', 
      t('totalMarks') || 'Total Marks', 
      t('faculty') || 'Faculty', 
      t('filterProgram') || 'Program', 
      t('levelHeader') || 'Level', 
      t('leadInstructor') || 'Proctor'
    ];
    const rows = filteredExams.map(e => {
      const inst = instructors.find(i => i.id === e.instructorId);
      return [
        `"${e.id}"`, 
        `"${e.subject}"`, 
        `"${e.date}"`, 
        e.totalMarks, 
        `"${e.faculty}"`, 
        `"${e.program}"`, 
        `"Y${e.year} S${e.semester}"`, 
        `"${inst ? `${inst.firstName} ${inst.lastName}` : 'N/A'}"`
      ];
    });
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a'); 
    link.href = URL.createObjectURL(blob);
    link.download = `Assessment_Registry_${new Date().toISOString().split('T')[0]}.csv`; 
    link.click();
    setIsExportMenuOpen(false);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF('landscape');
    const primary: [number, number, number] = [30, 64, 175];
    doc.setFillColor(primary[0], primary[1], primary[2]); 
    doc.rect(0, 0, 297, 45, 'F');
    doc.setTextColor(255, 255, 255); 
    doc.setFontSize(22); 
    doc.setFont("helvetica", "bold");
    doc.text(universityInfo?.name ? `${universityInfo.name} - ${t('assessmentRegistry') || "ASSESSMENT SCHEDULE"}` : "INSTITUTIONAL ASSESSMENT SCHEDULE", 14, 22);
    doc.setFontSize(10); 
    doc.setFont("helvetica", "normal");
    doc.text(`${t('assessmentRegistrySub') || "Official Academic Registry Log"} | ${t('totalRecords') || "Total Records"}: ${filteredExams.length}`, 14, 32);
    autoTable(doc, {
      startY: 55,
      head: [[
        t('objective') || 'Assessment Subject', 
        t('chronology') || 'Date', 
        t('totalMarks') || 'Marks', 
        t('academicDomain') || 'Placement', 
        t('leadInstructor') || 'Proctor'
      ]],
      body: filteredExams.map(e => [
        e.subject, 
        e.date, 
        e.totalMarks, 
        `${e.faculty}\n${e.program}\n(Y${e.year} S${e.semester})`, 
        instructors.find(i => i.id === e.instructorId) ? `${instructors.find(i => i.id === e.instructorId)?.firstName} ${instructors.find(i => i.id === e.instructorId)?.lastName}` : 'TBD'
      ]),
      theme: 'grid', 
      headStyles: { fillColor: primary }
    });
    doc.save(`Exam_Schedule_Audit_${new Date().toISOString().split('T')[0]}.pdf`);
    setIsExportMenuOpen(false);
  };

  const handleExportResultsCSV = () => {
    if (!viewingExam) return;
    
    const headers = [
      t('candidateId') || 'Student ID', 
      t('firstName') || 'First Name', 
      t('lastName') || 'Last Name', 
      t('score') || 'Score', 
      t('totalMarks') || 'Max Score', 
      t('verdict') || 'Status'
    ];
    const rows = targetStudents.map(student => {
      const score = tempScores[student.id] || 0;
      const pct = (score / viewingExam.totalMarks) * 100;
      const status = pct >= 50 ? (t('certified') || 'Pass') : (t('failVerdict') || 'Fail');
      return [
        `"${student.studentId}"`,
        `"${student.firstName}"`,
        `"${student.lastName}"`,
        score,
        viewingExam.totalMarks,
        `"${status}"`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Exam_Results_${viewingExam.subject.replace(/\s+/g, '_')}.csv`;
    link.click();
  };

  const handleExportResultsPDF = () => {
    if (!viewingExam) return;
    const doc = new jsPDF();
    
    let startY = 20;

    if (universityInfo?.headerImageUrl) {
      try {
        doc.addImage(universityInfo.headerImageUrl, 'JPEG', 14, 10, 182, 30);
        startY = 50;
      } catch (e) {
        doc.setFontSize(18);
        doc.text(universityInfo?.name && universityInfo.name !== 'University Name' ? universityInfo.name : 'EduBahsane', 105, 20, { align: 'center' });
        doc.setFontSize(10);
        doc.text(universityInfo?.headerText || '', 105, 27, { align: 'center' });
        doc.text(`Contact: ${universityInfo?.email} | ${universityInfo?.phone}`, 105, 33, { align: 'center' });
        startY = 40;
      }
    } else {
      doc.setFontSize(18);
      doc.text(universityInfo?.name && universityInfo.name !== 'University Name' ? universityInfo.name : 'EduBahsane', 105, 20, { align: 'center' });
      doc.setFontSize(10);
      doc.text(universityInfo?.headerText || '', 105, 27, { align: 'center' });
      doc.text(`Contact: ${universityInfo?.email} | ${universityInfo?.phone}`, 105, 33, { align: 'center' });
      startY = 40;
    }
    
    doc.setLineWidth(0.5);
    doc.line(14, startY - 2, 196, startY - 2);

    doc.setFontSize(14);
    doc.text(`${t('assessmentDossierTitle') || 'Assessment Results'}: ${viewingExam.subject}`, 14, startY + 8);
    doc.setFontSize(10);
    doc.text(`${viewingExam.faculty} - ${viewingExam.program} - Year ${viewingExam.year} Sem ${viewingExam.semester}`, 14, startY + 15);
    
    const headers = [[
      t('candidateId') || 'Student ID', 
      t('firstName') || 'First Name', 
      t('lastName') || 'Last Name', 
      t('score') || 'Score', 
      t('totalMarks') || 'Max Score', 
      t('verdict') || 'Status'
    ]];
    const rows = targetStudents.map(student => {
      const score = tempScores[student.id] || 0;
      const pct = (score / viewingExam.totalMarks) * 100;
      const status = pct >= 50 ? (t('certified') || 'Pass') : (t('failVerdict') || 'Fail');
      return [
        student.studentId,
        student.firstName,
        student.lastName,
        score.toString(),
        viewingExam.totalMarks.toString(),
        status
      ];
    });

    autoTable(doc, {
      startY: startY + 22,
      head: headers,
      body: rows,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [79, 70, 229] }
    });

    const finalY = (doc as any).lastAutoTable.finalY || (startY + 22);
    
    if (universityInfo?.footerImageUrl) {
      try {
        doc.addImage(universityInfo.footerImageUrl, 'JPEG', 14, finalY + 10, 182, 20);
      } catch (e) {
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(universityInfo?.footerText || '', 105, finalY + 15, { align: 'center' });
      }
    } else {
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(universityInfo?.footerText || '', 105, finalY + 15, { align: 'center' });
    }

    doc.save(`Exam_Results_${viewingExam.subject.replace(/\s+/g, '_')}.pdf`);
  };

  const exportTranscriptPDF = () => {
    if (!selectedHistoryStudent || !studentHistoryData) return;
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.setTextColor(30, 64, 175);
    doc.text(universityInfo?.name || "OFFICIAL ACADEMIC TRANSCRIPT", 105, 20, { align: "center" });
    doc.setFontSize(12);
    doc.setTextColor(80, 80, 80);
    doc.text(t('studentTranscriptTitle') || "OFFICIAL ACADEMIC TRANSCRIPT", 105, 28, { align: "center" });
    doc.setLineWidth(0.5);
    doc.setDrawColor(30, 64, 175);
    doc.line(14, 32, 196, 32);
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(`${t('studentName') || 'Student'}: ${selectedHistoryStudent.firstName} ${selectedHistoryStudent.lastName}`, 14, 40);
    doc.text(`${t('studentIdLabel') || 'ID'}: ${selectedHistoryStudent.studentId}`, 14, 46);
    doc.text(`${t('filterProgram') || 'Program'}: ${selectedHistoryStudent.program}`, 14, 52);
    doc.text(`${t('faculty') || 'Faculty'}: ${selectedHistoryStudent.faculty}`, 14, 58);
    doc.text(`${t('dateGenerated') || 'Date'}: ${new Date().toLocaleDateString()}`, 130, 40);
    doc.text(`${t('enrollmentYearLabel') || 'Enrollment Year'}: ${selectedHistoryStudent.enrollmentYear}`, 130, 46);
    doc.setFillColor(240, 240, 240);
    doc.rect(14, 63, 182, 12, 'F');
    doc.setFont("helvetica", "bold");
    doc.text(`${t('cumulativeAvg') || 'Cumulative Average'}: ${studentHistoryData.avg.toFixed(2)}%`, 16, 70);
    doc.text(`${t('creditsEarned') || 'Credits Earned'}: ${studentHistoryData.totalCredits}`, 80, 70);
    doc.text(`${t('successRate') || 'Success Rate'}: ${studentHistoryData.passRate.toFixed(0)}%`, 140, 70);
    doc.setFont("helvetica", "normal");
    const tableBody = studentHistoryData.results.map(r => [
      r.date, 
      r.courseCode, 
      r.subject, 
      `${r.score}/${r.total}`, 
      `${r.percentage.toFixed(1)}%`, 
      r.gp.toFixed(1), 
      r.status === 'PASS' ? (t('certified') || 'PASS') : (t('failVerdict') || 'FAIL')
    ]);
    autoTable(doc, { 
      startY: 80, 
      head: [[
        t('chronology') || 'Date', 
        t('assessmentCode') || 'Code', 
        t('objective') || 'Assessment', 
        t('score') || 'Score', 
        'Pct %', 
        t('gradePoint') || 'GP', 
        t('verdict') || 'Status'
      ]], 
      body: tableBody, 
      theme: 'grid', 
      headStyles: { fillColor: [30, 64, 175] } 
    });
    doc.save(`Transcript_${selectedHistoryStudent.studentId}.pdf`);
  };

  const handleFacImportParse = () => {
    if (!importText.trim()) return;
    const lines = importText.split(/\r\n|\n/);
    const results = lines.map(line => {
      if (!line.trim() || line.toLowerCase().startsWith('subject,date')) return null;
      const parts = line.split(/[,\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 5) return { valid: false, raw: line, message: 'Invalid format' };
      const [subject, date, dur, marks, facName, progName, yr, sem] = parts;
      const facMatch = faculties.find(f => f.name.toLowerCase() === (facName || '').toLowerCase());
      if (!facMatch) return { valid: false, raw: line, message: `Faculty "${facName}" not in registry` };
      return {
        valid: true,
        data: { 
          subject, 
          date, 
          durationMinutes: parseInt(dur)||60, 
          totalMarks: parseInt(marks)||100, 
          faculty: facMatch.name, 
          program: progName || 'General', 
          year: parseInt(yr)||1, 
          semester: parseInt(sem)||1, 
          instructorId: instructors[0]?.id || '' 
        },
        raw: line
      };
    }).filter(Boolean) as any[];
    setParsedExams(results);
    setImportStep('preview');
  };

  const confirmImport = () => {
    parsedExams.filter(p => p.valid).forEach(p => {
      addExam({ ...p.data, id: crypto.randomUUID() } as Exam);
    });
    setIsImportModalOpen(false);
    setImportText('');
    setParsedExams([]);
    setImportStep('input');
  };

  const handleResultImportParse = () => {
    if (!resultImportText.trim() || !viewingExam) return;
    const lines = resultImportText.split(/\r\n|\n/);
    const results = lines.map(line => {
      if (!line.trim() || line.toLowerCase().startsWith('student id') || line.toLowerCase().startsWith('studentid')) return null;
      const parts = line.split(/[,\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 2) return { valid: false, studentId: line, score: 0, message: 'Invalid format' };
      const [sid, scoreStr] = parts;
      const score = Math.min(parseInt(scoreStr) || 0, viewingExam.totalMarks);
      const studentMatch = students.find(s => s.studentId.toLowerCase() === sid.toLowerCase());
      if (!studentMatch) return { valid: false, studentId: sid, score, message: 'ID not found' };
      return { valid: true, studentId: studentMatch.id, studentName: `${studentMatch.firstName} ${studentMatch.lastName}`, score };
    }).filter(Boolean) as any[];
    setParsedResultImports(results);
    setResultImportStep('preview');
  };

  const confirmResultImport = () => {
    if (!viewingExam) return;
    const newScores = { ...tempScores };
    parsedResultImports.filter(p => p.valid).forEach(p => { newScores[p.studentId] = p.score; });
    setTempScores(newScores);
    setIsResultImportOpen(false);
    setResultImportStep('input');
    setResultImportText('');
  };

  return (
    <div className={`space-y-6 pb-20 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div className="flex items-center gap-4">
           <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl shadow-inner shrink-0">
             <ClipboardList size={32} />
           </div>
           <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                {t('assessmentRegistry') || "Assessments Registry"}
              </h2>
              <p className="text-sm text-gray-500 font-medium italic">
                {t('assessmentRegistrySub') || "Schedule evaluations and record institutional performance"}
              </p>
           </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full xl:w-auto">
          {/* Quick Action Ribbon */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-gray-50 dark:bg-slate-900/50 p-1.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-inner w-full sm:w-auto">
             <button 
               onClick={() => setIsStudentHistoryModalOpen(true)} 
               className="flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400 hover:bg-white dark:hover:bg-slate-800 transition-all group"
             >
               <History size={16} />
               <span>{t('transcriptHistory') || "Transcript history"}</span>
             </button>
             
             <div className="hidden sm:block w-px h-8 bg-gray-200 dark:bg-slate-700 mx-1"></div>
             <div className="sm:hidden h-px w-full bg-gray-200 dark:bg-slate-700 my-1"></div>
             
             <button 
               onClick={() => { setImportStep('input'); setIsImportModalOpen(true); }} 
               className="flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 hover:bg-white dark:hover:bg-slate-800 transition-all group"
             >
               <TableProperties size={16} />
               <span>{t('bulkSyncAssessments') || "Bulk sync"}</span>
             </button>
             
             <div className="hidden sm:block w-px h-8 bg-gray-200 dark:bg-slate-700 mx-1"></div>
             <div className="sm:hidden h-px w-full bg-gray-200 dark:bg-slate-700 my-1"></div>
             
             <div className="relative">
                <button 
                  onClick={() => setIsExportMenuOpen(!isExportMenuOpen)} 
                  className="flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-slate-800 transition-all"
                >
                  <Download size={16} />
                  <span>{t('registryExport') || "Export"}</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {isExportMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setIsExportMenuOpen(false)}></div>
                      <div className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-3 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-20 border border-gray-100 dark:border-slate-700 p-2 overflow-hidden`}>
                        <button 
                          onClick={handleExportCSV} 
                          className="w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors group"
                        >
                          <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform">
                            <FileSpreadsheet size={16}/>
                          </div>
                          <div className="flex flex-col">
                            <span className="font-black text-xs">{t('registryCsv') || "CSV Export"}</span>
                            <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('excelCompatible') || "Excel Compatible"}</span>
                          </div>
                        </button>
                        <button 
                          onClick={handleExportPDF} 
                          className="w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors group"
                        >
                          <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-lg group-hover:scale-110 transition-transform">
                            <FileBadge size={16}/>
                          </div>
                          <div className="flex flex-col">
                            <span className="font-black text-xs">{t('registryPdf') || "PDF Schedule"}</span>
                            <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('officialAuditLog') || "Official Audit Log"}</span>
                          </div>
                        </button>
                      </div>
                    </>
                )}
             </div>
          </div>

          {/* Search Box */}
          <div className="relative group w-full sm:w-64 transition-all duration-300">
             <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors`} size={18} />
             <input 
               type="text" 
               placeholder={t('searchAssessments') || "Search assessments..."} 
               className={`w-full ${isRTL ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3 rounded-2xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold outline-none transition-all shadow-sm focus:ring-2 focus:ring-indigo-500/20`} 
               value={searchTerm} 
               onChange={e => setSearchTerm(e.target.value)} 
             />
          </div>

          {/* Add Assessment Button */}
          <Button 
            onClick={handleOpenAdd} 
            className="h-12 px-7 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest transition-all active:scale-95 shrink-0 shadow-lg shadow-indigo-600/20 flex items-center gap-2"
          >
            <Plus size={18} />
            <span>{t('scheduleAssessment') || "Schedule Assessment"}</span>
          </Button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
            <thead className="bg-gray-50/50 dark:bg-slate-700/30 text-gray-500 font-bold text-[10px] uppercase tracking-[0.2em]">
              <tr>
                <th className="px-8 py-5">{t('objective') || "Objective"}</th>
                <th className="px-6 py-5 text-center">{t('academicDomain') || "Academic Domain"}</th>
                <th className="px-6 py-5 text-center">{t('chronology') || "Chronology"}</th>
                <th className={`px-6 py-5 ${isRTL ? 'text-left pl-10' : 'text-right pr-10'}`}>{t('administrative') || "Administrative"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
              {filteredExams.length > 0 ? (
                filteredExams.map(exam => (
                  <tr 
                    key={exam.id} 
                    className="hover:bg-gray-50 dark:hover:bg-slate-700/20 group transition-colors cursor-pointer" 
                    onClick={() => handleOpenDetail(exam)}
                  >
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-xl shrink-0">
                          <ClipboardList size={18} />
                        </div>
                        <div>
                          <span className="font-black text-gray-900 dark:text-white text-sm">{exam.subject}</span>
                          <p className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-tighter mt-0.5">
                            UID: {exam.id.slice(0, 8)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-1 rounded-lg">
                          {exam.faculty}
                        </span>
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">
                          {exam.program} (Y{exam.year} S{exam.semester})
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <div className="flex items-center gap-2 text-[10px] font-black text-gray-700 dark:text-gray-300">
                          <Calendar size={12} className="text-indigo-500" /> {exam.date}
                        </div>
                        <span className="text-[9px] font-black uppercase text-gray-400 flex items-center gap-1">
                          <Clock size={10} /> 
                          {exam.durationMinutes >= 60 && exam.durationMinutes % 60 === 0 
                            ? `${exam.durationMinutes / 60} ${t('hoursUnit') || 'h'}` 
                            : `${exam.durationMinutes} ${t('minutesUnit') || 'min'}`}
                        </span>
                      </div>
                    </td>
                    <td className={`px-6 py-5 ${isRTL ? 'text-left pl-6' : 'text-right pr-6'}`} onClick={e => e.stopPropagation()}>
                      <div className={`flex ${isRTL ? 'justify-start' : 'justify-end'} gap-1 opacity-0 group-hover:opacity-100 transition-opacity`}>
                        <button 
                          onClick={() => handleOpenDetail(exam)} 
                          title={t('viewDossier') || "View Dossier"}
                          className="p-2.5 text-gray-400 hover:text-indigo-600 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all"
                        >
                          <Eye size={18}/>
                        </button>
                        <button 
                          onClick={() => { 
                            setEditingExam(exam); 
                            setFormData(exam); 
                            setDurationUnit((exam.durationMinutes > 0 && exam.durationMinutes % 60 === 0) ? 'hour' : 'min'); 
                            setIsModalOpen(true); 
                          }} 
                          title={t('editAssessment') || "Edit Assessment"}
                          className="p-2.5 text-gray-400 hover:text-blue-600 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all"
                        >
                          <Pencil size={18}/>
                        </button>
                        <button 
                          onClick={() => handleDeleteRequest(exam.id, exam.subject, 'Exam')} 
                          title={t('deleteAssessment') || "Delete Assessment"}
                          className="p-2.5 text-gray-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all"
                        >
                          <Trash2 size={18}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-20 text-center text-gray-400">
                    <ClipboardList size={40} className="mx-auto text-gray-300 dark:text-slate-600 mb-2" />
                    <p className="text-sm font-bold uppercase tracking-wider">{t('noMatchingAssessments') || "No assessments found."}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: ASSESSMENT DOSSIER & RESULTS MANAGEMENT */}
      <Modal 
        isOpen={!!viewingExam} 
        onClose={() => setViewingExam(null)} 
        title={t('assessmentDossierTitle') || "Assessment Dossier & Results Management"} 
        size="4xl"
      >
        {viewingExam && assessmentStats && (
          <div className={`space-y-8 animate-in fade-in zoom-in-95 duration-300 p-2 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
             {/* Header Card */}
             <div className="bg-gradient-to-br from-indigo-700 to-blue-800 p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="relative z-10 flex-1">
                  <h3 className="text-3xl font-black tracking-tighter leading-tight mb-2">{viewingExam.subject}</h3>
                  <p className="text-sm font-bold text-indigo-100 opacity-90">
                    {viewingExam.faculty} • {viewingExam.program} • Y{viewingExam.year}S{viewingExam.semester}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 min-w-[320px] relative z-10">
                   <div className="bg-white/10 backdrop-blur-md p-4 rounded-3xl text-center">
                     <p className="text-[10px] font-black uppercase opacity-60 mb-1">{t('meanScore') || "Mean Score"}</p>
                     <p className="text-2xl font-black">{assessmentStats.avg.toFixed(1)}</p>
                   </div>
                   <div className="bg-white/10 backdrop-blur-md p-4 rounded-3xl text-center">
                     <p className="text-[10px] font-black uppercase opacity-60 mb-1">{t('peakPerf') || "Peak Perf."}</p>
                     <p className="text-2xl font-black text-amber-300">{assessmentStats.highest}</p>
                   </div>
                   <div className={`p-4 rounded-3xl text-center ${assessmentStats.passRate >= 75 ? 'bg-emerald-500/30' : 'bg-rose-500/30'}`}>
                     <p className="text-[10px] font-black uppercase opacity-60 mb-1">{t('passRate') || "Pass Rate"}</p>
                     <p className="text-2xl font-black">{assessmentStats.passRate.toFixed(0)}%</p>
                   </div>
                </div>
             </div>

             {/* Candidate Roster Management */}
             <div className="flex-1 space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 px-2">
                   <div>
                      <h4 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-widest">
                        {t('enrolledCandidates') || "Enrolled Candidates"} ({targetStudents.length})
                      </h4>
                      <p className="text-[10px] font-bold text-gray-400">
                        {t('modifyScoresSub') || "Modify scores or bulk sync from institutional files"}
                      </p>
                   </div>

                   <div className="flex items-center gap-3">
                      <div className="relative">
                         <button 
                           onClick={() => setIsResultExportMenuOpen(!isResultExportMenuOpen)} 
                           className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 hover:bg-emerald-100 transition-all shadow-sm"
                         >
                            <Download size={16} /> 
                            <span>{t('registryExport') || "Export"}</span>
                            <ChevronDown size={14} className={`transition-transform duration-200 ${isResultExportMenuOpen ? 'rotate-180' : ''}`} />
                         </button>
                         {isResultExportMenuOpen && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setIsResultExportMenuOpen(false)}></div>
                              <div className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-20 border border-gray-100 dark:border-slate-700 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-200`}>
                                 <button 
                                   onClick={() => { handleExportResultsCSV(); setIsResultExportMenuOpen(false); }} 
                                   className="w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors group"
                                 >
                                    <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform">
                                      <FileText size={18}/>
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="font-black text-xs">{t('registryCsv') || "Excel / CSV"}</span>
                                      <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('excelCompatible') || "Spreadsheet format"}</span>
                                    </div>
                                 </button>
                                 <button 
                                   onClick={() => { handleExportResultsPDF(); setIsResultExportMenuOpen(false); }} 
                                   className="w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors group"
                                 >
                                    <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-lg group-hover:scale-110 transition-transform">
                                      <FileBadge size={18}/>
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="font-black text-xs">{t('registryPdf') || "A4 PDF Report"}</span>
                                      <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('officialAuditLog') || "Printable audit log"}</span>
                                    </div>
                                 </button>
                              </div>
                            </>
                         )}
                      </div>

                      <button 
                        onClick={() => { setResultImportStep('input'); setIsResultImportOpen(true); }} 
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-blue-50 dark:bg-blue-900/30 text-blue-600 hover:bg-blue-100 transition-all shadow-sm"
                      >
                         <FileSpreadsheet size={16} /> 
                         <span>{t('bulkSyncScores') || "Bulk Sync Scores"}</span>
                      </button>
                   </div>
                </div>

                {/* Search candidate filter */}
                <div className="relative">
                  <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400`} size={16} />
                  <input
                    type="text"
                    placeholder={t('searchStudents') || "Filter enrolled candidates by name or ID..."}
                    className={`w-full ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold outline-none focus:ring-2 focus:ring-indigo-500/20`}
                    value={innerStudentSearch}
                    onChange={(e) => setInnerStudentSearch(e.target.value)}
                  />
                </div>

                <div className="max-h-[360px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-gray-50/50 dark:bg-slate-900/50 shadow-inner">
                   <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                      <thead className="bg-white dark:bg-slate-800 border-b sticky top-0 z-10 shadow-sm">
                         <tr>
                           <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('candidateIdentity') || "Student Identity"}</th>
                           <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest text-center">{t('scoreMatrix') || "Score Matrix"}</th>
                           <th className={`px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('verdict') || "Verdict"}</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                         {targetStudents.map(student => {
                            const score = tempScores[student.id] || 0;
                            const pct = (score / viewingExam.totalMarks) * 100;
                            return (
                               <tr key={student.id} className="hover:bg-white dark:hover:bg-slate-800/50 transition-colors">
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-[10px] shrink-0">
                                        {student.firstName[0]}
                                      </div>
                                      <div>
                                        <p className="text-xs font-black text-gray-900 dark:text-white leading-none">{student.firstName} {student.lastName}</p>
                                        <p className="text-[9px] font-mono font-bold text-gray-400 mt-1">{student.studentId}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex items-center justify-center gap-3">
                                      <input 
                                        type="number" 
                                        min="0" 
                                        max={viewingExam.totalMarks} 
                                        className="w-20 text-center py-2 rounded-xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-black shadow-inner outline-none focus:ring-2 focus:ring-indigo-500/20" 
                                        value={score} 
                                        onChange={e => setTempScores({...tempScores, [student.id]: Math.min(parseInt(e.target.value)||0, viewingExam.totalMarks)})} 
                                      />
                                      <span className="text-[10px] font-black text-gray-400">/ {viewingExam.totalMarks}</span>
                                    </div>
                                  </td>
                                  <td className={`px-6 py-4 ${isRTL ? 'text-left' : 'text-right'}`}>
                                    <span className={`inline-block px-3 py-1 rounded-full text-[9px] font-black uppercase ${pct >= 50 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30' : 'bg-rose-50 text-rose-600 dark:bg-rose-900/30'}`}>
                                      {pct >= 50 ? (t('certified') || "Certified") : (t('failVerdict') || "Fail")}
                                    </span>
                                  </td>
                               </tr>
                            );
                         })}
                      </tbody>
                   </table>
                </div>
             </div>

             <div className="pt-6 border-t dark:border-slate-700 flex justify-end gap-3">
                <Button 
                  variant="ghost" 
                  onClick={() => setViewingExam(null)} 
                  className="rounded-xl px-8 h-12 text-[10px] font-black uppercase text-gray-400"
                >
                  {t('cancelAudit') || "Cancel"}
                </Button>
                <Button 
                  onClick={saveResults} 
                  disabled={isSavingResults} 
                  className="h-12 px-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest flex items-center gap-3 shadow-lg shadow-indigo-600/20"
                >
                  {isSavingResults ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                  <span>{t('saveScoreLedger') || "Save Score Ledger"}</span>
                </Button>
             </div>
          </div>
        )}
      </Modal>

      {/* MODAL 2: BULK RESULT IMPORT MODAL */}
      <Modal 
        isOpen={isResultImportOpen} 
        onClose={() => setIsResultImportOpen(false)} 
        title={t('massResultsSyncTitle') || "Mass Results Synchronization"} 
        size="xl"
      >
          <div className={`space-y-6 animate-in duration-500 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
             {resultImportStep === 'input' ? (
                <div className="space-y-8">
                   <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-blue-50 dark:bg-blue-900/10 p-8 rounded-[2.5rem] border border-blue-100 dark:border-blue-900/30 flex flex-col justify-between relative overflow-hidden shadow-inner">
                         <div className="z-10">
                            <div className="flex items-center gap-3 mb-4">
                              <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm text-blue-600">
                                <FileSpreadsheet size={32} />
                              </div>
                              <h4 className="text-[10px] font-black text-blue-700 dark:text-blue-400 uppercase tracking-widest">
                                {t('scoreMatrixProtocol') || "Score Matrix Protocol"}
                              </h4>
                            </div>
                            <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed font-medium mb-6">
                              {t('scoreFormatHelp') || "Format: StudentID, Score"}
                            </p>
                         </div>
                         <button 
                           onClick={() => { 
                             const h = "StudentID,Score\nUNI-2023-1234,85\nUNI-2023-5678,92"; 
                             const blob = new Blob([h], {type:'text/csv'}); 
                             const l = document.createElement('a'); 
                             l.href = URL.createObjectURL(blob); 
                             l.download = 'scores_template.csv'; 
                             l.click(); 
                           }} 
                           className="z-10 inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-600/20 transition-all group active:scale-95"
                         >
                           <FileDown size={20} className="group-hover:translate-y-0.5 transition-transform" /> 
                           <span>{t('downloadTemplate') || "Download Template"}</span>
                         </button>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2.5rem] border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center group hover:border-blue-400 transition-all cursor-pointer relative overflow-hidden">
                         <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl shadow-sm mb-4 group-hover:scale-110 transition-transform">
                           <Upload size={48} className="text-blue-500" />
                         </div>
                         <p className="text-[11px] text-gray-400 font-black uppercase tracking-widest mb-6">
                           {t('dropScoresFile') || "Drop scores file or browse disk"}
                         </p>
                         <label className="cursor-pointer relative z-10">
                           <span className="bg-white dark:bg-slate-800 px-10 py-3.5 rounded-2xl border-2 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest hover:shadow-2xl hover:border-blue-50 transition-all shadow-sm">
                             {t('selectScoresFile') || "Select CSV File"}
                           </span>
                           <input 
                             type="file" 
                             accept=".csv" 
                             className="hidden" 
                             onChange={(e) => { 
                               const f = e.target.files?.[0]; 
                               if(f){ 
                                 const r = new FileReader(); 
                                 r.onload=(ev)=>setResultImportText(ev.target?.result as string); 
                                 r.readAsText(f); 
                               } 
                             }} 
                           />
                         </label>
                      </div>
                   </div>
                   <textarea 
                     className="w-full h-56 p-6 text-xs font-mono border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-white dark:bg-slate-950 shadow-inner outline-none focus:ring-8 focus:ring-blue-500/5 transition-all" 
                     placeholder="UNI-2023-1234, 85&#10;UNI-2023-5678, 92" 
                     value={resultImportText} 
                     onChange={e => setResultImportText(e.target.value)} 
                   />
                   <div className="flex justify-between items-center pt-6 border-t dark:border-slate-700">
                      <button 
                        onClick={() => setResultImportText('')} 
                        type="button" 
                        className="text-rose-600 font-black uppercase text-[10px] tracking-widest hover:underline group flex items-center gap-2"
                      >
                        <Trash2 size={16} className="group-hover:rotate-12 transition-transform" /> 
                        <span>{t('clearScoreMatrix') || "Clear Matrix"}</span>
                      </button>
                      <Button 
                        onClick={handleResultImportParse} 
                        type="button" 
                        disabled={!resultImportText.trim()} 
                        className="h-14 px-12 rounded-2xl bg-blue-600 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-blue-500/30 transition-all active:scale-95 flex items-center gap-3"
                      >
                        <ShieldCheck size={24} /> 
                        <span>{t('auditScoreBoard') || "Audit Score Board"}</span>
                      </Button>
                   </div>
                </div>
             ) : (
                <div className="space-y-6">
                   <div className="max-h-[400px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-gray-50/30 dark:bg-slate-900/30 shadow-inner">
                      <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                         <thead className="bg-white dark:bg-slate-800 border-b sticky top-0 shadow-sm">
                            <tr>
                               <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('candidateId') || "Candidate ID"}</th>
                               <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('candidateName') || "Candidate Name"}</th>
                               <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('score') || "Score"}</th>
                               <th className={`px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('auditStatus') || "Audit Status"}</th>
                            </tr>
                         </thead>
                         <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                            {parsedResultImports.map((p, i) => (
                               <tr key={i} className={p.valid ? 'hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10' : 'bg-rose-50/50 dark:bg-rose-900/10'}>
                                  <td className="px-6 py-4 font-mono text-xs font-bold text-gray-500">{p.studentId}</td>
                                  <td className="px-6 py-4 text-xs font-black text-gray-900 dark:text-white">{p.studentName || '-'}</td>
                                  <td className="px-6 py-4 text-xs font-bold text-gray-900 dark:text-white">{p.valid ? p.score : '-'}</td>
                                  <td className={`px-6 py-4 ${isRTL ? 'text-left' : 'text-right'}`}>
                                     {p.valid ? (
                                       <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 rounded-full uppercase tracking-widest">
                                         {t('verified') || "Verified"}
                                       </span>
                                     ) : (
                                       <span className="text-[10px] font-black text-rose-600 bg-rose-50 dark:bg-rose-900/30 px-3 py-1 rounded-full uppercase tracking-widest">
                                         {p.message}
                                       </span>
                                     )}
                                  </td>
                               </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>
                   <div className="flex justify-between items-center pt-6 border-t dark:border-slate-700">
                      <Button 
                        variant="ghost" 
                        type="button" 
                        onClick={() => setResultImportStep('input')} 
                        className="rounded-xl px-8 h-12 text-[10px] font-black uppercase text-gray-400"
                      >
                        {t('backToEditor') || "Back to Editor"}
                      </Button>
                      <Button 
                        onClick={confirmResultImport} 
                        type="button" 
                        disabled={parsedResultImports.filter(p => p.valid).length === 0} 
                        className="h-14 px-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-3"
                      >
                        <Zap size={24} /> 
                        <span>{t('commitVerifiedScores') || "Commit Verified Scores"} ({parsedResultImports.filter(p => p.valid).length})</span>
                      </Button>
                   </div>
                </div>
             )}
          </div>
      </Modal>

      {/* MODAL 3: BULK ASSESSMENT SCHEDULE IMPORT MODAL */}
      <Modal 
        isOpen={isImportModalOpen} 
        onClose={() => setIsImportModalOpen(false)} 
        title={t('institutionalAssessmentSync') || "Institutional Assessment Synchronization"} 
        size="xl"
      >
        <div className={`space-y-6 animate-in duration-500 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
          {importStep === 'input' ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-indigo-50 dark:bg-indigo-900/10 p-8 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-900/30 flex flex-col justify-between relative overflow-hidden shadow-inner">
                  <div className="z-10">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm text-indigo-600">
                        <FileSpreadsheet size={32} />
                      </div>
                      <h4 className="text-[10px] font-black text-indigo-700 dark:text-indigo-400 uppercase tracking-widest">
                        {t('examMatrixProtocol') || "Assessment Schedule Protocol"}
                      </h4>
                    </div>
                    <p className="text-sm text-indigo-800 dark:text-indigo-200 leading-relaxed font-medium mb-6">
                      {t('examImportFormat') || "Format: Subject, Date, Duration(min), Marks, Faculty, Program, Year, Semester"}
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      const sampleFac = faculties[0]?.name || "Faculty of Computing";
                      const sampleProg = faculties[0]?.programs[0]?.name || "Computer Science";
                      const h = `Subject,Date,DurationMinutes,TotalMarks,Faculty,Program,Year,Semester\nData Structures Final,2026-06-15,120,100,${sampleFac},${sampleProg},2,1\nAlgorithms Midterm,2026-06-18,90,100,${sampleFac},${sampleProg},2,1`;
                      const blob = new Blob([h], { type: 'text/csv' });
                      const l = document.createElement('a');
                      l.href = URL.createObjectURL(blob);
                      l.download = 'assessment_schedule_template.csv';
                      l.click();
                    }}
                    className="z-10 inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-600/20 transition-all group active:scale-95"
                  >
                    <FileDown size={20} className="group-hover:translate-y-0.5 transition-transform" />
                    <span>{t('downloadTemplate') || "Download Template"}</span>
                  </button>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2.5rem] border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center group hover:border-indigo-400 transition-all cursor-pointer relative overflow-hidden">
                  <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl shadow-sm mb-4 group-hover:scale-110 transition-transform">
                    <Upload size={48} className="text-indigo-500" />
                  </div>
                  <p className="text-[11px] text-gray-400 font-black uppercase tracking-widest mb-6">
                    {t('dropExamFile') || "Drop schedule file or browse disk"}
                  </p>
                  <label className="cursor-pointer relative z-10">
                    <span className="bg-white dark:bg-slate-800 px-10 py-3.5 rounded-2xl border-2 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest hover:shadow-2xl hover:border-indigo-50 transition-all shadow-sm">
                      {t('selectCsvFile') || "Select CSV File"}
                    </span>
                    <input 
                      type="file" 
                      accept=".csv" 
                      className="hidden" 
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const r = new FileReader();
                          r.onload = (ev) => setImportText(ev.target?.result as string);
                          r.readAsText(f);
                        }
                      }} 
                    />
                  </label>
                </div>
              </div>
              <textarea 
                className="w-full h-56 p-6 text-xs font-mono border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-white dark:bg-slate-950 shadow-inner outline-none focus:ring-8 focus:ring-indigo-500/5 transition-all" 
                placeholder={`Subject, Date, DurationMinutes, TotalMarks, Faculty, Program, Year, Semester\nDatabase Systems, 2026-06-20, 120, 100, ${faculties[0]?.name || 'Computing'}, Computer Science, 2, 2`}
                value={importText} 
                onChange={e => setImportText(e.target.value)} 
              />
              <div className="flex justify-between items-center pt-6 border-t dark:border-slate-700">
                <button 
                  onClick={() => setImportText('')} 
                  type="button" 
                  className="text-rose-600 font-black uppercase text-[10px] tracking-widest hover:underline group flex items-center gap-2"
                >
                  <Trash2 size={16} className="group-hover:rotate-12 transition-transform" />
                  <span>{t('clearMatrix') || "Clear Matrix"}</span>
                </button>
                <Button 
                  onClick={handleFacImportParse} 
                  type="button" 
                  disabled={!importText.trim()} 
                  className="h-14 px-12 rounded-2xl bg-indigo-600 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-indigo-500/30 transition-all active:scale-95 flex items-center gap-3"
                >
                  <ShieldCheck size={24} />
                  <span>{t('auditScoreBoard') || "Audit Schedule Board"}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="max-h-[400px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-gray-50/30 dark:bg-slate-900/30 shadow-inner">
                <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                  <thead className="bg-white dark:bg-slate-800 border-b sticky top-0 shadow-sm">
                    <tr>
                      <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('objective') || "Subject"}</th>
                      <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('chronology') || "Date & Duration"}</th>
                      <th className="px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('academicDomain') || "Domain"}</th>
                      <th className={`px-6 py-4 text-[9px] font-black text-gray-400 uppercase tracking-widest ${isRTL ? 'text-left' : 'text-right'}`}>{t('auditStatus') || "Audit Status"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {parsedExams.map((p, i) => (
                      <tr key={i} className={p.valid ? 'hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10' : 'bg-rose-50/50 dark:bg-rose-900/10'}>
                        <td className="px-6 py-4 text-xs font-black text-gray-900 dark:text-white">{p.data?.subject || p.raw}</td>
                        <td className="px-6 py-4 text-xs font-bold text-gray-600 dark:text-gray-300">{p.data ? `${p.data.date} (${p.data.durationMinutes} min)` : '-'}</td>
                        <td className="px-6 py-4 text-xs font-bold text-gray-600 dark:text-gray-300">{p.data ? `${p.data.faculty} - ${p.data.program}` : '-'}</td>
                        <td className={`px-6 py-4 ${isRTL ? 'text-left' : 'text-right'}`}>
                          {p.valid ? (
                            <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 rounded-full uppercase tracking-widest">
                              {t('verified') || "Verified"}
                            </span>
                          ) : (
                            <span className="text-[10px] font-black text-rose-600 bg-rose-50 dark:bg-rose-900/30 px-3 py-1 rounded-full uppercase tracking-widest">
                              {p.message}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-between items-center pt-6 border-t dark:border-slate-700">
                <Button 
                  variant="ghost" 
                  type="button" 
                  onClick={() => setImportStep('input')} 
                  className="rounded-xl px-8 h-12 text-[10px] font-black uppercase text-gray-400"
                >
                  {t('backToEditor') || "Back to Editor"}
                </Button>
                <Button 
                  onClick={confirmImport} 
                  type="button" 
                  disabled={parsedExams.filter(p => p.valid).length === 0} 
                  className="h-14 px-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-3"
                >
                  <Zap size={24} />
                  <span>{t('commitVerifiedAssessments') || "Commit Verified Assessments"} ({parsedExams.filter(p => p.valid).length})</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* MODAL 4: STUDENT TRANSCRIPT & ACADEMIC HISTORY MODAL */}
      <Modal 
        isOpen={isStudentHistoryModalOpen} 
        onClose={() => setIsStudentHistoryModalOpen(false)} 
        title={t('studentTranscriptTitle') || "Official Academic Transcript & Assessment Dossier"} 
        size="4xl"
      >
        <div className={`space-y-6 animate-in duration-300 p-2 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
          {/* Student Selector */}
          <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-3xl border border-gray-100 dark:border-slate-700 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="p-3 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-2xl shrink-0">
                <GraduationCap size={24} />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                  {t('chooseCandidate') || "Select Student Candidate"}
                </h4>
                <p className="text-[10px] font-semibold text-gray-400">
                  {t('selectStudentTranscriptPrompt') || "Choose a student to view transcript history and generate certified reports"}
                </p>
              </div>
            </div>
            <div className="w-full md:w-80">
              <select
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold outline-none focus:ring-2 focus:ring-amber-500/20 shadow-sm text-gray-900 dark:text-white"
                value={selectedHistoryStudentId}
                onChange={(e) => setSelectedHistoryStudentId(e.target.value)}
              >
                <option value="">{t('selectStudentTranscriptPrompt') || "-- Select Candidate --"}</option>
                {students.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.studentId}) - {s.program}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedHistoryStudent && studentHistoryData ? (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Dossier Banner & Metrics */}
              <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white p-7 rounded-[2.5rem] shadow-xl relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="relative z-10">
                  <div className="inline-block px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-amber-500/20 text-amber-300 border border-amber-500/30 mb-2">
                    {selectedHistoryStudent.status || "Active Candidate"}
                  </div>
                  <h3 className="text-2xl font-black tracking-tight">
                    {selectedHistoryStudent.firstName} {selectedHistoryStudent.lastName}
                  </h3>
                  <p className="text-xs font-mono text-gray-300 mt-1">
                    {selectedHistoryStudent.studentId} • {selectedHistoryStudent.faculty} • {selectedHistoryStudent.program} (Y{selectedHistoryStudent.year}S{selectedHistoryStudent.semester})
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 w-full lg:w-auto relative z-10">
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl text-center min-w-[90px]">
                    <p className="text-[9px] font-black uppercase opacity-60 mb-1">{t('cumulativeAvg') || "Average"}</p>
                    <p className="text-xl font-black text-amber-300">{studentHistoryData.avg.toFixed(1)}%</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl text-center min-w-[90px]">
                    <p className="text-[9px] font-black uppercase opacity-60 mb-1">{t('creditsEarned') || "Credits"}</p>
                    <p className="text-xl font-black text-emerald-300">{studentHistoryData.totalCredits}</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl text-center min-w-[90px]">
                    <p className="text-[9px] font-black uppercase opacity-60 mb-1">{t('successRate') || "Success"}</p>
                    <p className="text-xl font-black text-indigo-300">{studentHistoryData.passRate.toFixed(0)}%</p>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex justify-between items-center px-1">
                <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">
                  {t('assessmentChronology') || "Assessment History"} ({studentHistoryData.results.length})
                </h4>
                <Button
                  onClick={exportTranscriptPDF}
                  className="h-11 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-amber-600/20 active:scale-95 transition-all flex items-center gap-2"
                >
                  <FileBadge size={16} />
                  <span>{t('officialTranscriptPdf') || "Official Transcript PDF"}</span>
                </Button>
              </div>

              {/* Results Table */}
              <div className="max-h-[360px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2rem] bg-gray-50/30 dark:bg-slate-900/30 shadow-inner">
                {studentHistoryData.results.length > 0 ? (
                  <table className={`w-full ${isRTL ? 'text-right' : 'text-left'}`}>
                    <thead className="bg-white dark:bg-slate-800 border-b sticky top-0 shadow-sm text-gray-400 font-black text-[9px] uppercase tracking-widest">
                      <tr>
                        <th className="px-6 py-4">{t('chronology') || "Date"}</th>
                        <th className="px-6 py-4">{t('assessmentCode') || "Code"}</th>
                        <th className="px-6 py-4">{t('objective') || "Assessment Subject"}</th>
                        <th className="px-6 py-4 text-center">{t('score') || "Score"}</th>
                        <th className="px-6 py-4 text-center">Pct %</th>
                        <th className="px-6 py-4 text-center">{t('gradePoint') || "GP"}</th>
                        <th className={`px-6 py-4 ${isRTL ? 'text-left' : 'text-right'}`}>{t('verdict') || "Verdict"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {studentHistoryData.results.map((res, i) => (
                        <tr key={res.id || i} className="hover:bg-white dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-6 py-3.5 text-xs font-mono font-bold text-gray-500">{res.date}</td>
                          <td className="px-6 py-3.5 text-xs font-mono font-black text-indigo-600 dark:text-indigo-400">{res.courseCode}</td>
                          <td className="px-6 py-3.5 text-xs font-black text-gray-900 dark:text-white">{res.subject}</td>
                          <td className="px-6 py-3.5 text-xs font-bold text-center text-gray-700 dark:text-gray-300">{res.score} / {res.total}</td>
                          <td className="px-6 py-3.5 text-xs font-bold text-center text-gray-700 dark:text-gray-300">{res.percentage.toFixed(1)}%</td>
                          <td className="px-6 py-3.5 text-xs font-mono font-bold text-center text-amber-600 dark:text-amber-400">{res.gp.toFixed(1)}</td>
                          <td className={`px-6 py-3.5 ${isRTL ? 'text-left' : 'text-right'}`}>
                            <span className={`inline-block px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                              res.status === 'PASS' 
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30' 
                                : 'bg-rose-50 text-rose-600 dark:bg-rose-900/30'
                            }`}>
                              {res.status === 'PASS' ? (t('certified') || 'PASS') : (t('failVerdict') || 'FAIL')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-16 text-center text-gray-400 space-y-2">
                    <AlertCircle size={36} className="mx-auto text-gray-300 dark:text-slate-600" />
                    <p className="text-xs font-bold uppercase tracking-wider">
                      {t('noExamRecordsFound') || "No exam records found for this student."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-gray-400 space-y-3 bg-gray-50/50 dark:bg-slate-900/30 rounded-3xl border border-dashed border-gray-200 dark:border-slate-800">
              <User size={48} className="mx-auto text-gray-300 dark:text-slate-600" />
              <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
                {t('selectStudentTranscriptPrompt') || "Select a candidate above to view their academic transcript and assessment records"}
              </p>
            </div>
          )}

          <div className="pt-4 border-t dark:border-slate-700 flex justify-end">
            <Button
              variant="ghost"
              onClick={() => setIsStudentHistoryModalOpen(false)}
              className="rounded-xl px-8 h-12 text-[10px] font-black uppercase text-gray-400"
            >
              {t('abortAssessment') || "Close"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL 5: SCHEDULE / MODIFY ASSESSMENT MODAL */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingExam ? (t('modifyAssessment') || "Modify Assessment") : (t('scheduleAssessment') || "Schedule Assessment")}
      >
        <form onSubmit={handleSubmit} className={`space-y-6 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
          <Input 
            label={t('assessmentTitle') || "Assessment Title"} 
            required 
            value={formData.subject} 
            onChange={e => setFormData({...formData, subject: e.target.value})} 
          />
          
          <div className="grid grid-cols-2 gap-4">
             <Input 
               label={t('scheduledDate') || "Scheduled Date"} 
               type="date" 
               required 
               value={formData.date} 
               onChange={e => setFormData({...formData, date: e.target.value})} 
             />
             <Input 
               label={t('totalMarks') || "Total Marks"} 
               type="number" 
               required 
               value={formData.totalMarks === undefined ? '' : formData.totalMarks} 
               onChange={e => setFormData({...formData, totalMarks: e.target.value ? parseInt(e.target.value) : 0})} 
             />
          </div>
          
          <div className="space-y-1.5">
             <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
               {t('assessmentDuration') || "Assessment Duration"}
             </label>
             <div className="flex gap-3">
                <input 
                   type="number" 
                   required 
                   className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-slate-700 text-gray-900 dark:text-white sm:text-sm"
                   value={formData.durationMinutes === undefined ? '' : (durationUnit === 'hour' ? formData.durationMinutes / 60 : formData.durationMinutes)} 
                   onChange={e => setFormData({...formData, durationMinutes: e.target.value ? (durationUnit === 'hour' ? parseInt(e.target.value) * 60 : parseInt(e.target.value)) : 0})} 
                />
                <select 
                   className="px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-slate-700 text-gray-900 dark:text-white sm:text-sm min-w-[120px]"
                   value={durationUnit}
                   onChange={e => setDurationUnit(e.target.value as 'min' | 'hour')}
                >
                   <option value="min">{t('minutesUnit') || "Minutes"}</option>
                   <option value="hour">{t('hoursUnit') || "Hours"}</option>
                </select>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <Select 
               label={t('selectFaculty') || "Faculty"} 
               required 
               value={formData.faculty} 
               onChange={e => setFormData({...formData, faculty: e.target.value, program: ''})} 
               options={[{ value: '', label: t('selectFacultyPrompt') || 'Select Domain...' }, ...faculties.map(f => ({ value: f.name, label: f.name }))]} 
             />
             <Select 
               label={t('selectProgram') || "Program"} 
               required 
               disabled={!formData.faculty} 
               value={formData.program} 
               onChange={e => setFormData({...formData, program: e.target.value})} 
               options={[{ value: '', label: t('selectProgramPrompt') || 'Select Unit...' }, ...(faculties.find(f => f.name === formData.faculty)?.programs.map(p => ({value: p.name, label: p.name})) || [])]} 
             />
          </div>

          <div className="space-y-4">
             <Select 
                label={t('classCohort') || "Class Cohort"} 
                value={formData.classId} 
                onChange={e => handleClassSelection(e.target.value)} 
                options={[{ value: '', label: t('selectClassCohortPrompt') || 'Select Class Cohort...' }, ...availableClassesForForm.map(c => ({ value: c.id, label: `${c.name} (${t('year') || 'Year'} ${c.year} - ${t('semester') || 'Sem'} ${c.semester})` }))]} 
             />
             <Select 
                label={t('courseModule') || "Course Module"} 
                required 
                disabled={!formData.faculty || !formData.program}
                value={formData.courseId} 
                onChange={e => {
                  const course = courses.find(c => c.id === e.target.value);
                  setFormData({...formData, courseId: e.target.value, subject: course ? course.name : formData.subject});
                }} 
                options={[{ value: '', label: t('selectCourseModulePrompt') || 'Select Course Module...' }, ...availableCoursesForForm.map(c => ({ value: c.id, label: `${c.code}: ${c.name}` }))]} 
             />
             <Select 
                label={t('shift') || "Shift"} 
                required 
                value={formData.shiftId} 
                onChange={e => setFormData({...formData, shiftId: e.target.value})} 
                options={[{ value: '', label: t('selectShiftPrompt') || 'Select Shift...' }, ...shifts.map(s => ({ value: s.id, label: `${s.name} (${s.startTime} - ${s.endTime})` }))]} 
             />
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-700">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => setIsModalOpen(false)} 
              className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400"
            >
              {t('abortAssessment') || "Abort"}
            </Button>
            <Button 
              type="submit" 
              className="h-12 px-12 rounded-2xl bg-indigo-600 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/20 active:scale-95 transition-all"
            >
              {t('commitRegistry') || "Commit Registry"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 6: DATA PURGE AUTHORIZATION MODAL */}
      <Modal 
        isOpen={isDeleteModalOpen} 
        onClose={() => setIsDeleteModalOpen(false)} 
        title={t('securityPurge') || "Data Purge Authorization"}
      >
         <form onSubmit={confirmDeleteRequest} className={`space-y-6 animate-in fade-in zoom-in-95 duration-300 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="bg-rose-50 dark:bg-rose-900/20 p-6 rounded-[1.5rem] border border-rose-100 dark:border-rose-900/30 flex items-start gap-5 shadow-inner">
               <ShieldAlert className="text-rose-600 shrink-0 mt-0.5" size={28} />
               <div>
                 <h4 className="text-[11px] font-black uppercase tracking-widest text-rose-700 mb-1">
                   {t('authorizationRequired') || "Authorization Sequence Required"}
                 </h4>
                 <p className="text-xs text-rose-800 dark:text-rose-200 font-medium leading-relaxed">
                   {t('purgeWarning') || "You are initiating a purge for record"}{" "}
                   <span className="font-black text-rose-950 dark:text-white">"{deleteTarget?.name}"</span>.{" "}
                   {t('immutableAction') || "This action is immutable."}
                 </p>
               </div>
            </div>
            <div className="space-y-1.5 px-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  {t('purgeJustification') || "Purge Justification"}
                </label>
                <textarea 
                  required 
                  className="w-full h-32 px-5 py-4 border-2 border-gray-100 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900 text-sm focus:ring-8 focus:ring-rose-500/5 outline-none transition-all shadow-inner text-gray-900 dark:text-white" 
                  placeholder={t('reasonForRemoval') || "Reason for removal..."} 
                  value={deleteReason} 
                  onChange={e => setDeleteReason(e.target.value)} 
                />
            </div>
            <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-700">
               <Button 
                 type="button" 
                 variant="ghost" 
                 onClick={() => setIsDeleteModalOpen(false)} 
                 className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400"
               >
                 {t('abortPurge') || "Abort Purge"}
               </Button>
               <Button 
                 type="submit" 
                 className="h-12 px-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-rose-600/20 transition-all active:scale-95"
               >
                 {t('authorizePurge') || "Authorize Purge"}
               </Button>
            </div>
         </form>
      </Modal>
    </div>
  );
};
