import React from 'react';
import { motion } from 'motion/react';
import { Calendar, CheckCircle2, ChevronLeft, Clock, Edit3, RotateCcw, Trash2 } from 'lucide-react';
import { SmartTrackingSessionProps } from './types';
import { useSmartTrackingSession } from './hooks/useSmartTrackingSession';
import { SmartTrackingHeader } from './components/SmartTrackingHeader';
import { StudentProfileBanner } from './components/StudentProfileBanner';
import { RecordedSessionView } from './components/RecordedSessionView';
import { MemorizationTrackCard } from './components/MemorizationTrackCard';
import { CumulativeTrackCard } from './components/CumulativeTrackCard';
import { ReviewTrackCard } from './components/ReviewTrackCard';
import { SmartTrackingFooter } from './components/SmartTrackingFooter';
import { SessionOverlays } from './components/SessionOverlays';
import { hasConfiguredSmartPlan } from '../../core/engines/quran';
import { UnconfiguredCurriculumCard } from '../students/components/UnconfiguredCurriculumCard';

export function SmartTrackingSession(props: SmartTrackingSessionProps) {
  const { student, studentsList = [], onChangeStudent, onBack, onOpenCurriculumSetup } = props;
  const session = useSmartTrackingSession(props);
  const isPlanConfigured = hasConfiguredSmartPlan(student);
  const showUnconfiguredGate = !isPlanConfigured && !session.recordForSelectedDate;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-50/95 backdrop-blur-sm flex flex-col overflow-hidden select-none"
      dir="rtl"
    >
      {/* 1. Compact Header */}
      <SmartTrackingHeader
        currentIndex={session.currentIndex}
        totalStudents={session.totalStudents}
        onBack={onBack}
        onSwitchToClassic={session.handleSwitchToClassicMode}
        onNavigate={session.navigateTo}
        isReadOnlyArchive={session.isReadOnlyArchive}
      />

      {/* 2. Scrollable Body: Profile Banner + 3 Vertical Cards */}
      <main
        data-tour="smart-tracking-scroll"
        className="flex-1 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4 pb-28"
      >
        <div className="max-w-4xl mx-auto space-y-3 sm:space-y-4">
          {/* Announcement Banner when Session is Approved */}
          {session.justApproved && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-600 text-white rounded-2xl p-3 sm:p-4 shadow-sm flex items-center justify-between gap-3 border border-emerald-500"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={18} className="text-white" />
                </div>
                <div className="text-xs sm:text-sm font-bold">
                  تم اعتماد إنجاز الطالب ({student.fullName}) بنجاح ✓
                </div>
              </div>
              {session.currentIndex < session.totalStudents - 1 && onChangeStudent && (
                <button
                  type="button"
                  onClick={() => onChangeStudent(studentsList[session.currentIndex + 1])}
                  className="px-3 py-1.5 bg-white text-emerald-800 rounded-xl text-xs font-black hover:bg-emerald-50 active:scale-95 transition-all shrink-0 flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <span>التالي</span>
                  <ChevronLeft size={14} />
                </button>
              )}
            </motion.div>
          )}

          {/* UNCONFIGURED CURRICULUM GATE */}
          {showUnconfiguredGate ? (
            <div className="pt-4">
              <UnconfiguredCurriculumCard
                studentName={student.fullName}
                isReadOnly={session.isReadOnlyArchive || !onOpenCurriculumSetup}
                actionLabel="انقر لإنشاء مقرر الآن"
                onCreate={() => onOpenCurriculumSetup?.(student)}
              />
            </div>
          ) : (
            <>
          {/* Student Profile Card */}
          <StudentProfileBanner
            student={student}
            studentPlan={session.studentPlan}
            trackInfo={session.trackInfo}
            effectiveLinesTarget={session.effectiveLinesTarget}
            weeklyTotalTargetPages={session.weeklyTarget.totalTargetPages}
            compactCumulativeText={session.compactCumulativeText}
            cumulativeDisplayText={session.currentCumulativeSegment.displayText}
            currentActualWeek={session.currentActualWeek}
            selectedWeekNum={session.selectedWeekNum}
            onSelectWeek={session.handleSelectWeek}
            cycleWeeks={session.cycleWeeks}
            dateCycleContext={session.dateCycleContext}
            selectedDateIso={session.selectedDateIso}
            onSelectDateIso={session.setSelectedDateIso}
            isSelectedToday={session.isSelectedToday}
            isSelectedFuture={session.isSelectedFuture}
            currentDateInfo={session.currentDateInfo}
            hasNewerDate={session.hasNewerDate}
            recordForSelectedDate={session.recordForSelectedDate}
            recordsByDateMap={session.recordsByDateMap}
            showCalendarPicker={session.showCalendarPicker}
            setShowCalendarPicker={session.setShowCalendarPicker}
            calNavYear={session.calNavYear}
            setCalNavYear={session.setCalNavYear}
            calNavMonth={session.calNavMonth}
            setCalNavMonth={session.setCalNavMonth}
            onPrevCalMonth={session.handlePrevCalMonth}
            onNextCalMonth={session.handleNextCalMonth}
            onGoToOlderDate={session.goToOlderDate}
            onGoToNewerDate={session.goToNewerDate}
            onGoToTodayDate={session.goToTodayDate}
            onExitEditMode={() => session.setIsEditingSession(false)}
            holidays={session.mergedHolidays}
          />

          {/* VIEW MODE CONDITIONAL: If viewing a session that was already recorded */}
          {session.recordForSelectedDate && !session.isEditingSession ? (
            <RecordedSessionView
              recordForSelectedDate={session.recordForSelectedDate}
              isSelectedToday={session.isSelectedToday}
              currentDateInfo={session.currentDateInfo}
              onStartEditing={session.startEditingSession}
              onDeleteSession={session.handleDeleteSession}
              onGoToToday={session.goToTodayDate}
              isReadOnlyArchive={session.isReadOnlyArchive}
            />
          ) : (
            <>
              {/* Banner when in EDIT MODE */}
              {session.isEditingSession && (
                <div className="bg-amber-500 text-white rounded-2xl p-3.5 sm:p-4 shadow-sm text-right flex items-center justify-between gap-3 border border-amber-600">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Edit3 size={18} className="text-white" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-black">
                        أنت الآن في وضع تعديل جلسة ({session.currentDateInfo.dayName}{' '}
                        {session.currentDateInfo.dayNum} {session.currentDateInfo.monthShort})
                      </div>
                      <div className="text-[11px] text-amber-100 font-bold mt-0.5">
                        عدّل المقادير أو الأخطاء أو الآيات ثم اضغط على &quot;حفظ وتحديث رصد هذا اليوم&quot; بالأسفل.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {session.recordForSelectedDate && (
                      <button
                        type="button"
                        onClick={session.handleDeleteSession}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 flex items-center gap-1 shadow-xs active:scale-95"
                        title="حذف وإلغاء رصد الجلسة لتصبح غير مرصودة وكأنها لم تُسجل"
                      >
                        <Trash2 size={14} />
                        <span>حذف الرصد 🗑️</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => session.setIsEditingSession(false)}
                      className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-black transition-all cursor-pointer shrink-0"
                    >
                      إلغاء التعديل
                    </button>
                  </div>
                </div>
              )}

              {/* Banner when in FUTURE UNRECORDED SESSION MODE */}
              {!session.recordForSelectedDate && session.isSelectedFuture && (
                <div className="bg-amber-600 text-white rounded-2xl p-3.5 sm:p-4 shadow-sm text-right flex flex-wrap items-center justify-between gap-3 border border-amber-700">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Clock size={18} className="text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black">
                        تنبيه: هذا اليوم لم يحن بعد ({session.currentDateInfo.dayName}{' '}
                        {session.currentDateInfo.dayNum} {session.currentDateInfo.monthShort})
                      </div>
                      <div className="text-[11px] text-amber-50 font-bold mt-0.5">
                        أنت تستعرض يوماً قادماً لم يأتِ بعد. يمكنك مراجعة المقرر المتوقع أو رصد الجلسة مسبقاً بتاريخ ذلك اليوم، أو العودة لليوم الحالي.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={session.goToTodayDate}
                    className="px-3 py-1.5 bg-white text-amber-900 hover:bg-amber-50 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer shadow-xs active:scale-95 flex items-center gap-1.5"
                  >
                    <RotateCcw size={13} />
                    <span>العودة لليوم</span>
                  </button>
                </div>
              )}

              {/* Banner when in RETROACTIVE NEW SESSION MODE */}
              {!session.recordForSelectedDate && !session.isSelectedToday && !session.isSelectedFuture && (
                <div className="bg-indigo-600 text-white rounded-2xl p-3.5 sm:p-4 shadow-sm text-right flex flex-wrap items-center justify-between gap-3 border border-indigo-700">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Calendar size={18} className="text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black">
                        رصد بأثر رجعي ليوم ({session.currentDateInfo.dayName}{' '}
                        {session.currentDateInfo.dayNum} {session.currentDateInfo.monthShort})
                      </div>
                      <div className="text-[11px] text-indigo-100 font-bold mt-0.5">
                        {session.historicalPreview.isRetroactiveWithNewer && session.historicalPreview.hintMessage
                          ? session.historicalPreview.hintMessage
                          : 'لم يتم رصد هذا اليوم للطالب مسبقاً. يمكنك رصد الجلسة واعتمادها لتُسجل بتاريخ ذلك اليوم وتُضاف للإنجاز الأسبوعي.'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={session.goToTodayDate}
                    className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer active:scale-95 flex items-center gap-1.5"
                  >
                    <RotateCcw size={13} />
                    <span>العودة لليوم</span>
                  </button>
                </div>
              )}

              {/* CARD 1: New Memorization */}
              <MemorizationTrackCard
                studentPlan={session.studentPlan}
                isMemEnabled={session.isMemEnabled}
                memApproved={session.memApproved}
                setMemApproved={session.setMemApproved}
                memEditMode={session.memEditMode}
                setMemEditMode={session.setMemEditMode}
                memMistakes={session.memMistakes}
                setMemMistakes={session.setMemMistakes}
                currentMemorizationSegment={session.currentMemorizationSegment}
                plannedEndAyah={session.plannedMemorizationSegment.toAyah}
                quickEndAyah={session.quickMemEndAyah}
                onStepEndAyah={session.handleStepMemorizationEndAyah}
                onResetQuickEndAyah={session.handleResetQuickMemorizationEndAyah}
                manualStartSurah={session.manualStartSurah}
                setManualStartSurah={session.setManualStartSurah}
                manualStartAyah={session.manualStartAyah}
                setManualStartAyah={session.setManualStartAyah}
                manualEndSurah={session.manualEndSurah}
                setManualEndSurah={session.setManualEndSurah}
                manualEndAyah={session.manualEndAyah}
                setManualEndAyah={session.setManualEndAyah}
                onOpenMushaf={session.handleOpenMemorizationMushaf}
                onSaveEdit={session.handleSaveMemorizationEdit}
                onCancelEdit={session.handleCancelMemorizationEdit}
                onRestoreAuto={session.handleRestoreAutoMemorization}
              />

              {/* CARD 2: Cumulative & Consolidation */}
              <CumulativeTrackCard
                studentPlan={session.studentPlan}
                cumApproved={session.cumApproved}
                setCumApproved={session.setCumApproved}
                cumEditMode={session.cumEditMode}
                setCumEditMode={session.setCumEditMode}
                cumMistakes={session.cumMistakes}
                setCumMistakes={session.setCumMistakes}
                currentCumulativeSegment={session.currentCumulativeSegment}
                plannedEndAyah={session.plannedCumulativeSegment.toAyah}
                quickEndAyah={session.quickCumEndAyah}
                onStepEndAyah={session.handleStepCumulativeEndAyah}
                onResetQuickEndAyah={session.handleResetQuickCumulativeEndAyah}
                currentCumulativeBlockName={session.cumulativeReviewStatus.currentCumulativeBlockName}
                manualCumStartSurah={session.manualCumStartSurah}
                setManualCumStartSurah={session.setManualCumStartSurah}
                manualCumStartAyah={session.manualCumStartAyah}
                setManualCumStartAyah={session.setManualCumStartAyah}
                manualCumEndSurah={session.manualCumEndSurah}
                setManualCumEndSurah={session.setManualCumEndSurah}
                manualCumEndAyah={session.manualCumEndAyah}
                setManualCumEndAyah={session.setManualCumEndAyah}
                onOpenMushaf={session.handleOpenCumulativeMushaf}
                onStartNextHizb={session.handleStartNextCumulativeHizb}
                onSaveEdit={session.handleSaveCumulativeEdit}
                onCancelEdit={session.handleCancelCumulativeEdit}
                onRestoreAuto={session.handleRestoreAutoCumulative}
              />

              {/* CARD 3: Old Review */}
              <ReviewTrackCard
                availableReviewBlocks={session.availableReviewBlocks}
                currentReviewBlock={session.currentReviewBlock}
                currentCumulativeBlockName={session.cumulativeReviewStatus.currentCumulativeBlockName}
                selectedReviewBlockId={session.selectedReviewBlockId}
                setSelectedReviewBlockId={session.setSelectedReviewBlockId}
                reviewApproved={session.reviewApproved}
                setReviewApproved={session.setReviewApproved}
                revEditMode={session.revEditMode}
                setRevEditMode={session.setRevEditMode}
                revMistakes={session.revMistakes}
                setRevMistakes={session.setRevMistakes}
                onOpenMushaf={session.handleOpenReviewMushaf}
                onNotifyToast={session.setToastMessage}
              />
            </>
          )}
            </>
          )}
        </div>
      </main>

      {/* 3. Sticky Bottom Actions Bar */}
      {!showUnconfiguredGate && (
        <SmartTrackingFooter
          recordForSelectedDate={session.recordForSelectedDate}
          isEditingSession={session.isEditingSession}
          setIsEditingSession={session.setIsEditingSession}
          isSelectedToday={session.isSelectedToday}
          currentDateInfo={session.currentDateInfo}
          currentIndex={session.currentIndex}
          totalStudents={session.totalStudents}
          studentsList={studentsList}
          onChangeStudent={onChangeStudent}
          isSubmitting={session.isSubmitting}
          memApproved={session.memApproved}
          cumApproved={session.cumApproved}
          reviewApproved={session.reviewApproved}
          memMistakes={session.memMistakes}
          cumMistakes={session.cumMistakes}
          revMistakes={session.revMistakes}
          currentMemorizationSegment={session.currentMemorizationSegment}
          currentCumulativeSegment={session.currentCumulativeSegment}
          currentReviewBlock={session.currentReviewBlock}
          availableReviewBlocksCount={session.availableReviewBlocks.length}
          onGoToToday={session.goToTodayDate}
          onStartEditing={session.startEditingSession}
          onSaveEditedSession={session.handleSaveEditedSession}
          onApproveSession={session.handleApproveSession}
          isReadOnlyArchive={session.isReadOnlyArchive}
        />
      )}

      {/* 4. Overlays (Toast, Delete Confirm Modal, Interactive Mushaf Modal) */}
      <SessionOverlays
        studentName={student.fullName}
        selectedDateIso={session.selectedDateIso}
        activeCycleId={session.dateCycleContext.cycleId ?? props.activeCycle?.id}
        isReadOnlyArchive={session.isReadOnlyArchive}
        isSubmitting={session.isSubmitting}
        toastMessage={session.toastMessage}
        onCloseToast={() => session.setToastMessage(null)}
        showDeleteConfirmModal={session.showDeleteConfirmModal}
        onCloseDeleteModal={() => session.setShowDeleteConfirmModal(false)}
        onConfirmDelete={session.confirmDeleteSession}
        mushafModalState={session.mushafModalState}
        onCloseMushafModal={() =>
          session.setMushafModalState((prev) => ({ ...prev, isOpen: false }))
        }
        mushafNotes={session.activeCycleMushafNotes}
        onAddMushafNote={session.handleAddMushafNote}
        onDeleteMushafNote={session.handleDeleteMushafNote}
        onAdjustMushafTargetRange={session.handleAdjustMushafTargetRange}
      />
    </div>
  );
}
