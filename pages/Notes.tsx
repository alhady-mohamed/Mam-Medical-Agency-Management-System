import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '../services/dataService';
import { HeaderBannerImage, HeaderBannerWatermarkBg } from '../components/HeaderBannerImage';
import {
  UserNote,
  UserNoteChecklistItem,
  UserNotePriority,
  UserNoteType,
  UserNoteVisibility,
} from '../types';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Copy,
  Edit3,
  Eye,
  Flag,
  Globe,
  LayoutGrid,
  List,
  ListTodo,
  Lock,
  NotebookPen,
  Pin,
  PinOff,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';

type CategoryFilter = 'all' | UserNoteType | 'completed';
type ScopeFilter = 'mine' | 'team';

interface NoteFormState {
  title: string;
  content: string;
  type: UserNoteType;
  priority: UserNotePriority;
  visibility: UserNoteVisibility;
  reminderDate: string;
  reminderTime: string;
  isPinned: boolean;
  isCompleted: boolean;
  checklistItems: UserNoteChecklistItem[];
}

const getTodayIsoDate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (iso?: string): string => {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const buildEmptyForm = (defaultScope: ScopeFilter): NoteFormState => ({
  title: '',
  content: '',
  type: 'Note',
  priority: 'Normal',
  visibility: defaultScope === 'team' ? 'Team' : 'Private',
  reminderDate: '',
  reminderTime: '',
  isPinned: false,
  isCompleted: false,
  checklistItems: [],
});

export const Notes: React.FC = () => {
  const {
    notes,
    addNote,
    updateNote,
    deleteNote,
    currentUser,
    userProfile,
    theme,
    canPerformAction,
  } = useData();

  const lang = theme?.language || 'en';
  const isRTL = lang === 'ar';
  const primaryColor = theme?.primaryColor || '#1e40af';
  const tr = (en: string, so: string, ar: string, am: string) =>
    lang === 'so' ? so : lang === 'ar' ? ar : lang === 'am' ? am : en;

  const canWrite = canPerformAction('notes', 'My Workspace', 'write');
  const canUpdate = canPerformAction('notes', 'My Workspace', 'update');

  const currentUserId = currentUser?.id || currentUser?.username || 'current-user';
  const currentAuthorName = currentUser?.fullName || userProfile?.name || 'Staff Member';
  const currentAuthorRole = currentUser?.role || userProfile?.role || '';
  const isAdminUser =
    currentUser?.role === 'Admin' ||
    currentUser?.role === 'System Administrator' ||
    currentUser?.role === 'Chief Medical Officer';

  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('mine');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Quick capture bar state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickType, setQuickType] = useState<UserNoteType>('Note');
  const [quickDate, setQuickDate] = useState('');
  const [quickTime, setQuickTime] = useState('');
  const [quickPriority, setQuickPriority] = useState<UserNotePriority>('Normal');

  // Modals state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<UserNote | null>(null);
  const [formState, setFormState] = useState<NoteFormState>(() => buildEmptyForm('mine'));
  const [newChecklistText, setNewChecklistText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [viewingNote, setViewingNote] = useState<UserNote | null>(null);
  const [deletingNote, setDeletingNote] = useState<UserNote | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const tId = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(tId);
  }, [toastMsg]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (deletingNote) {
        setDeletingNote(null);
      } else if (isEditorOpen) {
        setIsEditorOpen(false);
      } else if (viewingNote) {
        setViewingNote(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deletingNote, isEditorOpen, viewingNote]);

  const todayStr = getTodayIsoDate();

  const getReminderTiming = (note: UserNote): 'overdue' | 'today' | 'upcoming' | 'none' => {
    if (note.isCompleted || !note.reminderDate) return 'none';
    if (note.reminderDate < todayStr) return 'overdue';
    if (note.reminderDate === todayStr) return 'today';
    return 'upcoming';
  };

  // Strict privacy isolation: Private notes belong strictly to their creator
  const visibleBaseNotes = useMemo(() => {
    return notes.filter((n) => {
      if (scopeFilter === 'mine') {
        return n.userId === currentUserId;
      }
      return n.visibility === 'Team';
    });
  }, [notes, scopeFilter, currentUserId]);

  const stats = useMemo(() => {
    let active = 0;
    let dueToday = 0;
    let overdue = 0;
    let completed = 0;
    visibleBaseNotes.forEach((n) => {
      if (n.isCompleted) {
        completed++;
      } else {
        active++;
        const timing = getReminderTiming(n);
        if (timing === 'today') dueToday++;
        if (timing === 'overdue') overdue++;
      }
    });
    return { active, dueToday, overdue, completed, total: visibleBaseNotes.length };
  }, [visibleBaseNotes, todayStr]);

  const filteredNotes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = visibleBaseNotes.filter((n) => {
      if (categoryFilter === 'completed') {
        if (!n.isCompleted) return false;
      } else if (categoryFilter !== 'all') {
        if (n.type !== categoryFilter) return false;
      }

      if (!q) return true;
      const inTitle = (n.title || '').toLowerCase().includes(q);
      const inContent = (n.content || '').toLowerCase().includes(q);
      const inAuthor = (n.authorName || '').toLowerCase().includes(q);
      const inChecklist = (n.checklistItems || []).some((c) =>
        (c.text || '').toLowerCase().includes(q)
      );
      return inTitle || inContent || inAuthor || inChecklist;
    });

    return [...list].sort((a, b) => {
      // Completed items move below active items unless viewing 'completed' filter
      if (categoryFilter !== 'completed') {
        if (Boolean(a.isCompleted) !== Boolean(b.isCompleted)) {
          return a.isCompleted ? 1 : -1;
        }
      }
      // Pinned items always at the top
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      // Priority ordering: Urgent > Important > Normal for active items
      const priRank = { Urgent: 3, Important: 2, Normal: 1 };
      const rA = priRank[a.priority] || 1;
      const rB = priRank[b.priority] || 1;
      if (rA !== rB && !a.isCompleted) return rB - rA;

      // Nearest due reminder first, then most recently updated
      const dA = a.reminderDate || '9999-12-31';
      const dB = b.reminderDate || '9999-12-31';
      if (dA !== dB) return dA.localeCompare(dB);

      return (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt);
    });
  }, [visibleBaseNotes, categoryFilter, searchTerm]);

  const canModifyNote = (note: UserNote): boolean => {
    if (!canUpdate) return false;
    return note.userId === currentUserId || (note.visibility === 'Team' && isAdminUser);
  };

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    const cleanTitle = quickTitle.trim();
    if (!cleanTitle) return;

    const now = new Date().toISOString();
    const note: UserNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: currentUserId,
      authorName: currentAuthorName,
      authorRole: currentAuthorRole,
      title: cleanTitle.slice(0, 200),
      content: '',
      type: quickType,
      priority: quickPriority,
      visibility: scopeFilter === 'team' ? 'Team' : 'Private',
      reminderDate: quickDate || '',
      reminderTime: quickTime || '',
      checklistItems: [],
      isPinned: false,
      isCompleted: false,
      completedAt: '',
      createdAt: now,
      updatedAt: now,
    };
    addNote(note);
    setQuickTitle('');
    setQuickDate('');
    setQuickTime('');
    setQuickPriority('Normal');
    showToast(tr('Saved cleanly', 'Si guul leh ayaa loo kaydiyay', 'تم الحفظ بنجاح', 'በተሳካ ሁኔታ ተቀምጧል'));
  };

  const openCreateModal = (presetType: UserNoteType = 'Note') => {
    setEditingNote(null);
    setFormError(null);
    setNewChecklistText('');
    setFormState({
      ...buildEmptyForm(scopeFilter),
      type: presetType,
      reminderDate: presetType === 'Reminder' || presetType === 'Follow-Up' ? todayStr : '',
    });
    setIsEditorOpen(true);
  };

  const openEditModal = (note: UserNote) => {
    setEditingNote(note);
    setFormError(null);
    setNewChecklistText('');
    setFormState({
      title: note.title || '',
      content: note.content || '',
      type: note.type || 'Note',
      priority: note.priority || 'Normal',
      visibility: note.visibility || 'Private',
      reminderDate: note.reminderDate || '',
      reminderTime: note.reminderTime || '',
      isPinned: Boolean(note.isPinned),
      isCompleted: Boolean(note.isCompleted),
      checklistItems: Array.isArray(note.checklistItems)
        ? note.checklistItems.map((i) => ({ ...i }))
        : [],
    });
    setIsEditorOpen(true);
  };

  const handleAddChecklistItem = () => {
    const clean = newChecklistText.trim();
    if (!clean) return;
    if (formState.checklistItems.length >= 50) {
      setFormError(tr('Maximum 50 checklist items allowed.', 'Ugu badnaan 50 shay ayaa la ogol yahay.', 'الحد الأقصى 50 عنصرًا.', 'ከፍተኛው 50 ንጥሎች ብቻ ይፈቀዳሉ።'));
      return;
    }
    setFormState((prev) => ({
      ...prev,
      checklistItems: [
        ...prev.checklistItems,
        { id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: clean.slice(0, 300), done: false },
      ],
    }));
    setNewChecklistText('');
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formState.title.trim();
    if (!cleanTitle) {
      setFormError(
        tr(
          'Please enter a title before saving.',
          'Fadlan geli cinwaan ka hor intaadan kaydin.',
          'يرجى إدخال عنوان قبل الحفظ.',
          'ከማስቀመጥዎ በፊት ርዕስ ያስገቡ።'
        )
      );
      return;
    }

    // If user left text inside checklist input, include it automatically
    let finalChecklist = [...formState.checklistItems];
    if (formState.type === 'Checklist' && newChecklistText.trim() && finalChecklist.length < 50) {
      finalChecklist.push({
        id: `chk-${Date.now()}`,
        text: newChecklistText.trim().slice(0, 300),
        done: false,
      });
    }

    const now = new Date().toISOString();
    if (editingNote) {
      const updated: UserNote = {
        ...editingNote,
        title: cleanTitle.slice(0, 200),
        content: formState.content.slice(0, 8000),
        type: formState.type,
        priority: formState.priority,
        visibility: formState.visibility,
        reminderDate: formState.reminderDate || '',
        reminderTime: formState.reminderTime || '',
        checklistItems: finalChecklist,
        isPinned: formState.isPinned,
        isCompleted: formState.isCompleted,
        completedAt: formState.isCompleted ? (editingNote.completedAt || now) : '',
        updatedAt: now,
      };
      updateNote(updated);
      if (viewingNote?.id === updated.id) setViewingNote(updated);
      showToast(tr('Note updated', 'Xusuusta waa la cusboonaysiiyay', 'تم تحديث الملاحظة', 'ማስታወሻው ተዘምኗል'));
    } else {
      const created: UserNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        userId: currentUserId,
        authorName: currentAuthorName,
        authorRole: currentAuthorRole,
        title: cleanTitle.slice(0, 200),
        content: formState.content.slice(0, 8000),
        type: formState.type,
        priority: formState.priority,
        visibility: formState.visibility,
        reminderDate: formState.reminderDate || '',
        reminderTime: formState.reminderTime || '',
        checklistItems: finalChecklist,
        isPinned: formState.isPinned,
        isCompleted: formState.isCompleted,
        completedAt: formState.isCompleted ? now : '',
        createdAt: now,
        updatedAt: now,
      };
      addNote(created);
      showToast(tr('Note saved', 'Xusuusta waa la kaydiyay', 'تم حفظ الملاحظة', 'ማስታወሻው ተቀምጧል'));
    }

    setIsEditorOpen(false);
    setEditingNote(null);
  };

  const handleToggleComplete = (note: UserNote) => {
    if (!canModifyNote(note)) return;
    const nextCompleted = !note.isCompleted;
    const now = new Date().toISOString();
    const updated: UserNote = {
      ...note,
      isCompleted: nextCompleted,
      completedAt: nextCompleted ? now : '',
      updatedAt: now,
    };
    updateNote(updated);
    if (viewingNote?.id === updated.id) setViewingNote(updated);
  };

  const handleTogglePin = (note: UserNote) => {
    if (!canModifyNote(note)) return;
    const updated: UserNote = {
      ...note,
      isPinned: !note.isPinned,
      updatedAt: new Date().toISOString(),
    };
    updateNote(updated);
    if (viewingNote?.id === updated.id) setViewingNote(updated);
  };

  const handleToggleInlineChecklist = (note: UserNote, itemId: string) => {
    if (!canModifyNote(note)) return;
    const nextItems = (note.checklistItems || []).map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    const updated: UserNote = {
      ...note,
      checklistItems: nextItems,
      updatedAt: new Date().toISOString(),
    };
    updateNote(updated);
    if (viewingNote?.id === updated.id) setViewingNote(updated);
  };

  const handleCopyNote = async (note: UserNote) => {
    const checklistLines = (note.checklistItems || [])
      .map((c) => `${c.done ? '[x]' : '[ ]'} ${c.text}`)
      .join('\n');
    const text = [note.title, note.content, checklistLines].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast(tr('Copied to clipboard', 'Waa la koobiyay', 'تم النسخ إلى الحافظة', 'ወደ ቅንጥብ ሰሌዳ ተቀድቷል'));
    } catch {
      showToast(tr('Unable to copy automatically', 'Koobiyaynta tooska ahi ma shaqayn', 'تعذر النسخ تلقائيًا', 'በራስ-ሰር መቅዳት አልተቻለም'));
    }
  };

  const confirmDeleteNote = () => {
    if (!deletingNote) return;
    deleteNote(deletingNote.id);
    if (viewingNote?.id === deletingNote.id) setViewingNote(null);
    setDeletingNote(null);
    showToast(tr('Note deleted', 'Xusuusta waa la tirtiray', 'تم حذف الملاحظة', 'ማስታወሻው ተሰርዟል'));
  };

  const getTypeIcon = (type: UserNoteType) => {
    switch (type) {
      case 'Reminder':
        return Bell;
      case 'Follow-Up':
        return Clock;
      case 'Checklist':
        return ListTodo;
      default:
        return StickyNote;
    }
  };

  const getTypeLabel = (type: UserNoteType) => {
    switch (type) {
      case 'Reminder':
        return tr('Reminder', 'Xasuusin', 'تذكير', 'አስታዋሽ');
      case 'Follow-Up':
        return tr('Follow-Up', 'Dabagal', 'متابعة', 'ክትትል');
      case 'Checklist':
        return tr('Checklist', 'Liis Hubin', 'قائمة مهام', 'የማረጋገጫ ዝርዝር');
      default:
        return tr('Note', 'Xusuus-qor', 'ملاحظة', 'ማስታወሻ');
    }
  };

  const getPriorityLabel = (p: UserNotePriority) => {
    switch (p) {
      case 'Urgent':
        return tr('Urgent', 'Degdeg ah', 'عاجل', 'አስቸኳይ');
      case 'Important':
        return tr('Important', 'Muhiim', 'مهم', 'አስፈላጊ');
      default:
        return tr('Normal', 'Caadi', 'عادي', 'መደበኛ');
    }
  };

  const filterTabs: { id: CategoryFilter; label: string; count?: number }[] = [
    { id: 'all', label: tr('All', 'Dhammaan', 'الكل', 'ሁሉም'), count: visibleBaseNotes.length },
    {
      id: 'Note',
      label: tr('Notes', 'Xusuus-qor', 'ملاحظات', 'ማስታወሻዎች'),
      count: visibleBaseNotes.filter((n) => n.type === 'Note').length,
    },
    {
      id: 'Reminder',
      label: tr('Reminders', 'Xasuusin', 'تذكيرات', 'አስታዋሾች'),
      count: visibleBaseNotes.filter((n) => n.type === 'Reminder').length,
    },
    {
      id: 'Follow-Up',
      label: tr('Follow-Up', 'Dabagal', 'متابعة', 'ክትትል'),
      count: visibleBaseNotes.filter((n) => n.type === 'Follow-Up').length,
    },
    {
      id: 'Checklist',
      label: tr('Checklists', 'Liisas', 'قوائم', 'ዝርዝሮች'),
      count: visibleBaseNotes.filter((n) => n.type === 'Checklist').length,
    },
    {
      id: 'completed',
      label: tr('Done', 'Dhammaaday', 'مكتمل', 'ተጠናቋል'),
      count: stats.completed,
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto w-full space-y-5 sm:space-y-6 pb-10" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Subtle Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5 right-4 sm:right-5 z-[130] flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-lg border border-slate-700 dark:border-slate-200 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <CheckCircle2 size={15} className="text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* System Header Banner */}
      <div className="flex flex-col gap-3.5 sm:gap-5 bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <HeaderBannerWatermarkBg />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          <div className="flex flex-row items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
            <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0 border border-blue-500/15 mt-0.5 sm:mt-0">
              <NotebookPen size={22} className="sm:w-7 sm:h-7" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1">
                <span>
                  {tr(
                    'Personal & Team Workspace',
                    'Qaybta Xusuus-qorka & Xasuusinta',
                    'مساحة العمل والملاحظات',
                    'የግል እና የቡድን ማስታወሻ'
                  )}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  {tr(
                    'Notes, Reminders & Follow-Ups',
                    'Xusuus-qor, Xasuusin & Dabagal',
                    'ملاحظات وتذكيرات ومتابعات',
                    'ማስታወሻዎች፣ አስታዋሾች እና ክትትሎች'
                  )}
                </span>
              </p>

              <h1 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug sm:leading-tight">
                {tr('Notes & Reminders', 'Xusuus-qor & Xasuusin', 'الملاحظات والتذكيرات', 'ማስታወሻዎች እና አስታዋሾች')}
              </h1>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5 sm:mt-1 max-w-3xl line-clamp-2 sm:line-clamp-none">
                {tr(
                  'Save clinical notes, daily reminders, follow-ups, and checklists in one organized space.',
                  'Ku kaydi xusuus-qorkaaga, xasuusinta hawlaha, dabagalka bukaanka, iyo liisaska hubinta meel nidaamsan.',
                  'احفظ الملاحظات السريرية والتذكيرات اليومية والمتابعات وقوائم المهام في مساحة منظمة.',
                  'ማስታወሻዎችን፣ የዕለት አስታዋሾችን፣ ክትትሎችን እና የማረጋገጫ ዝርዝሮችን በአንድ የተደራጀ ቦታ ያስቀምጡ።'
                )}
              </p>

              {/* Unboxed Tabular Summary Strip */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <StickyNote size={13} className="text-slate-400 shrink-0" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">{stats.active}</strong>{' '}
                    {tr('Active', 'Firfircoon', 'نشط', 'ንቁ')}
                  </span>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className={`inline-flex items-center gap-1.5 ${stats.dueToday > 0 ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                  <Clock size={13} className="shrink-0" />
                  <span>
                    <strong>{stats.dueToday}</strong>{' '}
                    {tr('Due Today', 'Maanta Ku Eg', 'مستحق اليوم', 'ዛሬ የሚደርስ')}
                  </span>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className={`inline-flex items-center gap-1.5 ${stats.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                  <AlertCircle size={13} className="shrink-0" />
                  <span>
                    <strong>{stats.overdue}</strong>{' '}
                    {tr('Overdue', 'Waqti Dhaafay', 'متأخر', 'ጊዜው ያለፈበት')}
                  </span>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span>
                    <strong>{stats.completed}</strong>{' '}
                    {tr('Done', 'Dhammaaday', 'مكتمل', 'ተጠናቋል')}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-row items-center gap-3 shrink-0 self-stretch sm:self-auto justify-end">
            {canWrite && (
              <button
                type="button"
                onClick={() => openCreateModal('Note')}
                style={{ backgroundColor: primaryColor }}
                className="h-11 px-4 sm:px-5 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm w-full sm:w-auto"
              >
                <Plus size={17} />
                <span>{tr('New Note / Reminder', 'Ku dar Xusuusin', 'إضافة ملاحظة / تذكير', 'አዲስ ማስታወሻ')}</span>
              </button>
            )}
            <HeaderBannerImage
              badgeText={tr('Notes & Reminders', 'Xusuus-qor & Xasuusin', 'الملاحظات والتذكيرات', 'ማስታወሻ እና አስታዋሽ')}
            />
          </div>
        </div>
      </div>

      {/* Quick Inline Capture Bar */}
      {canWrite && (
        <form
          onSubmit={handleQuickCreate}
          className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 p-3.5 sm:p-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            <div className="flex-1 min-w-0 relative">
              <input
                type="text"
                maxLength={200}
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder={tr(
                  'Quick capture: type a note or reminder and press Enter...',
                  'Qor xusuus-qor ama xasuusin degdeg ah kadibna riix Enter...',
                  'إدخال سريع: اكتب ملاحظة أو تذكيرًا واضغط Enter...',
                  'ፈጣን መመዝገቢያ፡ ማስታወሻ ወይም አስታዋሽ ይጻፉ እና Enter ይጫኑ...'
                )}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <select
                aria-label={tr('Entry Type', 'Nooca', 'النوع', 'ዓይነት')}
                value={quickType}
                onChange={(e) => setQuickType(e.target.value as UserNoteType)}
                className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="Note">{tr('Note', 'Xusuus-qor', 'ملاحظة', 'ማስታወሻ')}</option>
                <option value="Reminder">{tr('Reminder', 'Xasuusin', 'تذكير', 'አስታዋሽ')}</option>
                <option value="Follow-Up">{tr('Follow-Up', 'Dabagal', 'متابعة', 'ክትትል')}</option>
                <option value="Checklist">{tr('Checklist', 'Liis', 'قائمة', 'ዝርዝር')}</option>
              </select>

              <select
                aria-label={tr('Priority', 'Muhiimadda', 'الأولوية', 'ቅድሚያ')}
                value={quickPriority}
                onChange={(e) => setQuickPriority(e.target.value as UserNotePriority)}
                className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="Normal">{tr('Normal', 'Caadi', 'عادي', 'መደበኛ')}</option>
                <option value="Important">{tr('Important', 'Muhiim', 'مهم', 'አስፈላጊ')}</option>
                <option value="Urgent">{tr('Urgent', 'Degdeg ah', 'عاجل', 'አስቸኳይ')}</option>
              </select>

              <input
                type="date"
                aria-label={tr('Reminder Date', 'Taariikhda Xasuusinta', 'تاريخ التذكير', 'የአስታዋሽ ቀን')}
                value={quickDate}
                onChange={(e) => setQuickDate(e.target.value)}
                className="h-11 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />

              {quickDate && (
                <input
                  type="time"
                  aria-label={tr('Reminder Time', 'Waqtiga', 'الوقت', 'ሰዓት')}
                  value={quickTime}
                  onChange={(e) => setQuickTime(e.target.value)}
                  className="h-11 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              )}

              <button
                type="submit"
                disabled={!quickTitle.trim()}
                className="h-11 px-4 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tr('Quick Save', 'Kaydi', 'حفظ سريع', 'አስቀምጥ')}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Workspace Scope Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 self-start shrink-0">
            <button
              type="button"
              onClick={() => setScopeFilter('mine')}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                scopeFilter === 'mine'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Lock size={13} />
              <span>{tr('My Workspace', 'Xusuustayda', 'مساحتي الخاصة', 'የእኔ ማስታወሻ')}</span>
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('team')}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                scopeFilter === 'team'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Globe size={13} />
              <span>{tr('Team Shared', 'Wadaagga Kooxda', 'ملاحظات الفريق', 'የቡድን ማስታወሻ')}</span>
            </button>
          </div>

          {/* Search & View Switcher */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto lg:flex-1 lg:justify-end">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] lg:max-w-sm">
              <Search
                size={16}
                className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={tr(
                  'Search notes, reminders, or tasks...',
                  'Raadi xusuus-qor, xasuusin, ama hawlo...',
                  'ابحث في الملاحظات أو التذكيرات...',
                  'ማስታወሻዎችን ወይም አስታዋሾችን ይፈልጉ...'
                )}
                className={`w-full h-10 ${isRTL ? 'pr-10 pl-9' : 'pl-10 pr-9'} rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30`}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer`}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Card / Table View Toggle */}
            <div
              role="group"
              aria-label={tr('View layout', 'Habka Muuqaalka', 'طريقة العرض', 'የእይታ ሁኔታ')}
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 shrink-0"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
                title={tr('Card View', 'Muuqaalka Kaarka', 'عرض البطاقات', 'የካርድ እይታ')}
                className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid size={14} />
                <span className="hidden sm:inline">{tr('Cards', 'Kaarar', 'بطاقات', 'ካርዶች')}</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'table'}
                onClick={() => setViewMode('table')}
                title={tr('Table View', 'Muuqaalka Shaxda', 'عرض الجدول', 'የሰንጠረዥ እይታ')}
                className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List size={14} />
                <span className="hidden sm:inline">{tr('Table', 'Shax', 'جدول', 'ሰንጠረዥ')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pt-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {filterTabs.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                style={active ? { backgroundColor: primaryColor } : undefined}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/70'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className={`tabular-nums text-[11px] ${active ? 'text-white/85' : 'text-slate-400'}`}>
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Overdue / Due Today Reminder Alert Line (only if any active reminders due) */}
      {(stats.overdue > 0 || stats.dueToday > 0) && categoryFilter !== 'completed' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-xs font-semibold text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Bell size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              {stats.overdue > 0 &&
                tr(
                  `${stats.overdue} reminder(s) overdue`,
                  `${stats.overdue} xasuusin oo waqtigoodu dhaafay`,
                  `${stats.overdue} تذكير متأخر`,
                  `${stats.overdue} ጊዜው ያለፈበት አስታዋሽ`
                )}
              {stats.overdue > 0 && stats.dueToday > 0 ? ' · ' : ''}
              {stats.dueToday > 0 &&
                tr(
                  `${stats.dueToday} due today`,
                  `${stats.dueToday} maanta ku eg`,
                  `${stats.dueToday} مستحق اليوم`,
                  `${stats.dueToday} ዛሬ የሚደርስ`
                )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCategoryFilter('Reminder')}
            className="text-amber-700 dark:text-amber-300 underline underline-offset-2 hover:opacity-80 cursor-pointer whitespace-nowrap"
          >
            {tr('Filter Reminders', 'Muuji Xasuusinta', 'عرض التذكيرات', 'አስታዋሾችን አሳይ')}
          </button>
        </div>
      )}

      {/* Notes Grid or Empty State */}
      {filteredNotes.length === 0 ? (
        <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 p-10 sm:p-14 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400">
            <NotebookPen size={26} />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {searchTerm || categoryFilter !== 'all'
                ? tr('No matching notes found', 'Wax xusuus ah lagama helin', 'لا توجد ملاحظات مطابقة', 'ምንም ተዛማጅ ማስታወሻ አልተገኘም')
                : scopeFilter === 'team'
                ? tr('No shared team notes yet', 'Weli ma jiraan xusuus kooxeed la wadaagay', 'لا توجد ملاحظات مشتركة للفريق بعد', 'ገና የጋራ የቡድን ማስታወሻዎች የሉም')
                : tr('Your workspace is clean', 'Xusuus-qorkaagu wuu nadiif yahay', 'مساحة عملك فارغة الآن', 'የስራ ቦታዎ ባዶ ነው')}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {searchTerm || categoryFilter !== 'all'
                ? tr(
                    'Try clearing your search or switching filters to see saved items.',
                    'Isku day inaad nadiifiso raadinta ama beddesho qaybaha.',
                    'حاول مسح البحث أو تغيير الفلاتر لعرض العناصر المحفوظة.',
                    'የተቀመጡ ንጥሎችን ለማየት ፍለጋውን ያጽዱ ወይም ማጣሪያውን ይቀይሩ።'
                  )
                : tr(
                    'Create your first note, follow-up reminder, or checklist to stay organized across shifts.',
                    'Abuur xusuustaada kowaad, xasuusinta dabagalka, ama liiska hubinta si aad hawlahaaga u habayso.',
                    'أنشئ ملاحظتك الأولى أو تذكير المتابعة أو قائمة المهام للبقاء منظمًا.',
                    'ስራዎችዎን በአግባቡ ለመከታተል የመጀመሪያውን ማስታወሻ ወይም አስታዋሽ ይፍጠሩ።'
                  )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {(searchTerm || categoryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCategoryFilter('all');
                }}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                {tr('Reset Filters', 'Nadiifi Shaandhaynta', 'إعادة ضبط الفلاتر', 'ማጣሪያዎችን አጽዳ')}
              </button>
            )}
            {canWrite && (
              <button
                type="button"
                onClick={() => openCreateModal('Note')}
                style={{ backgroundColor: primaryColor }}
                className="h-10 px-4 rounded-xl text-white text-xs font-bold inline-flex items-center gap-2 hover:opacity-95 cursor-pointer"
              >
                <Plus size={15} />
                <span>{tr('Create First Entry', 'Abuur Xusuus Cusub', 'إنشاء أول ملاحظة', 'የመጀመሪያ ማስታወሻ ፍጠር')}</span>
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const TypeIcon = getTypeIcon(note.type);
            const timing = getReminderTiming(note);
            const editable = canModifyNote(note);
            const checklist = Array.isArray(note.checklistItems) ? note.checklistItems : [];
            const doneCount = checklist.filter((i) => i.done).length;

            return (
              <article
                key={note.id}
                className={`bg-white dark:bg-slate-800/90 rounded-2xl border transition-colors flex flex-col justify-between p-4 sm:p-5 ${
                  note.isPinned && !note.isCompleted
                    ? 'border-blue-300 dark:border-blue-700/80'
                    : timing === 'overdue'
                    ? 'border-rose-300 dark:border-rose-800/80'
                    : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                } ${note.isCompleted ? 'opacity-75' : ''}`}
              >
                <div className="space-y-3">
                  {/* Card Top Row: Complete checkbox + Type/Priority metadata text + Pin/Action icons */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        disabled={!editable}
                        onClick={() => handleToggleComplete(note)}
                        aria-label={
                          note.isCompleted
                            ? tr('Mark incomplete', 'Ka noqo dhammaystirka', 'تحديد كغير مكتمل', 'ያልተጠናቀቀ ምልክት')
                            : tr('Mark complete', 'Calaamadee in la dhammeeyay', 'تحديد كمكتمل', 'እንደተጠናቀቀ ምልክት')
                        }
                        className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          note.isCompleted
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-blue-500 text-transparent hover:text-blue-500'
                        } ${editable ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                      >
                        <Check size={14} strokeWidth={2.5} />
                      </button>

                      <div className="min-w-0 flex-1">
                        {/* Unboxed metadata row with · separator */}
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                            <TypeIcon size={12} />
                            <span>{getTypeLabel(note.type)}</span>
                          </span>

                          {note.priority !== 'Normal' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1 ${
                                  note.priority === 'Urgent'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {note.priority === 'Urgent' ? <AlertTriangle size={11} /> : <Flag size={11} />}
                                <span>{getPriorityLabel(note.priority)}</span>
                              </span>
                            </>
                          )}

                          {note.visibility === 'Team' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                <Globe size={11} />
                                <span>{tr('Team', 'Kooxda', 'الفريق', 'ቡድን')}</span>
                              </span>
                            </>
                          )}
                        </div>

                        <h3
                          onClick={() => setViewingNote(note)}
                          className={`mt-1 text-sm sm:text-base font-bold leading-snug cursor-pointer hover:underline underline-offset-2 break-words ${
                            note.isCompleted
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {note.title}
                        </h3>
                      </div>
                    </div>

                    {/* Action Icons (Pin, View) */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      {editable && (
                        <button
                          type="button"
                          onClick={() => handleTogglePin(note)}
                          title={note.isPinned ? tr('Unpin', 'Ka fur', 'إلغاء التثبيت', 'ንቀል') : tr('Pin to top', 'Ku xidh kore', 'تثبيت بالأعلى', 'ከላይ ስካ')}
                          aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                            note.isPinned
                              ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                          }`}
                        >
                          {note.isPinned ? <Pin size={15} className="fill-current" /> : <Pin size={15} />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewingNote(note)}
                        title={tr('View Details', 'Eeg Faahfaahinta', 'عرض التفاصيل', 'ዝርዝር ይመልከቱ')}
                        aria-label="View note details"
                        className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                      >
                        <Eye size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Body Content */}
                  {note.content && (
                    <p
                      onClick={() => setViewingNote(note)}
                      className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line line-clamp-4 cursor-pointer break-words"
                    >
                      {note.content}
                    </p>
                  )}

                  {/* Inline Interactive Checklist Preview */}
                  {checklist.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{tr('Checklist', 'Liis Hubin', 'قائمة المهام', 'ዝርዝር')}</span>
                        <span>
                          {doneCount}/{checklist.length}
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {checklist.slice(0, 4).map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              disabled={!editable}
                              onClick={() => handleToggleInlineChecklist(note, item.id)}
                              className={`w-full flex items-start gap-2 text-start py-1 px-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors ${
                                editable ? 'cursor-pointer' : 'cursor-default'
                              }`}
                            >
                              <span
                                className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  item.done
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600'
                                }`}
                              >
                                {item.done && <Check size={11} strokeWidth={2.5} />}
                              </span>
                              <span
                                className={`text-xs leading-snug break-words ${
                                  item.done
                                    ? 'line-through text-slate-400 dark:text-slate-500'
                                    : 'text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {item.text}
                              </span>
                            </button>
                          </li>
                        ))}
                        {checklist.length > 4 && (
                          <li className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 px-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => setViewingNote(note)}
                              className="hover:underline cursor-pointer"
                            >
                              +{checklist.length - 4}{' '}
                              {tr('more items', 'shay oo kale', 'عناصر إضافية', 'ተጨማሪ ንጥሎች')}
                            </button>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Card Footer: Due Date / Updated + Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium tabular-nums">
                    {note.reminderDate ? (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          timing === 'overdue'
                            ? 'text-rose-600 dark:text-rose-400'
                            : timing === 'today'
                            ? 'text-amber-600 dark:text-amber-400'
                            : note.isCompleted
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {timing === 'overdue' ? (
                          <AlertCircle size={12} />
                        ) : timing === 'today' ? (
                          <Clock size={12} />
                        ) : (
                          <Calendar size={12} />
                        )}
                        <span>
                          {timing === 'overdue'
                            ? tr('Overdue', 'Waqti Dhaafay', 'متأخر', 'ጊዜው ያለፈበት')
                            : timing === 'today'
                            ? tr('Today', 'Maanta', 'اليوم', 'ዛሬ')
                            : formatDisplayDate(note.reminderDate)}
                          {note.reminderTime ? ` · ${note.reminderTime}` : ''}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500">
                        {formatDisplayDate(note.updatedAt || note.createdAt)}
                      </span>
                    )}

                    {scopeFilter === 'team' && note.authorName && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
                          {note.authorName}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Quick Card Footer Buttons */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyNote(note)}
                      title={tr('Copy text', 'Koobi qoraalka', 'نسخ النص', 'ጽሑፉን ቅዳ')}
                      aria-label="Copy note text"
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                    >
                      <Copy size={14} />
                    </button>
                    {editable && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(note)}
                          title={tr('Edit', 'Wax ka beddel', 'تعديل', 'አርትዕ')}
                          aria-label="Edit note"
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingNote(note)}
                          title={tr('Delete', 'Tirtir', 'حذف', 'ሰርዝ')}
                          aria-label="Delete note"
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-700/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th scope="col" className="w-12 px-4 py-3 text-center">
                    <span className="sr-only">{tr('Done', 'Dhammaaday', 'مكتمل', 'ተጠናቋል')}</span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-start min-w-[240px]">
                    {tr('Note & Details', 'Xusuusta & Faahfaahinta', 'الملاحظة والتفاصيل', 'ማስታወሻ እና ዝርዝር')}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                    {tr('Category', 'Qaybta', 'الفئة', 'ዓይነት')}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                    {tr('Priority', 'Muhiimadda', 'الأولوية', 'ቅድሚያ')}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                    {tr('Schedule / Updated', 'Jadwalka / Cusboonaysiinta', 'الموعد / التحديث', 'መርሃ ግብር / የታደሰበት')}
                  </th>
                  {scopeFilter === 'team' && (
                    <th scope="col" className="px-4 py-3 text-start whitespace-nowrap">
                      {tr('Author', 'Qoraaga', 'الكاتب', 'ጸሐፊ')}
                    </th>
                  )}
                  <th scope="col" className="px-4 py-3 text-end whitespace-nowrap">
                    {tr('Actions', 'Tallaabooyinka', 'الإجراءات', 'እርምጃዎች')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 text-xs sm:text-sm">
                {filteredNotes.map((note) => {
                  const TypeIcon = getTypeIcon(note.type);
                  const timing = getReminderTiming(note);
                  const editable = canModifyNote(note);
                  const checklist = Array.isArray(note.checklistItems) ? note.checklistItems : [];
                  const doneCount = checklist.filter((i) => i.done).length;

                  return (
                    <tr
                      key={note.id}
                      className={`group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/40 ${
                        note.isCompleted ? 'opacity-70' : ''
                      } ${
                        timing === 'overdue' && !note.isCompleted
                          ? 'bg-rose-50/35 dark:bg-rose-950/15'
                          : note.isPinned && !note.isCompleted
                          ? 'bg-blue-50/30 dark:bg-blue-950/10'
                          : ''
                      }`}
                    >
                      {/* Complete Checkbox */}
                      <td className="px-4 py-3.5 text-center align-top">
                        <button
                          type="button"
                          disabled={!editable}
                          onClick={() => handleToggleComplete(note)}
                          aria-label={
                            note.isCompleted
                              ? tr('Mark incomplete', 'Ka noqo dhammaystirka', 'تحديد كغير مكتمل', 'ያልተጠናቀቀ ምልክት')
                              : tr('Mark complete', 'Calaamadee in la dhammeeyay', 'تحديد كمكتمل', 'እንደተጠናቀቀ ምልክት')
                          }
                          className={`mt-0.5 w-6 h-6 rounded-lg border inline-flex items-center justify-center transition-colors ${
                            note.isCompleted
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-slate-600 hover:border-blue-500 text-transparent hover:text-blue-500'
                          } ${editable ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                        >
                          <Check size={14} strokeWidth={2.5} />
                        </button>
                      </td>

                      {/* Title & Summary */}
                      <td className="px-4 py-3.5 align-top max-w-md">
                        <div className="flex items-start gap-2 min-w-0">
                          {note.isPinned && !note.isCompleted && (
                            <Pin
                              size={13}
                              className="mt-1 text-blue-600 dark:text-blue-400 fill-current shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => setViewingNote(note)}
                              className={`text-start font-bold leading-snug hover:underline underline-offset-2 cursor-pointer break-words ${
                                note.isCompleted
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {note.title}
                            </button>

                            {note.content && (
                              <p
                                onClick={() => setViewingNote(note)}
                                className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1 cursor-pointer break-words"
                              >
                                {note.content}
                              </p>
                            )}

                            {checklist.length > 0 && (
                              <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                <CheckSquare size={12} className="text-blue-500 shrink-0" />
                                <span>
                                  {doneCount}/{checklist.length}{' '}
                                  {tr('tasks done', 'hawlood dhammaaday', 'مهام مكتملة', 'ተግባራት ተጠናቀዋል')}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category & Visibility */}
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <div className="flex flex-col gap-0.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                            <TypeIcon size={13} className="text-slate-400 shrink-0" />
                            <span>{getTypeLabel(note.type)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {note.visibility === 'Team' ? <Globe size={11} className="text-blue-500" /> : <Lock size={11} />}
                            <span>
                              {note.visibility === 'Team'
                                ? tr('Team', 'Kooxda', 'الفريق', 'ቡድን')
                                : tr('Private', 'Gaar ah', 'خاص', 'የግል')}
                            </span>
                          </span>
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            note.priority === 'Urgent'
                              ? 'text-rose-600 dark:text-rose-400'
                              : note.priority === 'Important'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400 font-medium'
                          }`}
                        >
                          {note.priority === 'Urgent' ? (
                            <AlertTriangle size={13} />
                          ) : note.priority === 'Important' ? (
                            <Flag size={13} />
                          ) : null}
                          <span>{getPriorityLabel(note.priority)}</span>
                        </span>
                      </td>

                      {/* Reminder / Updated Date */}
                      <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs tabular-nums">
                        {note.reminderDate ? (
                          <span
                            className={`inline-flex items-center gap-1.5 font-semibold ${
                              timing === 'overdue'
                                ? 'text-rose-600 dark:text-rose-400'
                                : timing === 'today'
                                ? 'text-amber-600 dark:text-amber-400'
                                : note.isCompleted
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {timing === 'overdue' ? (
                              <AlertCircle size={13} />
                            ) : timing === 'today' ? (
                              <Clock size={13} />
                            ) : (
                              <Calendar size={13} className="text-slate-400" />
                            )}
                            <span>
                              {timing === 'overdue'
                                ? tr('Overdue', 'Waqti Dhaafay', 'متأخر', 'ጊዜው ያለፈበት')
                                : timing === 'today'
                                ? tr('Today', 'Maanta', 'اليوم', 'ዛሬ')
                                : formatDisplayDate(note.reminderDate)}
                              {note.reminderTime ? ` · ${note.reminderTime}` : ''}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">
                            {formatDisplayDate(note.updatedAt || note.createdAt)}
                          </span>
                        )}
                      </td>

                      {/* Author (Team scope) */}
                      {scopeFilter === 'team' && (
                        <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs font-medium text-slate-600 dark:text-slate-300">
                          {note.authorName || '—'}
                        </td>
                      )}

                      {/* Actions */}
                      <td className="px-4 py-3.5 align-top text-end whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {editable && (
                            <button
                              type="button"
                              onClick={() => handleTogglePin(note)}
                              title={note.isPinned ? tr('Unpin', 'Ka fur', 'إلغاء التثبيت', 'ንቀል') : tr('Pin to top', 'Ku xidh kore', 'تثبيت بالأعلى', 'ከላይ ስካ')}
                              aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                                note.isPinned
                                  ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                              }`}
                            >
                              {note.isPinned ? <Pin size={14} className="fill-current" /> : <Pin size={14} />}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingNote(note)}
                            title={tr('View Details', 'Eeg Faahfaahinta', 'عرض التفاصيل', 'ዝርዝር ይመልከቱ')}
                            aria-label="View note details"
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyNote(note)}
                            title={tr('Copy text', 'Koobi qoraalka', 'نسخ النص', 'ጽሑፉን ቅዳ')}
                            aria-label="Copy note text"
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                          >
                            <Copy size={14} />
                          </button>
                          {editable && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(note)}
                                title={tr('Edit', 'Wax ka beddel', 'تعديل', 'አርትዕ')}
                                aria-label="Edit note"
                                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingNote(note)}
                                title={tr('Delete', 'Tirtir', 'حذف', 'ሰርዝ')}
                                aria-label="Delete note"
                                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isEditorOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[115] flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  {editingNote
                    ? tr('Edit Note / Reminder', 'Wax ka beddel Xusuusta', 'تعديل الملاحظة / التذكير', 'ማስታወሻውን አርትዕ')
                    : tr('New Note / Reminder', 'Abuur Xusuus / Xasuusin', 'ملاحظة أو تذكير جديد', 'አዲስ ማስታወሻ / አስታዋሽ')}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  aria-label="Close modal"
                  className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveModal} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
                {formError && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {tr('Title', 'Cinwaanka', 'العنوان', 'ርዕስ')} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    autoFocus
                    value={formState.title}
                    onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                    placeholder={tr(
                      'e.g., Follow up on patient cardiology report',
                      'Tusaale: Dabagalka warbixinta bukaanka',
                      'مثال: متابعة تقرير المريض الطبي',
                      'ምሳሌ፡ የታካሚውን ምርመራ ውጤት መከታተል'
                    )}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>

                {/* Type, Priority, Visibility Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tr('Type', 'Nooca', 'النوع', 'ዓይነት')}
                    </label>
                    <select
                      value={formState.type}
                      onChange={(e) => setFormState((p) => ({ ...p, type: e.target.value as UserNoteType }))}
                      className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    >
                      <option value="Note">{tr('Note', 'Xusuus-qor', 'ملاحظة', 'ማስታወሻ')}</option>
                      <option value="Reminder">{tr('Reminder', 'Xasuusin', 'تذكير', 'አስታዋሽ')}</option>
                      <option value="Follow-Up">{tr('Follow-Up', 'Dabagal', 'متابعة', 'ክትትል')}</option>
                      <option value="Checklist">{tr('Checklist', 'Liis Hubin', 'قائمة مهام', 'የማረጋገጫ ዝርዝር')}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tr('Priority', 'Muhiimadda', 'الأولوية', 'ቅድሚያ')}
                    </label>
                    <select
                      value={formState.priority}
                      onChange={(e) => setFormState((p) => ({ ...p, priority: e.target.value as UserNotePriority }))}
                      className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    >
                      <option value="Normal">{tr('Normal', 'Caadi', 'عادي', 'መደበኛ')}</option>
                      <option value="Important">{tr('Important', 'Muhiim', 'مهم', 'አስፈላጊ')}</option>
                      <option value="Urgent">{tr('Urgent', 'Degdeg ah', 'عاجل', 'አስቸኳይ')}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tr('Visibility', 'Aragtida', 'الخصوصية', 'ታይነት')}
                    </label>
                    <select
                      value={formState.visibility}
                      onChange={(e) => setFormState((p) => ({ ...p, visibility: e.target.value as UserNoteVisibility }))}
                      className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    >
                      <option value="Private">{tr('Private (Only Me)', 'Gaar ah (Aniga Keliya)', 'خاص (لي فقط)', 'የግል (ለእኔ ብቻ)')}</option>
                      <option value="Team">{tr('Team Shared', 'Wadaagga Kooxda', 'مشترك للفريق', 'ለቡድን የተጋራ')}</option>
                    </select>
                  </div>
                </div>

                {/* Optional Reminder Date & Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tr('Reminder Date (Optional)', 'Taariikhda Xasuusinta', 'تاريخ التذكير (اختياري)', 'የአስታዋሽ ቀን (አማራጭ)')}
                    </label>
                    <input
                      type="date"
                      value={formState.reminderDate}
                      onChange={(e) => setFormState((p) => ({ ...p, reminderDate: e.target.value }))}
                      className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tr('Reminder Time (Optional)', 'Waqtiga Xasuusinta', 'وقت التذكير (اختياري)', 'የአስታዋሽ ሰዓት (አማራጭ)')}
                    </label>
                    <input
                      type="time"
                      value={formState.reminderTime}
                      onChange={(e) => setFormState((p) => ({ ...p, reminderTime: e.target.value }))}
                      className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                {/* Notes / Content */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {tr('Details / Notes', 'Faahfaahinta Qoraalka', 'التفاصيل / الملاحظات', 'ዝርዝር ማስታወሻ')}
                  </label>
                  <textarea
                    rows={4}
                    maxLength={8000}
                    value={formState.content}
                    onChange={(e) => setFormState((p) => ({ ...p, content: e.target.value }))}
                    placeholder={tr(
                      'Write clear instructions, patient follow-up points, or personal reminders...',
                      'Qor faahfaahin cad, qodobbada dabagalka, ama xasuusin...',
                      'اكتب التفاصيل أو نقاط المتابعة أو التذكيرات...',
                      'ግልጽ ዝርዝሮችን፣ የክትትል ነጥቦችን ወይም ማስታወሻዎችን ይጻፉ...'
                    )}
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-y"
                  />
                </div>

                {/* Checklist Builder */}
                {(formState.type === 'Checklist' || formState.checklistItems.length > 0) && (
                  <div className="space-y-2.5 pt-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tr('Checklist Items', 'Qodobbada Liiska', 'عناصر القائمة', 'የማረጋገጫ ዝርዝር ንጥሎች')}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={newChecklistText}
                        onChange={(e) => setNewChecklistText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddChecklistItem();
                          }
                        }}
                        placeholder={tr('Add a task item and press Add...', 'Ku dar shay cusub...', 'أضف عنصرًا...', 'አዲስ ተግባር ያክሉ...')}
                        className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                      <button
                        type="button"
                        onClick={handleAddChecklistItem}
                        className="h-10 px-3.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 cursor-pointer shrink-0"
                      >
                        {tr('Add', 'Ku dar', 'إضافة', 'ጨምር')}
                      </button>
                    </div>

                    {formState.checklistItems.length > 0 && (
                      <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                        {formState.checklistItems.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((prev) => ({
                                  ...prev,
                                  checklistItems: prev.checklistItems.map((c) =>
                                    c.id === item.id ? { ...c, done: !c.done } : c
                                  ),
                                }))
                              }
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
                            >
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  item.done
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600'
                                }`}
                              >
                                {item.done && <Check size={11} strokeWidth={2.5} />}
                              </span>
                              <span
                                className={`text-xs sm:text-sm truncate ${
                                  item.done
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {item.text}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((prev) => ({
                                  ...prev,
                                  checklistItems: prev.checklistItems.filter((c) => c.id !== item.id),
                                }))
                              }
                              aria-label="Remove checklist item"
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <X size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* Pin & Complete Checkboxes */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.isPinned}
                      onChange={(e) => setFormState((p) => ({ ...p, isPinned: e.target.checked }))}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <Pin size={13} />
                    <span>{tr('Pin to top', 'Ku xidh kore', 'تثبيت في الأعلى', 'ከላይ ስካ')}</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.isCompleted}
                      onChange={(e) => setFormState((p) => ({ ...p, isCompleted: e.target.checked }))}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <CheckSquare size={13} />
                    <span>{tr('Mark as done', 'U calaamadee dhammaystir', 'تحديد كمكتمل', 'እንደተጠናቀቀ ምልክት')}</span>
                  </label>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
                    className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor }}
                    className="h-10 px-5 rounded-xl text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer"
                  >
                    {editingNote
                      ? tr('Save Changes', 'Kaydi Isbeddelka', 'حفظ التغييرات', 'ለውጦችን አስቀምጥ')
                      : tr('Save Entry', 'Kaydi', 'حفظ', 'አስቀምጥ')}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* View Full Note Modal */}
      {viewingNote &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <span>{getTypeLabel(viewingNote.type)}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        viewingNote.priority === 'Urgent'
                          ? 'text-rose-600 dark:text-rose-400'
                          : viewingNote.priority === 'Important'
                          ? 'text-amber-600 dark:text-amber-400'
                          : ''
                      }
                    >
                      {getPriorityLabel(viewingNote.priority)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {viewingNote.visibility === 'Team'
                        ? tr('Team Shared', 'Kooxda', 'الفريق', 'ቡድን')
                        : tr('Private', 'Gaar ah', 'خاص', 'የግል')}
                    </span>
                  </div>
                  <h2
                    className={`text-lg font-extrabold break-words ${
                      viewingNote.isCompleted
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {viewingNote.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingNote(null)}
                  aria-label="Close view modal"
                  className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
                {(viewingNote.reminderDate || viewingNote.authorName) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {viewingNote.reminderDate && (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                        <Calendar size={13} />
                        <span>
                          {formatDisplayDate(viewingNote.reminderDate)}
                          {viewingNote.reminderTime ? ` · ${viewingNote.reminderTime}` : ''}
                        </span>
                      </span>
                    )}
                    {viewingNote.reminderDate && viewingNote.authorName && (
                      <span aria-hidden="true">·</span>
                    )}
                    {viewingNote.authorName && (
                      <span>
                        {tr('By', 'Qoray', 'بواسطة', 'በ')} {viewingNote.authorName}
                      </span>
                    )}
                  </div>
                )}

                {viewingNote.content ? (
                  <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                    {viewingNote.content}
                  </div>
                ) : (
                  (!viewingNote.checklistItems || viewingNote.checklistItems.length === 0) && (
                    <p className="text-xs italic text-slate-400">
                      {tr('No additional notes written.', 'Qoraal dheeraad ah lama gelin.', 'لا توجد تفاصيل إضافية.', 'ተጨማሪ ማስታወሻ አልተጻፈም።')}
                    </p>
                  )
                )}

                {viewingNote.checklistItems && viewingNote.checklistItems.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      {tr('Checklist', 'Liiska Hubinta', 'قائمة المهام', 'ዝርዝር')} (
                      {viewingNote.checklistItems.filter((c) => c.done).length}/
                      {viewingNote.checklistItems.length})
                    </p>
                    <ul className="space-y-1.5">
                      {viewingNote.checklistItems.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            disabled={!canModifyNote(viewingNote)}
                            onClick={() => handleToggleInlineChecklist(viewingNote, item.id)}
                            className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 text-start ${
                              canModifyNote(viewingNote) ? 'cursor-pointer hover:border-blue-400' : 'cursor-default'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                item.done
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {item.done && <Check size={11} strokeWidth={2.5} />}
                            </span>
                            <span
                              className={`text-sm break-words ${
                                item.done
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {item.text}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {canModifyNote(viewingNote) && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(viewingNote)}
                        className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 size={14} className="text-emerald-600" />
                        <span>
                          {viewingNote.isCompleted
                            ? tr('Reopen', 'Dib u fur', 'إعادة فتح', 'እንደገና ክፈት')
                            : tr('Mark Done', 'Dhammee', 'إكمال', 'ጨርስ')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePin(viewingNote)}
                        className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {viewingNote.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                        <span>
                          {viewingNote.isPinned
                            ? tr('Unpin', 'Ka fur', 'إلغاء التثبيت', 'ንቀል')
                            : tr('Pin', 'Xidh', 'تثبيت', 'ስካ')}
                        </span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyNote(viewingNote)}
                    className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy size={14} />
                    <span>{tr('Copy', 'Koobi', 'نسخ', 'ቅዳ')}</span>
                  </button>
                  {canModifyNote(viewingNote) && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const target = viewingNote;
                          setViewingNote(null);
                          openEditModal(target);
                        }}
                        style={{ backgroundColor: primaryColor }}
                        className="h-9 px-3.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 cursor-pointer"
                      >
                        <Edit3 size={14} />
                        <span>{tr('Edit', 'Wax ka beddel', 'تعديل', 'አርትዕ')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingNote(viewingNote)}
                        className="h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/70 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>{tr('Delete', 'Tirtir', 'حذف', 'ሰርዝ')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Safe In-App Delete Confirmation Modal */}
      {deletingNote &&
        createPortal(
          <div
            className="fixed inset-0 z-[125] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 size={20} />
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {tr('Delete Note?', 'Ma tirtirtaa xusuustan?', 'هل تريد حذف الملاحظة؟', 'ማስታወሻውን ይሰረዝ?')}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 break-words">
                    {tr(
                      `Are you sure you want to permanently delete "${deletingNote.title}"?`,
                      `Ma hubtaa inaad si joogto ah u tirtirto "${deletingNote.title}"?`,
                      `هل أنت متأكد أنك تريد حذف "${deletingNote.title}" نهائيًا؟`,
                      `"${deletingNote.title}"ን በቋሚነት መሰረዝ ይፈልጋሉ?`
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingNote(null)}
                  className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteNote}
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  {tr('Confirm Delete', 'Haa, Tirtir', 'تأكيد الحذف', 'አዎ፣ ሰርዝ')}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
