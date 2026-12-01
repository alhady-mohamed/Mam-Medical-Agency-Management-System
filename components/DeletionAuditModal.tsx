import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ShieldAlert, AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { useData } from '../services/dataService';
import { DeletionRequest } from '../types';

export interface DeletionAuditTarget {
  entityType: DeletionRequest['entityType'];
  entityId: string;
  entityName: string;
  subtitle?: string;
  parentEntityId?: string;
  attachmentIds?: string[];
}

interface DeletionAuditModalProps {
  target: DeletionAuditTarget | null;
  onClose: () => void;
  onSubmitted?: (target: DeletionAuditTarget) => void;
}

export const DeletionAuditModal: React.FC<DeletionAuditModalProps> = ({
  target,
  onClose,
  onSubmitted
}) => {
  const { deletionRequests, requestDeletion, addNotification, theme } = useData();
  const lang = theme.language || 'en';
  const isSo = lang === 'so';
  const isAr = lang === 'ar';
  const isAm = lang === 'am';

  const tr = (en: string, so: string, ar: string, am: string) => {
    if (isSo) return so;
    if (isAr) return ar;
    if (isAm) return am;
    return en;
  };

  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (target) {
      setReason('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [target?.entityType, target?.entityId]);

  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, isSubmitting, onClose]);

  if (!target || typeof document === 'undefined') return null;

  const alreadyPending = (deletionRequests || []).some(
    req =>
      req.status === 'Pending' &&
      req.entityType === target.entityType &&
      req.entityId === target.entityId
  );

  const getTargetTypeLabel = (entityType: DeletionRequest['entityType']) => {
    switch (entityType) {
      case 'Appointment':
        return tr('Target Appointment Record', 'Ballanta La Tirtirayo', 'سجل الموعد المستهدف', 'የቀጠሮ መዝገብ');
      case 'Translator':
        return tr('Target Medical Interpreter', 'Turjubaanka La Tirtirayo', 'المترجم الطبي المستهدف', 'የህክምና ተርጓሚ መዝገብ');
      case 'Hospital':
        return tr('Target Hospital Record', 'Cisbitaalka La Tirtirayo', 'المستشفى المستهدف', 'የሆስፒታል መዝገብ');
      case 'Doctor':
        return tr('Target Specialist Doctor', 'Dhakhtarka La Tirtirayo', 'الطبيب المستهدف', 'የስፔሻሊስት ሐኪም መዝገብ');
      case 'Patient':
        return tr('Target Patient Record', 'Bukaanka La Tirtirayo', 'سجل المريض المستهدف', 'የታካሚ መዝገብ');
      case 'PatientCaseGroup':
        return tr('Target Case Submission', 'Kiiska La Tirtirayo', 'ملف الحالة المستهدف', 'የጉዳይ ፋይሎች');
      case 'PatientAttachment':
        return tr('Target Clinical Document', 'Faylka La Tirtirayo', 'المستند المستهدف', 'የህክምና ሰነድ');
      case 'Finance':
        return tr('Target Financial / Payroll Voucher', 'Diiwaanka Maaliyadda La Tirtirayo', 'القيد المالي المستهدف', 'የፋይናንስ መዝገብ');
      case 'Instructor':
        return tr('Target HR Employee Record', 'Shaqaalaha La Tirtirayo', 'سجل الموظف المستهدف', 'የሰራተኛ መዝገብ');
      case 'StaffAttendance':
        return tr('Target Staff Attendance Log', 'Diiwaanka Joogitaanka La Tirtirayo', 'سجل الحضور المستهدف', 'የመገኘት መዝገብ');
      case 'LeaveRequest':
        return tr('Target Leave Request', 'Codsiga Fasaxa La Tirtirayo', 'طلب الإجازة المستهدف', 'የእረፍት ጥያቄ');
      case 'JobVacancy':
        return tr('Target Job Vacancy', 'Booska Shaqada La Tirtirayo', 'الوظيفة الشاغرة المستهدفة', 'የስራ ማስታወቂያ');
      default:
        return tr('Target Record', 'Xogta La Tirtirayo', 'السجل المستهدف', 'የታለመ መዝገብ');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = reason.trim();
    if (alreadyPending) {
      setError(
        tr(
          'A deletion request for this record is already pending Admin approval in Notifications → Deletion Audit.',
          'Codsi tirtir ah oo xogtan ku saabsan ayaa horey ugu jira Notifications → Deletion Audit oo sugaya oggolaanshaha Admin-ka.',
          'يوجد بالفعل طلب حذف معلق لهذا السجل في الإشعارات ← تدقيق الحذف.',
          'የዚህ መዝገብ የመሰረዝ ጥያቄ ቀድሞውኑ በመጠባበቅ ላይ ነው።'
        )
      );
      return;
    }

    if (trimmed.length < 3) {
      setError(
        tr(
          'Please enter a clear reason for deletion (at least 3 characters).',
          'Fadlan geli sabab cad oo aad u tirtirayso (ugu yaraan 3 xaraf).',
          'يرجى كتابة سبب واضح للحذف (3 أحرف على الأقل).',
          'እባክዎ ግልጽ የመሰረዝ ምክንያት ያስገቡ (ቢያንስ 3 ቁምፊዎች)።'
        )
      );
      return;
    }

    setIsSubmitting(true);
    try {
      requestDeletion({
        entityType: target.entityType,
        entityId: target.entityId,
        entityName: target.entityName,
        reason: trimmed,
        ...(target.parentEntityId ? { parentEntityId: target.parentEntityId } : {}),
        ...(target.attachmentIds ? { attachmentIds: target.attachmentIds } : {})
      });

      addNotification({
        title: tr('Sent to Deletion Audit', 'Waxaa Loo Diray Deletion Audit', 'تم الإرسال إلى تدقيق الحذف', 'ወደ ስረዛ ኦዲት ተልኳል'),
        message: tr(
          `Deletion request for "${target.entityName}" is waiting for Admin approval in Notifications → Deletion Audit.`,
          `Codsiga tirtiridda "${target.entityName}" wuxuu ku jiraa Notifications → Deletion Audit isagoo sugaya oggolaanshaha Admin-ka.`,
          `طلب حذف "${target.entityName}" بانتظار موافقة المشرف في الإشعارات ← تدقيق الحذف.`,
          `የ"${target.entityName}" የመሰረዝ ጥያቄ የአስተዳዳሪ ማረጋገጫ በመጠባበቅ ላይ ነው።`
        ),
        type: 'warning'
      });

      onSubmitted?.(target);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deletion-audit-modal-title"
      dir={isAr ? 'rtl' : 'ltr'}
      onClick={e => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[10050] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between gap-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
              <ShieldAlert size={22} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                {tr('Protected Deletion Audit', 'Nidaamka Baaritaanka Tirtiridda', 'نظام تدقيق الحذف المحمي', 'የተጠበቀ የመሰረዝ ኦዲት')}
              </div>
              <h3 id="deletion-audit-modal-title" className="text-base font-black text-white truncate">
                {tr('Request Record Deletion', 'Codso Tirtiridda Xogta', 'طلب حذف السجل', 'የመዝገብ ስረዛ ጥያቄ')}
              </h3>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label={tr('Close deletion audit modal', 'Xir daaqadda codsiga tirtiridda', 'إغلاق نافذة تدقيق الحذف', 'ዝጋ')}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {/* Target Info Card */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {getTargetTypeLabel(target.entityType)}
              </div>
              <div className="text-sm font-black text-slate-900 dark:text-white break-words">
                {target.entityName}
              </div>
              {target.subtitle && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {target.subtitle}
                </div>
              )}
            </div>

            {/* Governance Rule Notice */}
            <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {tr(
                  'Records cannot be deleted directly. Your request will be logged in Notifications → Deletion Audit and remain preserved until an Admin explicitly approves it.',
                  'Xogtan si toos ah looma tirtiri karo. Codsigaagu wuxuu tegayaa Notifications → Deletion Audit wuxuuna sugayaa oggolaanshaha Admin-ka; haddii la diido ama aan la taaban xogtu way sii jiraysaa.',
                  'لا يمكن حذف السجلات مباشرة. سيتم إرسال طلبك إلى الإشعارات ← تدقيق الحذف ولن يُحذف السجل إلا بعد موافقة المشرف.',
                  'መዝገቦችን በቀጥታ መሰረዝ አይቻልም። ጥያቄዎ ወደ ማሳወቂያዎች → የመሰረዝ ኦዲት ይላካል እና አስተዳዳሪ እስካላጸደቀው ድረስ አይሰረዝም።'
                )}
              </p>
            </div>

            {alreadyPending ? (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-4 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
                <ShieldCheck size={16} className="shrink-0 mt-0.5" />
                <span>
                  {tr(
                    'A deletion request for this item is already pending Admin approval in Notifications → Deletion Audit.',
                    'Codsi tirtir ah oo xogtan ku saabsan ayaa haddaba ku jira Notifications → Deletion Audit oo sugaya oggolaanshaha Admin-ka.',
                    'يوجد طلب حذف معلق بالفعل لهذا العنصر في الإشعارات ← تدقيق الحذف.',
                    'የዚህ ንጥል የመሰረዝ ጥያቄ ቀድሞውኑ የአስተዳዳሪ ማረጋገጫ በመጠባበቅ ላይ ነው።'
                  )}
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="shared-deletion-audit-reason-input" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {tr(
                    'Reason for Deletion *',
                    'Sababta Aad U Tirtirayso (Reason) *',
                    'سبب الحذف *',
                    'የመሰረዝ ምክንያት *'
                  )}
                </label>
                <textarea
                  id="shared-deletion-audit-reason-input"
                  rows={3}
                  required
                  autoFocus
                  value={reason}
                  onChange={e => {
                    setReason(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={tr(
                    'Explain clearly why this record should be deleted (e.g. duplicate entry, cancelled permanently, entered in error)...',
                    'Ku qor sababta cad ee loo tirtirayo xogtan (tusaale: labo jeer baa la diiwaangeliyay, khalad baa loo geliyay)...',
                    'اكتب السبب الواضح لطلب الحذف (مثال: سجل مكرر، إدخال خاطئ)...',
                    'ይህ መዝገብ ለምን መሰረዝ እንዳለበት በግልጽ ይጻፉ...'
                  )}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500 resize-y min-h-[88px]"
                />
                {error && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
            >
              {tr('Cancel', 'Jooji', 'إلغاء', 'ሰርዝ')}
            </button>
            {!alreadyPending && (
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white shadow-sm transition-colors cursor-pointer"
              >
                <ShieldAlert size={14} />
                <span>{tr('Confirm & Send to Audit', 'Xaqiiji & U Dir Deletion Audit', 'تأكيد وإرسال للتدقيق', 'አረጋግጥና ወደ ኦዲት ላክ')}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
