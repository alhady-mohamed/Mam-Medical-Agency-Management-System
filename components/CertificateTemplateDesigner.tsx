import React, { useState, useMemo, useRef } from 'react';
import { CertificateTemplate, CertificateType, Student } from '../types';
import { useData } from '../services/dataService';
import { 
  renderTemplateHTML, 
  getSampleVariables, 
  exportElementToPDF 
} from '../services/certificatePdfService';
import { 
  Layout, 
  Code2, 
  Eye, 
  Download, 
  Printer, 
  Plus, 
  Edit3, 
  Trash2, 
  Copy, 
  Check, 
  Sparkles, 
  FileText, 
  GraduationCap, 
  Award, 
  Search, 
  RotateCcw, 
  Maximize2, 
  SlidersHorizontal,
  ChevronDown,
  Info,
  Layers,
  Save,
  CheckCircle2,
  FileCode,
  Brush
} from 'lucide-react';
import { Button, Modal } from './ui';

interface CertificateTemplateDesignerProps {
  onSelectTemplateForIssuance?: (template: CertificateTemplate) => void;
}

export const CertificateTemplateDesigner: React.FC<CertificateTemplateDesignerProps> = ({
  onSelectTemplateForIssuance
}) => {
  const { 
    certificateTemplates, 
    addCertificateTemplate, 
    updateCertificateTemplate, 
    deleteCertificateTemplate,
    students,
    universityInfo,
    theme,
    t
  } = useData();

  const isSomali = theme.language === 'so';
  const isRTL = theme.language === 'ar';

  // Filter & Search states
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Active Editor / Modal states
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CertificateTemplate | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewingTemplate, setPreviewingTemplate] = useState<CertificateTemplate | null>(null);

  // Editor Form State
  const [editorTab, setEditorTab] = useState<'html' | 'css' | 'preview'>('preview');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<CertificateType | 'general'>('diploma');
  const [formDescription, setFormDescription] = useState('');
  const [formOrientation, setFormOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [formHtml, setFormHtml] = useState('');
  const [formCss, setFormCss] = useState('');
  const [isFormDefault, setIsFormDefault] = useState(false);

  // Live Preview Customization
  const [selectedStudentForPreview, setSelectedStudentForPreview] = useState<string>('sample');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [copiedVar, setCopiedVar] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);

  // Refs for element capture
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const modalPreviewRef = useRef<HTMLDivElement>(null);
  const htmlTextareaRef = useRef<HTMLTextAreaElement>(null);
  const cssTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Available Dynamic Placeholder Variables
  const PLACEHOLDER_VARIABLES = [
    { key: '{{student_name}}', label: isSomali ? 'Magaca Ardayga' : 'Student Name', desc: 'Full name of recipient' },
    { key: '{{degree_title}}', label: isSomali ? 'Darajada / Koorada' : 'Degree / Title', desc: 'Degree or course certificate title' },
    { key: '{{student_id}}', label: isSomali ? 'ID-ga Ardayga' : 'Student ID / Reg', desc: 'Unique matriculation / national ID' },
    { key: '{{major_field}}', label: isSomali ? 'Takhasuska' : 'Major / Field', desc: 'Field of academic specialization' },
    { key: '{{faculty_name}}', label: isSomali ? 'Kulliyadda' : 'Faculty Name', desc: 'Academic department or faculty' },
    { key: '{{honors_grade}}', label: isSomali ? 'Darajada Sharafta' : 'Honors / Grade', desc: 'Summa Cum Laude, Distinction, A+' },
    { key: '{{citation}}', label: isSomali ? 'Qoraalka Shahaadada' : 'Conferral Citation', desc: 'Official senate conferral narrative' },
    { key: '{{issue_date}}', label: isSomali ? 'Taariikhda Bixinta' : 'Issue Date', desc: 'Official date of conferral' },
    { key: '{{graduation_date}}', label: isSomali ? 'Qalin-jabinta' : 'Graduation Date', desc: 'Date of commencement' },
    { key: '{{institution_name}}', label: isSomali ? 'Magaca Jaamacadda' : 'Institution Name', desc: 'University / Academy legal name' },
    { key: '{{serial_number}}', label: isSomali ? 'Serial Number' : 'Serial Number', desc: 'Unique audit serial code' },
    { key: '{{verification_code}}', label: isSomali ? 'Hash-ka Xaqiijinta' : 'Verification Hash', desc: 'Cryptographic tamper hash' },
    { key: '{{qr_code}}', label: isSomali ? 'QR Code' : 'QR Verification', desc: 'Verifiable live QR code graphic' },
    { key: '{{signatory_1_name}}', label: isSomali ? 'Saxeex 1: Magac' : 'Signatory 1 Name', desc: 'Primary signature (e.g. President)' },
    { key: '{{signatory_1_title}}', label: isSomali ? 'Saxeex 1: Xilka' : 'Signatory 1 Title', desc: 'Title of primary signatory' },
    { key: '{{signatory_2_name}}', label: isSomali ? 'Saxeex 2: Magac' : 'Signatory 2 Name', desc: 'Secondary signature (e.g. Registrar)' },
    { key: '{{signatory_2_title}}', label: isSomali ? 'Saxeex 2: Xilka' : 'Signatory 2 Title', desc: 'Title of secondary signatory' },
    { key: '{{dissertation_thesis}}', label: isSomali ? 'Qoraalka Cilmi-baarista' : 'Dissertation Thesis', desc: 'Defense research thesis title' },
  ];

  // Filter templates list
  const filteredTemplates = useMemo(() => {
    return certificateTemplates.filter(tpl => {
      const matchCat = filterCategory === 'all' || tpl.category === filterCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchQuery = !query || 
        tpl.name.toLowerCase().includes(query) || 
        tpl.description.toLowerCase().includes(query) ||
        tpl.category.toLowerCase().includes(query);
      return matchCat && matchQuery;
    });
  }, [certificateTemplates, filterCategory, searchQuery]);

  // Construct active preview variables
  const currentPreviewVariables = useMemo(() => {
    const instName = universityInfo?.name || 'EduBahsane University & Academic Registry';
    const sample = getSampleVariables(instName);

    if (selectedStudentForPreview !== 'sample') {
      const std = students.find(s => s.id === selectedStudentForPreview);
      if (std) {
        return {
          ...sample,
          student_name: `${std.firstName} ${std.lastName}`,
          recipient_name: `${std.firstName} ${std.lastName}`,
          student_id: std.studentId || std.id,
          recipient_id: std.studentId || std.id,
          national_id: std.studentId || 'SO-NID-9921',
          recipient_email: std.email || '',
          faculty_name: std.faculty || 'Engineering & Computing Sciences',
          program_name: std.program || 'Software Engineering',
          major_field: std.program || 'Software Engineering & Cloud Computing'
        };
      }
    }
    return sample;
  }, [selectedStudentForPreview, students, universityInfo]);

  // Open Designer to create brand new template
  const handleOpenCreateNew = () => {
    setEditingTemplate(null);
    setFormName(isSomali ? 'Naqshad Cusub oo Shahaado' : 'Custom Certificate Template');
    setFormCategory('diploma');
    setFormDescription(isSomali ? 'Naqshad cusub oo loogu talagalay daabacaadda shahaadooyinka ardayda' : 'Custom designed layout with dynamic placeholders and responsive printing styles');
    setFormOrientation('landscape');
    setIsFormDefault(false);
    setEditorTab('preview');

    // Default starter template HTML & CSS
    setFormHtml(`
<div class="custom-cert-container">
  <div class="custom-cert-inner">
    <div class="cert-header-bar">
      <div class="cert-crest">★</div>
      <h1 class="cert-uni-name">{{institution_name}}</h1>
      <p class="cert-tagline">Academic Senate & Institutional Registry • Official Credential</p>
    </div>

    <div class="cert-award-type">{{degree_title}}</div>
    
    <p class="cert-intro">By authority of the Senate and Faculty Council, be it certified that</p>
    
    <div class="cert-student-name">{{student_name}}</div>
    
    <div class="cert-meta-info">
      <span>{{major_field}}</span> • <span>{{faculty_name}}</span>
    </div>
    
    <div class="cert-honors">✦ {{honors_grade}} ✦</div>

    <p class="cert-citation-body">{{citation}}</p>

    <div class="cert-signatures-row">
      <div class="sig-column">
        <div class="sig-line">{{signatory_1_name}}</div>
        <div class="sig-title">{{signatory_1_title}}</div>
      </div>

      <div class="sig-seal-center">
        <div class="gold-stamp">
          <span>OFFICIAL</span>
          <strong>SEAL</strong>
          <small>REGISTRY</small>
        </div>
        <div class="qr-box">{{qr_code}}</div>
      </div>

      <div class="sig-column">
        <div class="sig-line">{{signatory_2_name}}</div>
        <div class="sig-title">{{signatory_2_title}}</div>
      </div>
    </div>

    <div class="cert-bottom-audit">
      <span>SERIAL: {{serial_number}}</span>
      <span>SECURITY CODE: {{verification_code}}</span>
      <span>ISSUED: {{issue_date}}</span>
    </div>
  </div>
</div>
`.trim());

    setFormCss(`
.custom-cert-container {
  background: #FCFBF7;
  padding: 32px;
  font-family: 'Times New Roman', Georgia, serif;
  color: #1e293b;
  text-align: center;
  position: relative;
  box-sizing: border-box;
  min-height: 520px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.custom-cert-inner {
  border: 4px double #b48228;
  outline: 1px solid #1e3a8a;
  outline-offset: 4px;
  padding: 28px;
  background: rgba(255, 255, 255, 0.85);
  border-radius: 8px;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.cert-header-bar {
  margin-bottom: 12px;
}
.cert-crest {
  font-size: 22px;
  color: #b48228;
  margin-bottom: 4px;
}
.cert-uni-name {
  font-size: 24px;
  font-weight: 900;
  letter-spacing: 3px;
  color: #1e3a8a;
  text-transform: uppercase;
  margin: 0 0 4px;
}
.cert-tagline {
  font-size: 10px;
  letter-spacing: 1.5px;
  color: #64748b;
  text-transform: uppercase;
  margin: 0;
}
.cert-award-type {
  font-size: 18px;
  font-weight: 800;
  color: #b45309;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin: 12px 0 6px;
}
.cert-intro {
  font-size: 11px;
  font-style: italic;
  color: #64748b;
  margin: 4px 0 8px;
}
.cert-student-name {
  font-size: 30px;
  font-weight: 900;
  color: #0f172a;
  border-bottom: 2px solid #b48228;
  display: inline-block;
  padding: 0 32px 6px;
  margin: 6px auto 10px;
  text-transform: uppercase;
}
.cert-meta-info {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 4px;
}
.cert-honors {
  font-size: 11px;
  font-weight: bold;
  color: #b45309;
  font-style: italic;
  margin-bottom: 8px;
}
.cert-citation-body {
  font-size: 11px;
  color: #475569;
  max-width: 600px;
  margin: 0 auto 16px;
  line-height: 1.5;
}
.cert-signatures-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-top: 15px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
}
.sig-column {
  text-align: center;
  width: 160px;
}
.sig-line {
  border-bottom: 1px solid #94a3b8;
  font-style: italic;
  font-size: 11px;
  font-weight: bold;
  padding-bottom: 4px;
  margin-bottom: 4px;
  color: #0f172a;
}
.sig-title {
  font-size: 9px;
  color: #64748b;
  text-transform: uppercase;
}
.sig-seal-center {
  display: flex;
  align-items: center;
  gap: 12px;
}
.gold-stamp {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: radial-gradient(circle, #fef08a, #d97706);
  border: 2px dashed #92400e;
  box-shadow: 0 4px 10px rgba(217, 119, 6, 0.25);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #78350f;
  font-size: 7px;
  font-weight: 900;
}
.qr-box {
  width: 52px;
  height: 52px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  padding: 2px;
  border-radius: 4px;
}
.cert-bottom-audit {
  margin-top: 12px;
  padding-top: 8px;
  border-top: 1px dotted #cbd5e1;
  display: flex;
  justify-content: space-between;
  font-family: monospace;
  font-size: 9px;
  color: #94a3b8;
}
`.trim());

    setIsEditorOpen(true);
  };

  // Open Designer to edit an existing template
  const handleOpenEdit = (tpl: CertificateTemplate) => {
    setEditingTemplate(tpl);
    setFormName(tpl.name);
    setFormCategory(tpl.category);
    setFormDescription(tpl.description);
    setFormOrientation(tpl.paperOrientation || 'landscape');
    setIsFormDefault(!!tpl.isDefault);
    setFormHtml(tpl.htmlContent);
    setFormCss(tpl.cssStyles);
    setEditorTab('preview');
    setIsEditorOpen(true);
  };

  // Clone an existing template
  const handleDuplicate = (tpl: CertificateTemplate) => {
    const cloned: CertificateTemplate = {
      ...tpl,
      id: `tpl-${Date.now()}`,
      name: `${tpl.name} (${isSomali ? 'Nuqul' : 'Copy'})`,
      isDefault: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    addCertificateTemplate(cloned);
  };

  // Insert variable into active editor textarea
  const handleInsertVariable = (variableKey: string) => {
    const isHtmlTab = editorTab === 'html';
    const targetRef = isHtmlTab ? htmlTextareaRef : cssTextareaRef;
    const currentVal = isHtmlTab ? formHtml : formCss;
    const setVal = isHtmlTab ? setFormHtml : setFormCss;

    if (targetRef.current) {
      const startPos = targetRef.current.selectionStart || 0;
      const endPos = targetRef.current.selectionEnd || 0;
      const nextVal = currentVal.substring(0, startPos) + variableKey + currentVal.substring(endPos);
      setVal(nextVal);

      setTimeout(() => {
        if (targetRef.current) {
          targetRef.current.focus();
          targetRef.current.selectionStart = startPos + variableKey.length;
          targetRef.current.selectionEnd = startPos + variableKey.length;
        }
      }, 50);
    } else {
      // Fallback: Copy to clipboard
      navigator.clipboard.writeText(variableKey);
    }

    setCopiedVar(variableKey);
    setTimeout(() => setCopiedVar(null), 1800);
  };

  // Save changes to template
  const handleSaveTemplate = () => {
    if (!formName.trim()) return;

    if (editingTemplate) {
      const updated: CertificateTemplate = {
        ...editingTemplate,
        name: formName.trim(),
        category: formCategory,
        description: formDescription.trim(),
        paperOrientation: formOrientation,
        isDefault: isFormDefault,
        htmlContent: formHtml,
        cssStyles: formCss,
        updatedAt: new Date().toISOString()
      };
      updateCertificateTemplate(updated);
    } else {
      const created: CertificateTemplate = {
        id: `tpl-custom-${Date.now()}`,
        name: formName.trim(),
        category: formCategory,
        description: formDescription.trim(),
        paperOrientation: formOrientation,
        isDefault: isFormDefault,
        htmlContent: formHtml,
        cssStyles: formCss,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      addCertificateTemplate(created);
      setEditingTemplate(created);
    }

    setSaveSuccessMsg(true);
    setTimeout(() => setSaveSuccessMsg(false), 2500);
  };

  // Download PDF directly from template preview using jspdf + html2canvas
  const handleDownloadPDF = async (targetElement: HTMLElement | null, title: string) => {
    if (!targetElement) return;
    try {
      setIsExportingPdf(true);
      const safeFilename = `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}_Certificate.pdf`;
      await exportElementToPDF(targetElement, safeFilename, formOrientation);
    } catch (err) {
      console.error('Error generating PDF:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Compute rendered HTML for editor preview
  const renderedEditorHtml = useMemo(() => {
    return renderTemplateHTML(formHtml, currentPreviewVariables);
  }, [formHtml, currentPreviewVariables]);

  // Compute rendered HTML for standalone modal preview
  const renderedModalPreviewHtml = useMemo(() => {
    if (!previewingTemplate) return '';
    return renderTemplateHTML(previewingTemplate.htmlContent, currentPreviewVariables);
  }, [previewingTemplate, currentPreviewVariables]);

  return (
    <div className="space-y-6">
      
      {/* 1. Header Toolbar */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <Layout size={22} />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white">
                {isSomali ? 'Qaybta Naqshadaha Shahaadooyinka (Templates Studio)' : 'Certificate Templates Studio'}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isSomali 
                  ? 'Qorshee, badal, oo kaydi hababka HTML/CSS ee shahaadooyinka kala duwan (Diploma, Course Completion, Degrees) adigoo isticmaalaya xogta tooska ah'
                  : 'Design, customize, and save reusable HTML/CSS layouts with dynamic placeholders & export to print-ready PDF'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Button
            onClick={handleOpenCreateNew}
            className="w-full md:w-auto rounded-2xl px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2"
          >
            <Plus size={16} />
            <span>{isSomali ? 'Naqshad Cusub (New Template)' : 'Create New Template'}</span>
          </Button>
        </div>
      </div>

      {/* 2. Filters & Search Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full lg:w-80">
          <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400`} size={16} />
          <input
            type="text"
            placeholder={isSomali ? "Raadi magaca naqshadda ama faahfaahinta..." : "Search templates by name, keyword..."}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className={`w-full ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} py-2.5 rounded-2xl bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-semibold focus:outline-none`}
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0 scrollbar-none">
          {[
            { id: 'all', label: isSomali ? 'Dhammaan' : 'All Types' },
            { id: 'diploma', label: 'Diploma' },
            { id: 'course', label: isSomali ? 'Koorsooyin (Course)' : 'Course Completion' },
            { id: 'bachelor', label: "Bachelor's Degree" },
            { id: 'master', label: "Master's Degree" },
            { id: 'doctorate', label: 'Doctorate (Ph.D.)' },
            { id: 'honorary', label: isSomali ? 'Shahaado Sharaf' : 'Honorary Award' },
          ].map(pill => (
            <button
              key={pill.id}
              onClick={() => setFilterCategory(pill.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                filterCategory === pill.id
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'bg-gray-100 dark:bg-slate-700/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Templates Grid Showcase */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredTemplates.map(tpl => {
          // Pre-generate scaled mini preview for this template card
          const miniRenderedHtml = renderTemplateHTML(tpl.htmlContent, currentPreviewVariables);

          return (
            <div 
              key={tpl.id} 
              className="bg-white dark:bg-slate-800 rounded-[2rem] border border-gray-100 dark:border-slate-700 border-t-8 border-t-amber-500 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-2xl hover:-translate-y-2 hover:border-amber-500/30 transition-all duration-300 group relative"
            >
              {/* Top Accent Sheen on hover */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
              <div>
                {/* Header card meta */}
                <div className="p-5 pb-3 border-b border-gray-100 dark:border-slate-700/70 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
                        {tpl.category.toUpperCase()}
                      </span>
                      {tpl.isDefault && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 size={10} />
                          Default
                        </span>
                      )}
                      <span className="text-[9px] font-mono uppercase text-gray-400">
                        {tpl.paperOrientation || 'landscape'}
                      </span>
                    </div>
                    <h4 className="text-base font-black text-gray-900 dark:text-white group-hover:text-amber-600 transition-colors">
                      {tpl.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleDuplicate(tpl)}
                      title={isSomali ? "Nuqul ka sameyso" : "Duplicate template"}
                      className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700"
                    >
                      <Copy size={15} />
                    </button>
                    {!tpl.isDefault && (
                      <button
                        onClick={() => {
                          if (confirm(isSomali ? `Ma hubtaa inaad tirtirto naqshadda "${tpl.name}"?` : `Delete template "${tpl.name}"?`)) {
                            deleteCertificateTemplate(tpl.id);
                          }
                        }}
                        title={isSomali ? "Tirtir" : "Delete template"}
                        className="p-2 rounded-xl text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="px-5 pt-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 min-h-[32px]">
                    {tpl.desc || tpl.description || (isSomali ? 'Naqshad heersare ah oo leh xuduudo iyo shaabado rasmi ah.' : 'Production-ready academic template layout.')}
                  </p>
                </div>

                {/* Mini live visual preview container */}
                <div className="p-5 pt-3">
                  <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 aspect-[16/10] shadow-inner flex items-center justify-center p-2 group-hover:border-amber-400/50 transition-all">
                    <div 
                      className="w-full h-full pointer-events-none transform scale-[0.38] sm:scale-[0.42] origin-top-left overflow-hidden"
                      style={{ width: '240%', height: '240%' }}
                    >
                      <style dangerouslySetInnerHTML={{ __html: tpl.cssStyles }} />
                      <div dangerouslySetInnerHTML={{ __html: miniRenderedHtml }} />
                    </div>

                    {/* Hover Quick Overlay */}
                    <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[1px] flex items-center justify-center gap-2">
                      <button
                        onClick={() => {
                          setPreviewingTemplate(tpl);
                          setIsPreviewModalOpen(true);
                        }}
                        className="px-3 py-2 rounded-xl bg-white text-gray-900 font-bold text-xs shadow-lg hover:bg-gray-100 flex items-center gap-1.5"
                      >
                        <Eye size={14} />
                        <span>{isSomali ? 'Eeg & PDF' : 'Preview & PDF'}</span>
                      </button>
                      <button
                        onClick={() => handleOpenEdit(tpl)}
                        className="px-3 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs shadow-lg hover:bg-amber-700 flex items-center gap-1.5"
                      >
                        <Code2 size={14} />
                        <span>{isSomali ? 'Beddel Code' : 'Edit Layout'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer action buttons */}
              <div className="p-5 pt-2 border-t border-gray-100 dark:border-slate-700 flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleOpenEdit(tpl)}
                  className="rounded-xl text-xs font-bold flex-1"
                >
                  <Code2 size={14} className="mr-1.5 text-amber-600" />
                  <span>{isSomali ? 'Beddel Naqshadda' : 'Edit HTML/CSS'}</span>
                </Button>

                {onSelectTemplateForIssuance && (
                  <Button
                    size="sm"
                    onClick={() => onSelectTemplateForIssuance(tpl)}
                    className="rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white flex-1"
                  >
                    <Award size={14} className="mr-1.5" />
                    <span>{isSomali ? 'Ku Diyaari' : 'Use in Issue'}</span>
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-3xl border border-gray-100 dark:border-slate-700">
          <Layout size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <h4 className="text-base font-black text-gray-700 dark:text-gray-300">
            {isSomali ? 'Naqshad lagama helin shuruudahaaga' : 'No templates match your filters'}
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {isSomali ? 'Isku day inaad bedesho ereyada aad raadinayso ama dooro nooc kale.' : 'Try adjusting your search criteria or create a new template.'}
          </p>
        </div>
      )}

      {/* 4. MODAL / FULL DESIGNER WORKSPACE */}
      <Modal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        title={editingTemplate ? `${isSomali ? 'Beddelka Naqshadda' : 'Edit Template'}: ${formName}` : (isSomali ? 'Naqshadeeye Cusub (Template Designer)' : 'New Certificate Template Designer')}
        size="4xl"
      >
        <div className="space-y-6">
          {/* Metadata Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                {isSomali ? 'Magaca Naqshadda *' : 'Template Name *'}
              </label>
              <input
                type="text"
                required
                value={formName}
                onChange={e => setFormName(e.target.value)}
                placeholder="e.g. Executive Diploma Layout"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-xs font-bold focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                {isSomali ? 'Nooca Shahaadada' : 'Certificate Category'}
              </label>
              <select
                value={formCategory}
                onChange={e => setFormCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-xs font-bold focus:outline-none"
              >
                <option value="diploma">Diploma</option>
                <option value="course">Course Completion</option>
                <option value="bachelor">Bachelor's Degree</option>
                <option value="master">Master's Degree</option>
                <option value="doctorate">Doctorate (Ph.D.)</option>
                <option value="honorary">Honorary Award (Shahaado Sharaf)</option>
                <option value="general">General Certificate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                {isSomali ? 'Jiheynta Warqadda' : 'Paper Orientation'}
              </label>
              <select
                value={formOrientation}
                onChange={e => setFormOrientation(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-xs font-bold focus:outline-none"
              >
                <option value="landscape">Landscape (297 × 210 mm) - Standard</option>
                <option value="portrait">Portrait (210 × 297 mm)</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                {isSomali ? 'Faahfaahin Kooban' : 'Description'}
              </label>
              <input
                type="text"
                value={formDescription}
                onChange={e => setFormDescription(e.target.value)}
                placeholder="e.g. Modern executive diploma with dark cobalt headers and gold guilloche borders"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-xs font-medium focus:outline-none"
              />
            </div>
          </div>

          {/* Dynamic Placeholder Variables Toolbar */}
          <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-amber-600" />
                <h5 className="text-xs font-black text-amber-900 dark:text-amber-300 uppercase tracking-wider">
                  {isSomali ? 'Soo Galinta Xogta Tooska ah (Dynamic Placeholders)' : 'Dynamic Template Variables (Click to Insert / Copy)'}
                </h5>
              </div>
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                {isSomali ? 'Guji variable si toos ah loogu daro qoraalka code-ka' : 'Click any placeholder to insert at cursor position'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDER_VARIABLES.map(v => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => handleInsertVariable(v.key)}
                  title={`${v.label}: ${v.desc}`}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-700/50 text-[11px] font-mono font-bold text-slate-800 dark:text-amber-200 hover:bg-amber-100 hover:border-amber-400 dark:hover:bg-slate-700 transition-all flex items-center gap-1 shadow-xs"
                >
                  <span>{v.key}</span>
                  {copiedVar === v.key ? (
                    <Check size={12} className="text-emerald-500" />
                  ) : (
                    <span className="text-[9px] font-sans font-normal opacity-70">({v.label})</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Tabs: HTML Structure vs CSS Styles vs Live Preview */}
          <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-700">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditorTab('preview')}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  editorTab === 'preview'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                <Eye size={15} />
                <span>{isSomali ? 'Muuqaalka Tooska ah (Live Preview)' : 'Interactive Preview'}</span>
              </button>

              <button
                type="button"
                onClick={() => setEditorTab('html')}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  editorTab === 'html'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                <FileCode size={15} />
                <span>{isSomali ? 'Qaabdhismeedka HTML' : 'HTML Structure'}</span>
              </button>

              <button
                type="button"
                onClick={() => setEditorTab('css')}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition-all ${
                  editorTab === 'css'
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400'
                    : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                <Brush size={15} />
                <span>{isSomali ? 'Naqshadda CSS' : 'CSS Stylesheet'}</span>
              </button>
            </div>

            {/* Live Sample Student Switcher for testing */}
            {editorTab === 'preview' && (
              <div className="flex items-center gap-2 pb-2">
                <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 hidden sm:inline">
                  {isSomali ? 'Tijaabi Arday:' : 'Test with:'}
                </span>
                <select
                  value={selectedStudentForPreview}
                  onChange={e => setSelectedStudentForPreview(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-semibold focus:outline-none"
                >
                  <option value="sample">Sample Student (Eng. Sharmaake Warsame)</option>
                  {students.slice(0, 15).map(std => (
                    <option key={std.id} value={std.id}>
                      {std.firstName} {std.lastName} ({std.studentId || std.id})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* TAB 1: HTML Textarea */}
          {editorTab === 'html' && (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>Enter raw HTML with variable placeholders (e.g. <code>&#123;&#123;student_name&#125;&#125;</code>, <code>&#123;&#123;degree_title&#125;&#125;</code>)</span>
                <span className="font-mono text-[10px]">{formHtml.length} characters</span>
              </div>
              <textarea
                ref={htmlTextareaRef}
                rows={16}
                value={formHtml}
                onChange={e => setFormHtml(e.target.value)}
                className="w-full p-4 rounded-2xl bg-slate-900 text-emerald-400 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500/30 resize-y"
                placeholder="<div class='custom-cert'>...</div>"
              />
            </div>
          )}

          {/* TAB 2: CSS Textarea */}
          {editorTab === 'css' && (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>Custom CSS classes applied strictly to the certificate layout</span>
                <span className="font-mono text-[10px]">{formCss.length} characters</span>
              </div>
              <textarea
                ref={cssTextareaRef}
                rows={16}
                value={formCss}
                onChange={e => setFormCss(e.target.value)}
                className="w-full p-4 rounded-2xl bg-slate-900 text-sky-400 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500/30 resize-y"
                placeholder=".custom-cert-container { ... }"
              />
            </div>
          )}

          {/* TAB 3: Interactive Live Preview & Direct PDF Download */}
          {editorTab === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-gray-500 pb-1">
                <span>
                  {isSomali ? 'Muuqaalka saxda ah ee daabacaadda iyo soo dejinta PDF' : 'High-fidelity preview as it will be rendered on paper & exported PDF'}
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const printWin = window.open('', '_blank');
                      if (printWin) {
                        printWin.document.write(`
                          <html>
                            <head>
                              <title>${formName}</title>
                              <style>
                                @page { size: ${formOrientation}; margin: 0; }
                                body { margin: 0; padding: 20px; background: #fff; }
                                ${formCss}
                              </style>
                            </head>
                            <body>
                              ${renderedEditorHtml}
                              <script>window.onload = function() { window.print(); }</script>
                            </body>
                          </html>
                        `);
                        printWin.document.close();
                      }
                    }}
                    className="rounded-xl text-xs font-bold"
                  >
                    <Printer size={14} className="mr-1.5" />
                    <span>{isSomali ? 'Daabac' : 'Print'}</span>
                  </Button>

                  <Button
                    size="sm"
                    disabled={isExportingPdf}
                    onClick={() => handleDownloadPDF(previewContainerRef.current, formName)}
                    className="rounded-xl text-xs font-black uppercase bg-amber-600 hover:bg-amber-700 text-white shadow-md"
                  >
                    <Download size={14} className="mr-1.5" />
                    <span>{isExportingPdf ? (isSomali ? 'Diyaarinta PDF...' : 'Rendering PDF...') : (isSomali ? 'Soo deji PDF (jsPDF)' : 'Download as PDF (jsPDF)')}</span>
                  </Button>
                </div>
              </div>

              {/* Scoped Canvas Preview Frame */}
              <div className="p-4 sm:p-6 rounded-3xl bg-slate-100 dark:bg-slate-900/80 border border-gray-200 dark:border-slate-700 overflow-x-auto">
                <div 
                  ref={previewContainerRef}
                  className="mx-auto shadow-2xl rounded-2xl overflow-hidden transition-all"
                  style={{
                    maxWidth: formOrientation === 'landscape' ? '880px' : '620px',
                    width: '100%'
                  }}
                >
                  <style dangerouslySetInnerHTML={{ __html: formCss }} />
                  <div dangerouslySetInnerHTML={{ __html: renderedEditorHtml }} />
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons in Modal */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t dark:border-slate-700">
            <div className="flex items-center gap-2">
              {saveSuccessMsg && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-in fade-in">
                  <CheckCircle2 size={16} />
                  <span>{isSomali ? 'Naqshadda si guul leh ayaa loo kaydiyay!' : 'Template saved successfully!'}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                onClick={() => setIsEditorOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                {isSomali ? 'Xir' : 'Close'}
              </Button>

              <Button
                onClick={handleSaveTemplate}
                className="rounded-xl text-xs font-black uppercase bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20 px-6"
              >
                <Save size={16} className="mr-1.5" />
                <span>{editingTemplate ? (isSomali ? 'Kaydi Isbeddelada' : 'Save Changes') : (isSomali ? 'Abuur Naqshad' : 'Save Template')}</span>
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* 5. MODAL: STANDALONE FULL PREVIEW & HIGH-RES PDF EXPORT */}
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title={previewingTemplate ? `${previewingTemplate.name} — ${isSomali ? 'Muuqaalka & Soo Dejinta PDF' : 'Template Preview & High-Res PDF'}` : 'Preview'}
        size="4xl"
      >
        {previewingTemplate && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                  {isSomali ? 'Tijaabi Arday:' : 'Hydrate with student data:'}
                </span>
                <select
                  value={selectedStudentForPreview}
                  onChange={e => setSelectedStudentForPreview(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-xs font-semibold focus:outline-none"
                >
                  <option value="sample">Sample Graduate (Eng. Sharmaake Warsame)</option>
                  {students.slice(0, 15).map(std => (
                    <option key={std.id} value={std.id}>
                      {std.firstName} {std.lastName} ({std.studentId || std.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const printWin = window.open('', '_blank');
                    if (printWin) {
                      printWin.document.write(`
                        <html>
                          <head>
                            <title>${previewingTemplate.name}</title>
                            <style>
                              @page { size: ${previewingTemplate.paperOrientation || 'landscape'}; margin: 0; }
                              body { margin: 0; padding: 20px; background: #fff; }
                              ${previewingTemplate.cssStyles}
                            </style>
                          </head>
                          <body>
                            ${renderedModalPreviewHtml}
                            <script>window.onload = function() { window.print(); }</script>
                          </body>
                        </html>
                      `);
                      printWin.document.close();
                    }
                  }}
                  className="rounded-xl text-xs font-bold"
                >
                  <Printer size={14} className="mr-1.5" />
                  <span>{isSomali ? 'Daabac' : 'Print'}</span>
                </Button>

                <Button
                  size="sm"
                  disabled={isExportingPdf}
                  onClick={() => handleDownloadPDF(modalPreviewRef.current, previewingTemplate.name)}
                  className="rounded-xl text-xs font-black uppercase bg-amber-600 hover:bg-amber-700 text-white shadow-lg"
                >
                  <Download size={14} className="mr-1.5" />
                  <span>{isExportingPdf ? (isSomali ? 'Diyaarinta PDF...' : 'Exporting...') : (isSomali ? 'Soo deji PDF (jsPDF)' : 'Download as PDF (jsPDF)')}</span>
                </Button>
              </div>
            </div>

            {/* Scoped Render Container */}
            <div className="p-4 sm:p-8 rounded-3xl bg-slate-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 overflow-x-auto">
              <div 
                ref={modalPreviewRef}
                className="mx-auto shadow-2xl rounded-2xl overflow-hidden"
                style={{
                  maxWidth: previewingTemplate.paperOrientation === 'portrait' ? '640px' : '880px',
                  width: '100%'
                }}
              >
                <style dangerouslySetInnerHTML={{ __html: previewingTemplate.cssStyles }} />
                <div dangerouslySetInnerHTML={{ __html: renderedModalPreviewHtml }} />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="ghost" onClick={() => setIsPreviewModalOpen(false)}>
                {isSomali ? 'Xir' : 'Close'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};
