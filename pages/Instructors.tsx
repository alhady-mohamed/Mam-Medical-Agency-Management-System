import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useData } from '../services/dataService';
import { Instructor } from '../types';
import { Button, Input, Modal, Select } from '../components/ui';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search, 
  Phone, 
  LayoutGrid, 
  Upload, 
  FileText, 
  Download, 
  AlertCircle, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight,
  Book,
  Mail,
  Building2,
  Layers,
  ShieldCheck,
  Camera,
  Award,
  FileBadge,
  FilterX,
  Users,
  ShieldAlert,
  Printer,
  Briefcase,
  MessageSquare,
  Database,
  CheckCircle2,
  TableProperties,
  FileSpreadsheet,
  Zap,
  ArrowRight,
  ArrowLeft,
  GraduationCap,
  FileDown,
  DollarSign
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const Instructors = () => {
  const { instructors, addInstructor, updateInstructor, requestDeletion, faculties, logAction, t, theme, canAccessTab, canPerformAction } = useData();
  const isRTL = theme.language === 'ar';

  const canViewRegistry = canAccessTab('instructors', 'Registry');
  const canWriteInstructor = canPerformAction('instructors', 'New Instructor', 'write') || canPerformAction('instructors', 'Registry', 'write');
  const canUpdateInstructor = canPerformAction('instructors', 'Registry', 'update');
  const canImportInstructors = canPerformAction('instructors', 'Workload', 'import') || canPerformAction('instructors', 'Registry', 'import');
  const canExportInstructors = canPerformAction('instructors', 'Registry', 'export');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSubject, setFilterSubject] = useState('All');
  const [viewingInstructor, setViewingInstructor] = useState<Instructor | null>(null);
  const [isProfileExportOpen, setIsProfileExportOpen] = useState(false);
  const [isAllExportOpen, setIsAllExportOpen] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;
  
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  // Deletion Request Modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [instructorToDelete, setInstructorToDelete] = useState<Instructor | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Bulk Import States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<'input' | 'preview'>('input');
  const [importText, setImportText] = useState('');
  const [parsedImportResults, setParsedImportResults] = useState<{
    valid: boolean;
    data?: Partial<Instructor>;
    raw: string;
    message?: string;
  }[]>([]);

  const [formData, setFormData] = useState<Partial<Instructor>>({
     firstName: '', lastName: '', email: '', subject: '', faculty: '', program: '', phone: '', status: 'Active', salary: 0, avatarUrl: ''
  });

  const getInstructorDisplayName = (inst?: { firstName: string; lastName: string } | null) => {
    if (!inst) return '';
    const cleanFirst = (inst.firstName || '').replace(/^(Dr\.?|Prof\.?|د\.?|أ\.د\.?|Macallin)\s*/i, '').trim();
    const cleanLast = (inst.lastName || '').trim();
    if (theme.language === 'ar') {
      return `د. ${cleanFirst} ${cleanLast}`.trim();
    }
    if (theme.language === 'so') {
      return `Macallin ${cleanFirst} ${cleanLast}`.trim();
    }
    return `Prof. ${cleanFirst} ${cleanLast}`.trim();
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'Active': return t('activeStatus');
      case 'Suspended': return t('suspendedStatus');
      case 'Dismissed': return t('dismissedStatus');
      case 'On Academic Leave': return t('onAcademicLeaveStatus');
      case 'Completed': return t('completedStatus');
      case 'Graduated': return t('graduatedStatus');
      default: return status;
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, avatarUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({ firstName: '', lastName: '', email: '', subject: '', faculty: '', program: '', phone: '', status: 'Active', salary: 0, avatarUrl: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, inst: Instructor) => {
    e.stopPropagation();
    setEditingId(inst.id);
    setFormData(inst);
    setIsModalOpen(true);
  };

  const handleDeleteRequest = (e: React.MouseEvent, inst: Instructor) => {
    e.stopPropagation();
    setInstructorToDelete(inst);
    setDeleteReason('');
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (instructorToDelete && deleteReason) {
      requestDeletion({
        entityType: 'Instructor',
        entityId: instructorToDelete.id,
        entityName: getInstructorDisplayName(instructorToDelete),
        reason: deleteReason
      });
      setIsDeleteModalOpen(false);
      setInstructorToDelete(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      const original = instructors.find(i => i.id === editingId);
      const photoAdded = !original?.avatarUrl && !!formData.avatarUrl;
      const photoReplaced = !!original?.avatarUrl && !!formData.avatarUrl && original.avatarUrl !== formData.avatarUrl;
      const photoRemoved = !!original?.avatarUrl && !formData.avatarUrl;
      updateInstructor({ ...formData, id: editingId } as Instructor);
      if (photoAdded) {
        logAction('UPDATE', 'Instructor Photo', `Uploaded photo for instructor: ${formData.firstName} ${formData.lastName}`, 'Faculty & Staff -> Media Upload');
      } else if (photoReplaced) {
        logAction('UPDATE', 'Instructor Photo', `Updated photo for instructor: ${formData.firstName} ${formData.lastName}`, 'Faculty & Staff -> Media Upload');
      } else if (photoRemoved) {
        logAction('DELETE', 'Instructor Photo', `Removed photo for instructor: ${formData.firstName} ${formData.lastName}`, 'Faculty & Staff -> Media Removal');
      }
    } else {
      const newInst = { ...formData, id: crypto.randomUUID() } as Instructor;
      addInstructor(newInst);
      if (newInst.avatarUrl) {
        logAction('CREATE', 'Instructor Photo', `Uploaded initial photo for new instructor: ${newInst.firstName} ${newInst.lastName}`, 'Faculty & Staff -> Media Upload');
      }
    }
    setIsModalOpen(false);
  };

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
      if (!line.trim() || line.toLowerCase().startsWith('first name') || line.toLowerCase().startsWith('magaca')) return null;
      const parts = line.split(/[,\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 3) return { valid: false, raw: line, message: 'Missing core identity fields (First Name, Last Name, Email)' };
      
      const [firstName, lastName, email, subject, facultyName, programName, phone, salaryStr] = parts;
      
      if (!firstName || !lastName || !email) {
        return { valid: false, raw: line, message: 'Identity missing (First/Last Name or Email)' };
      }

      // Email validation
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { valid: false, raw: line, message: 'Malformed Email identifier' };
      }

      const facultyMatch = faculties.find(f => f.name.toLowerCase() === (facultyName?.toLowerCase() || ''));
      
      return {
        valid: true,
        data: { 
          firstName, 
          lastName, 
          email, 
          subject: subject || 'General Instruction', 
          faculty: facultyMatch?.name || 'General Faculty', 
          program: programName || 'Not Assigned', 
          phone: phone || '', 
          status: 'Active',
          salary: parseFloat(salaryStr) || 0
        },
        raw: line
      };
    }).filter(Boolean) as any[];
    setParsedImportResults(results);
    setImportStep('preview');
  };

  const confirmImport = () => {
    parsedImportResults.filter(p => p.valid).forEach(p => {
      addInstructor({
        ...p.data,
        id: crypto.randomUUID(),
      } as Instructor);
    });

    setIsImportModalOpen(false);
    setImportText('');
    setParsedImportResults([]);
    setImportStep('input');
  };

  const downloadInstructorTemplate = () => {
    const headers = "First Name,Last Name,Email,Subject,Faculty,Program,Phone,Monthly Salary";
    const example = "John,Doe,j.doe@university.edu,Quantum Physics,Science,Physics,555-0199,4500\nSarah,Wilson,s.wilson@university.edu,Economics,Business School,Finance,555-0188,4800";
    const blob = new Blob([`${headers}\n${example}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'instructor_registry_template.csv';
    link.click();
  };

  const allSubjects = useMemo(() => {
    const subjects = new Set<string>();
    instructors.forEach(inst => { if (inst.subject) subjects.add(inst.subject); });
    return Array.from(subjects).sort();
  }, [instructors]);

  const filteredList = instructors.filter(inst => {
    const fullName = `${inst.firstName} ${inst.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || 
                          inst.faculty.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          inst.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = filterSubject === 'All' || inst.subject === filterSubject;
    return matchesSearch && matchesSubject;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterSubject]);

  const totalPages = Math.ceil(filteredList.length / itemsPerPage);
  const paginatedList = useMemo(() => {
    return filteredList.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  }, [filteredList, currentPage, itemsPerPage]);

  const exportInstructorPDF = (inst: Instructor) => {
    const doc = new jsPDF();
    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text(getInstructorDisplayName(inst), 14, 20);
    doc.setFontSize(10);
    doc.text(`${t('faculty')}: ${inst.faculty} | ${t('coreDiscipline')}: ${inst.subject}`, 14, 30);
    
    doc.setTextColor(0,0,0);
    doc.text(t('certifiedAcademicProfile'), 14, 50);
    
    const body = [
      ['Email', inst.email],
      [t('unitDepartment'), inst.program],
      [t('status'), inst.status],
      [t('monthlyPayroll'), `$${(inst.salary || 0).toLocaleString()}`]
    ];
    autoTable(doc, {
        startY: 55,
        body,
        theme: 'grid',
    });
    doc.save(`Instructor_Dossier_${inst.lastName}.pdf`);
    setIsProfileExportOpen(false);
  };

  const exportInstructorCSV = (inst: Instructor) => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Field,Value\n"
      + `Name,${getInstructorDisplayName(inst)}\n`
      + `Email,${inst.email}\n`
      + `Faculty,${inst.faculty}\n`
      + `Program,${inst.program}\n`
      + `Subject,${inst.subject}\n`
      + `Salary,${inst.salary}\n`
      + `Status,${inst.status}\n`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Instructor_${inst.lastName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsProfileExportOpen(false);
  };

  const exportAllPDF = () => {
    const doc = new jsPDF('landscape');
    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, 297, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22); 
    doc.text(t('personnelRegistry'), 14, 20);
    doc.setFontSize(10); 
    doc.text(`${t('officialAuditLog')} | Generated: ${new Date().toLocaleString()}`, 14, 30);
    autoTable(doc, {
      startY: 50,
      head: [['Name', 'Email', 'Faculty', 'Program', 'Core Subject', 'Salary', 'Status']],
      body: filteredList.map(i => [`${i.firstName} ${i.lastName}`, i.email, i.faculty, i.program, i.subject, `$${(i.salary || 0).toLocaleString()}`, i.status]),
      theme: 'grid', 
      headStyles: { fillColor: [30, 64, 175] }
    });
    doc.save(`Staff_Registry_Audit_${new Date().toISOString().split('T')[0]}.pdf`);
    setIsAllExportOpen(false);
  };

  if (!canViewRegistry) {
    return (
      <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm animate-in fade-in duration-300">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-black text-gray-900 dark:text-white uppercase tracking-tight">{t('accessDenied')}</h3>
        <p className="text-xs text-gray-500 font-medium mt-1">{t('noPermissionMessage') || 'You do not have permission to view instructor records.'}</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 pb-20 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Institutional Master Header */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div className="flex items-center gap-4">
           <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl shadow-inner shrink-0">
              <GraduationCap size={32} />
           </div>
           <div>
              <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">{t('personnelRegistry')}</h2>
              <p className="text-sm text-gray-500 font-medium">{t('personnelRegistrySub')}</p>
           </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full xl:w-auto">
          {/* Action Toolbar Group */}
          {(canImportInstructors || canExportInstructors) && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-gray-50 dark:bg-slate-900/50 p-1.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-inner w-full sm:w-auto gap-1 sm:gap-0">
               {canImportInstructors && (
                 <button 
                    onClick={() => setIsImportModalOpen(true)}
                    className="flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all group"
                 >
                    <TableProperties size={16} className="group-hover:rotate-12 transition-transform" /> 
                    <span>{t('bulkSync')}</span>
                 </button>
               )}
               {canImportInstructors && canExportInstructors && (
                 <div className="hidden sm:block w-px h-8 bg-gray-200 dark:bg-slate-700 mx-1"></div>
               )}
               {canExportInstructors && (
                 <div className="relative">
                    <button 
                       onClick={() => setIsAllExportOpen(!isAllExportOpen)}
                       className="w-full sm:w-auto flex items-center justify-center sm:justify-start gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-slate-800 transition-all"
                    >
                       <Download size={16} /> 
                       <span>{t('registryExport')}</span> 
                       <ChevronDown size={14} className={`transition-transform ${isAllExportOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isAllExportOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setIsAllExportOpen(false)}></div>
                        <div className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-3 w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-20 border border-gray-100 dark:border-slate-700 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-200`}>
                           <div className="px-4 py-3 text-[9px] font-black text-gray-400 uppercase tracking-widest border-b dark:border-slate-700 mb-1">{t('institutionalAuditFormats')}</div>
                           <button onClick={exportAllPDF} className="w-full text-left rtl:text-right px-4 py-3 text-sm flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors group">
                              <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 rounded-lg group-hover:scale-110 transition-transform"><FileBadge size={18}/></div>
                              <div className="flex flex-col">
                                <span className="font-black text-xs">{t('registryPdf')}</span>
                                <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('officialAuditLog')}</span>
                              </div>
                           </button>
                           <button onClick={() => {
                              const csv = "data:text/csv;charset=utf-8,Name,Email,Faculty,Program,Subject,Salary,Status\n" + filteredList.map(i => `"${i.firstName} ${i.lastName}","${i.email}","${i.faculty}","${i.program}","${i.subject}",${i.salary || 0},"${i.status}"`).join("\n");
                              const link = document.createElement("a");
                              link.setAttribute("href", encodeURI(csv));
                              link.setAttribute("download", `Instructors_Registry_${new Date().toISOString().split('T')[0]}.csv`);
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                              setIsAllExportOpen(false);
                           }} className="w-full text-left rtl:text-right px-4 py-3 text-sm flex items-center gap-3 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors group">
                              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform"><FileText size={18}/></div>
                              <div className="flex flex-col">
                                <span className="font-black text-xs">{t('registryCsv')}</span>
                                <span className="text-[9px] text-gray-400 uppercase font-bold tracking-tight">{t('excelCompatible')}</span>
                              </div>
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
                placeholder={t('searchStaff')} 
                className={`w-full ${isRTL ? 'pr-12 pl-6' : 'pl-12 pr-6'} py-3 rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all shadow-sm`}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
             />
          </div>

          {canWriteInstructor && (
            <Button onClick={handleOpenAdd} className="h-12 px-6 sm:px-8 rounded-2xl shadow-xl shadow-indigo-500/20 font-black uppercase text-[10px] tracking-widest bg-indigo-600 hover:bg-indigo-700 text-white transition-all active:scale-95 shrink-0 flex items-center justify-center gap-2">
              <Plus size={20} />
              <span>{t('addStaffMember')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filter Matrix Bar */}
      <div className="bg-gray-50 dark:bg-slate-900/50 p-3 rounded-[1.5rem] border border-gray-100 dark:border-slate-800 flex flex-wrap items-center gap-3 shadow-inner">
         <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex-1 min-w-[200px] group">
            <Book size={18} className="text-indigo-500 group-hover:scale-110 transition-transform shrink-0" />
            <select 
              className="w-full bg-transparent border-none outline-none font-black text-[10px] uppercase tracking-widest text-indigo-600 cursor-pointer"
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
            >
              <option value="All">{t('allDisciplines')}</option>
              {allSubjects.map(sub => <option key={sub} value={sub}>{sub}</option>)}
            </select>
         </div>
         <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-gray-400 bg-white/50 dark:bg-slate-800/50 px-6 py-2.5 rounded-xl border border-dashed border-gray-200 dark:border-slate-700 ltr:ml-auto rtl:mr-auto">
            <Users size={16} className="text-blue-500" />
            <span>{t('activeRegistryCount')}: {filteredList.length}</span>
         </div>
      </div>

      {/* Registry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
        {paginatedList.map(inst => (
          <div key={inst.id} onClick={() => setViewingInstructor(inst)} className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 border border-gray-100 dark:border-slate-700 shadow-sm group hover:shadow-2xl transition-all cursor-pointer relative overflow-hidden flex flex-col h-full border-t-8 border-t-indigo-600">
             <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4">
                   <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center font-black text-2xl group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-inner border border-white dark:border-slate-800 overflow-hidden shrink-0">
                      {inst.avatarUrl ? (
                         <img src={inst.avatarUrl} alt={`${inst.firstName} ${inst.lastName}`} className="w-full h-full object-cover" />
                      ) : (
                         <span>{inst.firstName?.[0] || 'I'}{inst.lastName?.[0] || ''}</span>
                      )}
                   </div>
                   <div>
                      <h3 className="text-xl font-black text-gray-900 dark:text-white leading-tight group-hover:text-indigo-600 transition-colors">
                        {getInstructorDisplayName(inst)}
                      </h3>
                      <p className="text-[10px] font-mono font-black text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-lg border border-indigo-100 mt-1 uppercase inline-block">
                        {t('staffId')}: {inst.id.slice(0,5).toUpperCase()}
                      </p>
                   </div>
                </div>
                <span className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${inst.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800' : 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/40 dark:border-rose-800'}`}>
                  {getStatusLabel(inst.status)}
                </span>
             </div>

             <div className="space-y-4 flex-1">
                <div className="flex items-center gap-4">
                   <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400 group-hover:text-blue-500 transition-colors shrink-0"><Building2 size={18}/></div>
                   <div>
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{t('facultyAssignment')}</p>
                      <p className="text-sm font-bold text-gray-700 dark:text-gray-300">{inst.faculty} • {inst.program}</p>
                   </div>
                </div>
                <div className="flex items-center gap-4">
                   <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl text-slate-400 group-hover:text-amber-500 transition-colors shrink-0"><Briefcase size={18}/></div>
                   <div>
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{t('coreDiscipline')}</p>
                      <p className="text-sm font-bold text-gray-700 dark:text-gray-300">{inst.subject}</p>
                   </div>
                </div>
                <div className="flex items-center gap-4">
                   <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl text-emerald-600 shrink-0"><DollarSign size={18}/></div>
                   <div>
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{t('monthlyPayroll')}</p>
                      <p className="text-sm font-bold text-gray-700 dark:text-gray-300">${(inst.salary || 0).toLocaleString()}</p>
                   </div>
                </div>
             </div>

             <div className="flex justify-between items-center pt-8 mt-8 border-t border-gray-50 dark:border-slate-700">
                <span className="text-[10px] font-black uppercase text-indigo-600 flex items-center gap-2 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform">
                  <span>{t('viewProfessionalDossier')}</span> 
                  {isRTL ? <ArrowLeft size={14}/> : <ArrowRight size={14}/>}
                </span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                   <button onClick={(e) => handleOpenEdit(e, inst)} className="p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-xl transition-all"><Pencil size={18}/></button>
                   <button onClick={(e) => handleDeleteRequest(e, inst)} className="p-2.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 rounded-xl transition-all"><Trash2 size={18}/></button>
                </div>
             </div>

             <div className={`absolute top-[-10%] ${isRTL ? 'left-[-5%]' : 'right-[-5%]'} p-4 opacity-5 pointer-events-none group-hover:scale-125 group-hover:rotate-12 transition-transform duration-500`}>
                <Award size={180} />
             </div>
          </div>
        ))}
        {filteredList.length === 0 && (
           <div className="col-span-full py-32 text-center bg-white dark:bg-slate-800 rounded-[3rem] border border-gray-100 dark:border-slate-700 shadow-sm opacity-60">
              <FilterX size={48} className="mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-bold">{t('noStaffMatch')}</p>
              <button onClick={() => { setSearchTerm(''); setFilterSubject('All'); }} className="mt-4 text-indigo-600 font-black uppercase text-[10px] tracking-widest hover:underline">{t('clearFilters')}</button>
           </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-8 mb-4">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            {isRTL ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
          <span className="text-[11px] font-black uppercase text-gray-500 tracking-[0.2em] px-4">
            {t('pageOf')} {currentPage} / {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            {isRTL ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      )}

      {/* Instructor Professional Dossier Modal */}
      <Modal isOpen={!!viewingInstructor} onClose={() => setViewingInstructor(null)} title={t('certifiedAcademicProfile')} size="3xl">
        {viewingInstructor && (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300 p-2">
             <div className="bg-gradient-to-br from-indigo-700 via-blue-600 to-indigo-800 p-8 sm:p-10 rounded-[2.5rem] text-white relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl">
                <div className="z-10 text-center lg:text-left rtl:lg:text-right flex flex-col items-center lg:items-start gap-4">
                   <div className="w-28 h-28 rounded-[2rem] border-4 border-white/20 bg-white/10 backdrop-blur-sm flex items-center justify-center text-4xl font-black shadow-inner group overflow-hidden shrink-0">
                      {viewingInstructor.avatarUrl ? (
                         <img src={viewingInstructor.avatarUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                         <span>{viewingInstructor.firstName?.[0] || ''}{viewingInstructor.lastName?.[0] || ''}</span>
                      )}
                   </div>
                   <div>
                      <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-3">
                         <span className="px-4 py-1.5 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.15em] border border-white/10 backdrop-blur-sm shadow-sm">{t('institutionalFaculty')}</span>
                         <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/20 backdrop-blur-md ${viewingInstructor.status === 'Active' ? 'bg-emerald-500/80' : 'bg-rose-500/80'}`}>{getStatusLabel(viewingInstructor.status)}</span>
                         {viewingInstructor.avatarUrl && (
                            <span className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-white/20 border border-white/20 backdrop-blur-md">
                               {t('photoVerified')}
                            </span>
                         )}
                      </div>
                      <h3 className="text-3xl sm:text-4xl font-black tracking-tighter leading-tight mb-2">{getInstructorDisplayName(viewingInstructor)}</h3>
                      <p className="text-base sm:text-lg font-bold text-indigo-100 opacity-90">{viewingInstructor.subject} • {t('departmentalHead')}</p>
                   </div>
                </div>
                <div className="z-10 flex flex-col gap-3 min-w-[240px] w-full lg:w-auto">
                   <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-xl space-y-4">
                      <div className="flex items-center gap-3">
                         <Mail size={18} className="text-indigo-200 shrink-0" />
                         <span className="text-sm font-bold truncate">{viewingInstructor.email}</span>
                      </div>
                      <div className="flex items-center gap-3">
                         <Phone size={18} className="text-indigo-200 shrink-0" />
                         <span className="text-sm font-bold">{viewingInstructor.phone || t('registryVoid')}</span>
                      </div>
                   </div>
                </div>
                <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-10 pointer-events-none transition-transform group-hover:scale-110`}><Award size={300} /></div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                <div className="bg-gray-50 dark:bg-slate-900/50 p-6 sm:p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-800 space-y-8 shadow-inner">
                   <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b dark:border-slate-700 pb-3 flex items-center gap-2">
                     <Briefcase size={14} className="text-indigo-500" /> 
                     <span>{t('administrativeAssignment')}</span>
                   </h4>
                   <div className="space-y-6">
                      <div className="flex items-center gap-4 group">
                         <div className="p-3 bg-white dark:bg-slate-800 text-blue-600 rounded-2xl shadow-sm border border-blue-50 dark:border-slate-700 group-hover:scale-110 transition-transform shrink-0"><Building2 size={20} /></div>
                         <div className="flex flex-col">
                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('primaryFaculty')}</span>
                            <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{viewingInstructor.faculty}</span>
                         </div>
                      </div>
                      <div className="flex items-center gap-4 group">
                         <div className="p-3 bg-white dark:bg-slate-800 text-purple-600 rounded-2xl shadow-sm border border-purple-50 dark:border-slate-700 group-hover:scale-110 transition-transform shrink-0"><Layers size={20} /></div>
                         <div className="flex flex-col">
                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('unitSpecialization')}</span>
                            <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{viewingInstructor.program}</span>
                         </div>
                      </div>
                   </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-[2.5rem] border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
                   <div className="space-y-6">
                      <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b dark:border-slate-700 pb-3 flex items-center gap-2">
                        <Zap size={14} className="text-amber-500" /> 
                        <span>{t('operationalInsights')}</span>
                      </h4>
                      <div className="flex justify-between items-center py-2 border-b dark:border-slate-700/50">
                         <span className="text-xs font-bold text-gray-500">{t('monthlyPayroll')}</span>
                         <span className="text-lg font-black text-indigo-600">${(viewingInstructor.salary || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b dark:border-slate-700/50">
                         <span className="text-xs font-bold text-gray-500">{t('studentMentorship')}</span>
                         <span className="text-lg font-black text-emerald-600">120 {t('mentees')}</span>
                      </div>
                      <div className="flex justify-between items-center py-2">
                         <span className="text-xs font-bold text-gray-500">{t('facultyRank')}</span>
                         <span className="text-sm font-black uppercase tracking-widest text-amber-600">{t('seniorProctor')}</span>
                      </div>
                   </div>
                   <div className="pt-6">
                      <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-blue-600/20 group flex items-center justify-center gap-3">
                         <MessageSquare size={18} className="group-hover:scale-110 transition-transform" /> 
                         <span>{t('professionalMessaging')}</span>
                      </Button>
                   </div>
                </div>
             </div>

             <div className="pt-8 border-t dark:border-slate-700 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="relative group w-full sm:w-auto">
                   <Button onClick={() => setIsProfileExportOpen(!isProfileExportOpen)} className="w-full sm:w-auto bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white rounded-2xl h-12 px-8 font-black uppercase text-[10px] tracking-widest border border-gray-200 dark:border-slate-700 flex items-center justify-center gap-3 transition-all hover:bg-white hover:shadow-lg">
                      <Download size={20} className="text-indigo-600" /> 
                      <span>{t('personnelExport')}</span> 
                      <ChevronDown size={14} className={`transition-transform duration-300 ${isProfileExportOpen ? 'rotate-180' : ''}`} />
                   </Button>
                   {isProfileExportOpen && (
                      <>
                        <div className="fixed inset-0 z-20" onClick={() => setIsProfileExportOpen(false)}></div>
                        <div className={`absolute ${isRTL ? 'right-0' : 'left-0'} bottom-[calc(100%+0.5rem)] w-64 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl z-30 border border-gray-100 dark:border-slate-700 p-2 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                           <div className="px-4 py-3 text-[9px] font-black text-gray-400 uppercase tracking-widest border-b dark:border-slate-700 mb-1">{t('officialSpecSheets')}</div>
                           <button onClick={() => exportInstructorPDF(viewingInstructor)} className="w-full text-left rtl:text-right px-4 py-3 text-sm flex items-center gap-4 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors group/btn">
                              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl group-hover/btn:scale-110 transition-transform"><Printer size={18}/></div>
                              <div className="flex flex-col">
                                <span className="font-black text-xs">{t('academicPdf')}</span>
                                <span className="text-[9px] text-gray-400 uppercase tracking-tighter">{t('certifiedDocument')}</span>
                              </div>
                           </button>
                           <button onClick={() => exportInstructorCSV(viewingInstructor)} className="w-full text-left rtl:text-right px-4 py-3 text-sm flex items-center gap-4 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors group/btn">
                              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl group-hover/btn:scale-110 transition-transform"><FileText size={18}/></div>
                              <div className="flex flex-col">
                                <span className="font-black text-xs">{t('registryCsv')}</span>
                                <span className="text-[9px] text-gray-400 uppercase tracking-tighter">{t('rawAuditData')}</span>
                              </div>
                           </button>
                        </div>
                      </>
                   )}
                </div>
                <Button variant="ghost" onClick={() => setViewingInstructor(null)} className="w-full sm:w-auto rounded-xl px-12 h-12 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 hover:text-gray-900 dark:hover:text-white transition-all">
                  {t('dismissPersonnelAudit')}
                </Button>
             </div>
          </div>
        )}
      </Modal>

      {/* Bulk Import Modal */}
      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title={t('massPersonnelSync')} size="xl">
          <div className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300">
             <div className="flex items-center space-x-6 rtl:space-x-reverse border-b dark:border-slate-700 pb-6">
                 <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'input' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                     <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black ${importStep === 'input' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>1</div>
                     <span className="text-[11px] font-black uppercase tracking-widest">{t('importMatrix')}</span>
                 </div>
                 <div className="h-px w-12 bg-gray-200 dark:border-slate-700"></div>
                 <div className={`flex items-center space-x-3 rtl:space-x-reverse ${importStep === 'preview' ? 'text-indigo-600 font-black' : 'text-gray-400'}`}>
                     <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black ${importStep === 'preview' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-gray-100 dark:bg-slate-800'}`}>2</div>
                     <span className="text-[11px] font-black uppercase tracking-widest">{t('registryAudit')}</span>
                 </div>
             </div>

             {importStep === 'input' ? (
                <div className="space-y-8">
                   <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-blue-50 dark:bg-blue-900/10 p-8 rounded-[2.5rem] border border-blue-100 dark:border-blue-900/30 flex flex-col justify-between relative overflow-hidden shadow-inner">
                         <div className="z-10">
                            <div className="flex items-center gap-3 mb-4">
                               <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm text-blue-600">
                                  <FileSpreadsheet size={32} />
                               </div>
                               <h4 className="text-[10px] font-black text-blue-700 dark:text-blue-400 uppercase tracking-widest">{t('matrixProtocol')}</h4>
                            </div>
                            <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed font-medium mb-6">
                               {t('pasteStaffHelp')}<br/>
                               <code className="bg-white/50 dark:bg-black/20 px-2 py-0.5 rounded font-mono text-[9px] font-bold">FName, LName, Email, Subject, Faculty, Program, Phone, Salary</code>
                            </p>
                         </div>
                         <button 
                            onClick={downloadInstructorTemplate} 
                            className="z-10 inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-600/20 transition-all active:scale-95 group"
                         >
                            <FileDown size={20} className="group-hover:translate-y-0.5 transition-transform" /> 
                            <span>{t('downloadTemplate')}</span>
                         </button>
                         <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-8 opacity-5 pointer-events-none transition-transform group-hover:scale-110`}><Database size={200} /></div>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2.5rem] border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center group hover:border-blue-400 transition-all cursor-pointer relative overflow-hidden">
                         <div className="p-6 bg-white dark:bg-slate-800 rounded-3xl shadow-sm mb-4 group-hover:scale-110 transition-transform">
                            <Upload size={48} className="text-blue-500" />
                         </div>
                         <p className="text-[11px] text-gray-400 font-black uppercase tracking-widest mb-6">{t('dropRegistryFile')}</p>
                         <label className="cursor-pointer relative z-10">
                            <span className="bg-white dark:bg-slate-800 px-10 py-3.5 rounded-2xl border-2 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest hover:shadow-2xl hover:border-blue-500 transition-all shadow-sm">
                              {t('selectCsvFile')}
                            </span>
                            <input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} />
                         </label>
                      </div>
                   </div>

                   <div className="space-y-4">
                      <div className="flex items-center justify-between px-2">
                         <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            <LayoutGrid size={14} className="text-blue-500" /> 
                            <span>{t('manualRegistryMatrix')}</span>
                         </label>
                         <div className="flex items-center gap-2 text-[9px] font-bold text-blue-500 bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-lg border border-blue-100 dark:border-blue-900/50">
                            <Zap size={10} /> 
                            <span>{t('autoMapperActive')}</span>
                         </div>
                      </div>
                      <textarea 
                        className="w-full h-56 p-6 text-xs font-mono border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-white dark:bg-slate-950 shadow-inner focus:ring-8 focus:ring-blue-500/5 outline-none transition-all custom-scrollbar"
                        placeholder="John, Doe, john@university.edu, Mathematics, Science, Engineering, 555-1234, 4500"
                        value={importText}
                        onChange={e => setImportText(e.target.value)}
                      />
                   </div>

                   <div className="flex justify-between items-center pt-8 border-t dark:border-slate-700">
                      <button onClick={() => setImportText('')} className="text-rose-600 font-black uppercase text-[10px] tracking-widest hover:underline group flex items-center gap-2">
                        <Trash2 size={16} className="group-hover:rotate-12 transition-transform" /> 
                        <span>{t('wipeMatrixBoard')}</span>
                      </button>
                      <Button onClick={parseImportData} disabled={!importText.trim()} className="h-14 px-10 sm:px-12 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-blue-500/30 transition-all active:scale-95 flex items-center gap-3">
                         <ShieldCheck size={24} /> 
                         <span>{t('verifyMatrixRegistry')}</span>
                      </Button>
                   </div>
                </div>
             ) : (
                <div className="space-y-6">
                   <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2">
                      <div className="flex items-center gap-3">
                         <ShieldCheck size={28} className="text-blue-600 shrink-0" /> 
                         <div>
                            <h4 className="font-black text-gray-900 dark:text-white uppercase text-sm tracking-tight">{t('auditVerificationFeed')}</h4>
                            <span className="text-[9px] font-black uppercase text-gray-400 tracking-widest">{t('validatingRecords')}: {parsedImportResults.length}</span>
                         </div>
                      </div>
                      <div className="flex gap-3">
                         <div className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-5 py-2 rounded-2xl border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2 shadow-sm">
                            <CheckCircle2 size={16} />
                            <span className="text-[11px] font-black uppercase tracking-widest">{parsedImportResults.filter(p => p.valid).length} {t('verified')}</span>
                         </div>
                         {parsedImportResults.filter(p => !p.valid).length > 0 && (
                            <div className="bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 px-5 py-2 rounded-2xl border border-rose-100 dark:border-rose-900/50 flex items-center gap-2 shadow-sm">
                               <AlertCircle size={16} />
                               <span className="text-[11px] font-black uppercase tracking-widest">{parsedImportResults.filter(p => !p.valid).length} {t('blocked')}</span>
                            </div>
                         )}
                      </div>
                   </div>

                   <div className="max-h-[400px] overflow-auto border-2 border-gray-100 dark:border-slate-700 rounded-[2.5rem] bg-gray-50/50 dark:bg-slate-900/50 shadow-inner">
                      <table className="w-full text-left rtl:text-right">
                         <thead className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 sticky top-0 z-10 shadow-sm">
                            <tr>
                               <th className="px-6 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest w-24">{t('audit')}</th>
                               <th className="px-6 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('personnelIdentity')}</th>
                               <th className="px-6 py-5 text-[9px] font-black text-gray-400 uppercase tracking-widest text-right rtl:text-left">{t('verdict')}</th>
                            </tr>
                         </thead>
                         <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                            {parsedImportResults.map((item, i) => (
                               <tr key={i} className={item.valid ? 'hover:bg-white dark:hover:bg-slate-800/50 transition-colors' : 'bg-rose-50/50 dark:bg-rose-900/10 animate-pulse'}>
                                  <td className="px-6 py-5">
                                     {item.valid ? <CheckCircle2 size={24} className="text-emerald-500" /> : <AlertCircle size={24} className="text-rose-500" />}
                                  </td>
                                  <td className="px-6 py-5">
                                     <div className="flex flex-col">
                                        <span className={`font-black uppercase text-sm ${item.valid ? 'text-gray-900 dark:text-white' : 'text-rose-600'}`}>{item.data?.firstName} {item.data?.lastName}</span>
                                        <span className="text-[10px] font-mono text-gray-400 font-bold uppercase tracking-tighter">{item.data?.email || 'ID VOID'}</span>
                                     </div>
                                  </td>
                                  <td className="px-6 py-5 text-right rtl:text-left">
                                     {item.valid ? (
                                       <span className="text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-800 shadow-sm">
                                         {t('verifiedPass')}
                                       </span>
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
                      <Button variant="secondary" onClick={() => setImportStep('input')} className="rounded-2xl px-8 sm:px-12 h-14 font-black uppercase text-[10px] tracking-widest transition-all shadow-sm">
                        {t('backToMatrix')}
                      </Button>
                      <Button onClick={confirmImport} disabled={parsedImportResults.filter(p => p.valid).length === 0} className="h-14 px-8 sm:px-12 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl shadow-blue-500/30 transition-all active:scale-95 flex items-center gap-3">
                         <Zap size={24} /> 
                         <span>{t('commitVerifiedRecords')} ({parsedImportResults.filter(p => p.valid).length})</span>
                      </Button>
                   </div>
                </div>
             )}
          </div>
      </Modal>

      {/* Staff Registration Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('refinePersonnelRecord') : t('newStaffAppointment')}>
        <form onSubmit={handleSubmit} className="space-y-6 p-2 animate-in fade-in zoom-in-95 duration-300">
            {/* Profile Picture Upload Section */}
            <div className="flex flex-col sm:flex-row items-center gap-5 p-5 bg-slate-50 dark:bg-slate-900/60 rounded-3xl border border-dashed border-indigo-200 dark:border-slate-700">
               <div className="relative group shrink-0">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border-2 border-indigo-100 dark:border-slate-700 shadow-md flex items-center justify-center text-2xl font-black text-indigo-600">
                     {formData.avatarUrl ? (
                        <img src={formData.avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                     ) : (
                        <div className="flex flex-col items-center justify-center text-gray-400">
                           <Camera size={28} className="text-indigo-400 mb-1" />
                           <span className="text-[9px] font-black uppercase tracking-wider">{t('staffProfilePhoto')}</span>
                        </div>
                     )}
                  </div>
                  <label className="absolute inset-0 flex flex-col items-center justify-center bg-indigo-600/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all cursor-pointer rounded-2xl text-white">
                     <Camera size={22} className="mb-0.5" />
                     <span className="text-[9px] font-black uppercase tracking-wider">{t('selectPhoto')}</span>
                     <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                  </label>
               </div>
               <div className="flex-1 text-center sm:text-left rtl:sm:text-right space-y-1.5">
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                     <Camera size={14} className="text-indigo-600 dark:text-indigo-400" />
                     <span className="text-xs font-black uppercase text-gray-900 dark:text-white tracking-wider">{t('staffProfilePhoto')}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                     {t('photoUploadHelp')}
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                     <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm active:scale-95">
                        <Upload size={12} />
                        <span>{t('selectPhoto')}</span>
                        <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                     </label>
                     {formData.avatarUrl && (
                        <button 
                           type="button" 
                           onClick={() => setFormData(prev => ({ ...prev, avatarUrl: '' }))}
                           className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all"
                        >
                           {t('removePhoto')}
                        </button>
                     )}
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label={t('firstName')} required value={formData.firstName} onChange={e => setFormData({...formData, firstName: e.target.value})} />
                <Input label={t('lastName')} required value={formData.lastName} onChange={e => setFormData({...formData, lastName: e.target.value})} />
            </div>
            <Input label={t('institutionalEmail')} type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select label={t('institutionalFacultyField')} required value={formData.faculty} onChange={e => setFormData({...formData, faculty: e.target.value, program: ''})} options={[{ value: '', label: t('allFaculties') }, ...faculties.map(f => ({ value: f.name, label: f.name }))]} />
                <Select label={t('unitDepartment')} required value={formData.program} onChange={e => setFormData({...formData, program: e.target.value})} disabled={!formData.faculty} options={[{ value: '', label: t('allPrograms') }, ...(faculties.find(f => f.name === formData.faculty)?.programs.map(p => ({value: p.name, label: p.name})) || [])]} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label={t('coreInstructionSubject')} required value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} />
                <Input label={t('monthlySalary')} type="number" required value={formData.salary} onChange={e => setFormData({...formData, salary: parseFloat(e.target.value) || 0})} />
            </div>
            <Input label={t('directPhone')} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
            <div className="flex justify-end gap-3 mt-10 pt-6 border-t dark:border-slate-700">
               <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="rounded-xl px-8 h-12 text-[10px] font-black uppercase text-gray-400">
                 {t('discard')}
               </Button>
               <Button type="submit" className="h-12 px-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest shadow-2xl shadow-indigo-600/20 transition-all active:scale-95">
                  {editingId ? t('synchronizeRecord') : t('commitRegistryRecord')}
               </Button>
            </div>
        </form>
      </Modal>

      {/* Deletion Request Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title={t('personnelPurgeTitle')}>
         <form onSubmit={confirmDeleteRequest} className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div className="bg-rose-50 dark:bg-rose-900/20 p-6 rounded-[1.5rem] border border-rose-100 dark:border-rose-900/30 flex items-start gap-5">
               <ShieldAlert className="text-rose-600 shrink-0 mt-0.5" size={28} />
               <div>
                  <h4 className="text-[11px] font-black uppercase tracking-widest text-rose-700 dark:text-rose-400 mb-1">{t('authorizationRequired')}</h4>
                  <p className="text-xs text-rose-800 dark:text-rose-200 font-medium leading-relaxed">
                     {t('purgePersonnelWarning')} <span className="font-black text-rose-950 dark:text-rose-100">"{getInstructorDisplayName(instructorToDelete)}"</span>. {t('immutableAction')}
                  </p>
               </div>
            </div>
            <div className="space-y-1.5 px-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('purgeJustification')}</label>
                <textarea 
                   required 
                   className="w-full h-32 px-5 py-4 border-2 border-gray-100 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900 text-sm focus:ring-8 focus:ring-rose-500/5 outline-none transition-all" 
                   placeholder={t('purgeReasonPlaceholder')} 
                   value={deleteReason} 
                   onChange={e => setDeleteReason(e.target.value)} 
                />
            </div>
            <div className="flex justify-end gap-3 pt-6 border-t dark:border-slate-700">
               <Button type="button" variant="ghost" onClick={() => setIsDeleteModalOpen(false)} className="rounded-xl px-10 h-12 text-[10px] font-black uppercase text-gray-400">
                 {t('abortPurge')}
               </Button>
               <Button type="submit" className="h-12 px-10 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-rose-600/20 transition-all active:scale-95">
                  {t('requestFinalSignature')}
               </Button>
            </div>
         </form>
      </Modal>
    </div>
  );
};
