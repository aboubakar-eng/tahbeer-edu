import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Info, Trash2, X } from 'lucide-react';
import { MushafNoteItem } from '../../../types';
import { InteractiveMushafModal, MushafTargetRange } from '../../mushaf';
import { MushafModalState, SessionToastMessage } from '../types';

export interface SessionOverlaysProps {
  studentName: string;
  selectedDateIso: string;
  activeCycleId?: string;
  isReadOnlyArchive?: boolean;
  isSubmitting: boolean;
  toastMessage: SessionToastMessage | null;
  onCloseToast: () => void;
  showDeleteConfirmModal: boolean;
  onCloseDeleteModal: () => void;
  onConfirmDelete: () => void;
  mushafModalState: MushafModalState;
  onCloseMushafModal: () => void;
  mushafNotes: MushafNoteItem[];
  onAddMushafNote: (note: Omit<MushafNoteItem, 'id' | 'timestamp'>) => void;
  onDeleteMushafNote: (noteId: string) => void;
  onAdjustMushafTargetRange?: (
    surahNumber: number,
    ayahNumber: number,
    kind: 'expand' | 'shrink',
  ) => void;
}

export function SessionOverlays({
  studentName,
  selectedDateIso,
  activeCycleId,
  isReadOnlyArchive = false,
  isSubmitting,
  toastMessage,
  onCloseToast,
  showDeleteConfirmModal,
  onCloseDeleteModal,
  onConfirmDelete,
  mushafModalState,
  onCloseMushafModal,
  mushafNotes,
  onAddMushafNote,
  onDeleteMushafNote,
  onAdjustMushafTargetRange,
}: SessionOverlaysProps) {
  const targetRange: MushafTargetRange | null =
    mushafModalState.highlightFromSurah &&
    mushafModalState.highlightFromAyah &&
    mushafModalState.highlightToSurah &&
    mushafModalState.highlightToAyah
      ? {
          fromSurah: mushafModalState.highlightFromSurah,
          fromAyah: mushafModalState.highlightFromAyah,
          toSurah: mushafModalState.highlightToSurah,
          toAyah: mushafModalState.highlightToAyah,
          direction:
            mushafModalState.direction ||
            (mushafModalState.highlightFromSurah > mushafModalState.highlightToSurah
              ? 'backward'
              : 'forward'),
        }
      : null;

  return (
    <>
      {/* Floating Success Toast / Notification */}
      <AnimatePresence mode="wait">
        {toastMessage && (
          <motion.div
            key="session-toast-notification"
            initial={{ opacity: 0, y: 35, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 25, scale: 0.95, transition: { duration: 0.4, ease: 'easeInOut' } }}
            className="fixed bottom-20 sm:bottom-24 inset-x-4 sm:inset-x-auto sm:right-6 sm:w-96 z-[9999] pointer-events-auto"
          >
            <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-3.5 sm:p-4 shadow-2xl border border-slate-700/80 flex items-start justify-between gap-3 relative overflow-hidden">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    toastMessage.type === 'info'
                      ? 'bg-indigo-500/20 text-indigo-400'
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {toastMessage.type === 'info' ? <Info size={18} /> : <CheckCircle2 size={18} />}
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-sm font-black text-white leading-snug">{toastMessage.text}</div>
                  {toastMessage.subtext && (
                    <div className="text-xs text-slate-300 font-bold leading-normal">
                      {toastMessage.subtext}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onCloseToast}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                title="إغلاق التنبيه"
              >
                <X size={15} />
              </button>

              {/* 3-Second Countdown Progress Bar */}
              <div className="absolute bottom-0 inset-x-0 h-1 bg-slate-800/80 overflow-hidden">
                <motion.div
                  initial={{ width: '100%' }}
                  animate={{ width: '0%' }}
                  transition={{ duration: 3, ease: 'linear' }}
                  className={`h-full ${
                    toastMessage.type === 'info' ? 'bg-indigo-400' : 'bg-emerald-400'
                  }`}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete / Cancel Session Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirmModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-200 text-right space-y-4"
            >
              <div className="flex items-center gap-3 text-rose-600">
                <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
                  <Trash2 size={22} />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">تأكيد إلغاء وحذف الرصد 🗑️</h3>
                  <p className="text-xs font-bold text-slate-500">حذف رصد جلسة الطالب</p>
                </div>
              </div>

              <div className="text-xs text-slate-700 font-bold bg-rose-50/60 border border-rose-100 rounded-xl p-3 leading-relaxed">
                هل أنت متأكد من حذف وإلغاء رصد الجلسة لتاريخ{' '}
                <span className="font-black text-rose-700 dir-ltr inline-block">({selectedDateIso})</span>{' '}
                للطالب <span className="font-black text-slate-900">({studentName})</span>؟
                <br />
                <span className="text-slate-500 text-[11px] block mt-1">
                  سيتم إلغاء الرصد وإرجاع الجلسة كأنها لم تُرصد مع إعادة مؤشرات الخطة الذكية.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onCloseDeleteModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black transition-all cursor-pointer"
                >
                  إلغاء الإجراء
                </button>
                <button
                  type="button"
                  onClick={onConfirmDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-xs transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  <span>نعم، حذف وإلغاء الرصد</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Offline Uthmani Mushaf Modal */}
      <InteractiveMushafModal
        isOpen={mushafModalState.isOpen}
        onClose={onCloseMushafModal}
        studentName={studentName}
        title={mushafModalState.title}
        subtitle={mushafModalState.displayText || mushafModalState.highlightText}
        trackType={mushafModalState.trackType}
        initialPage={mushafModalState.initialPage || mushafModalState.startPage || 1}
        rangeStartPage={mushafModalState.startPage}
        rangeEndPage={mushafModalState.endPage}
        targetRange={targetRange}
        notes={mushafNotes}
        todayIsoDate={selectedDateIso}
        activeCycleId={activeCycleId}
        isReadOnly={isReadOnlyArchive}
        onAddNote={onAddMushafNote}
        onDeleteNote={onDeleteMushafNote}
        onAdjustTargetRange={
          mushafModalState.trackType !== 'review' ? onAdjustMushafTargetRange : undefined
        }
      />
    </>
  );
}
