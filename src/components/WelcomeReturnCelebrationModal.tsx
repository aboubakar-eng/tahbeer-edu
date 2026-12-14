import React from 'react';
import {
  TahbeerReleaseTour,
  TourAppBridge,
  TourMode,
  TourUpdateMessage,
} from '../features/tour';

export {
  TOUR_RELEASE_VERSION,
  CURRICULUM_TOUR_VERSION,
  MUSHAF_TOUR_VERSION,
  TOUR_UPDATE_MESSAGES,
  TOUR_TIMINGS,
  getTourUpdateMessages,
  extractUserFirstName,
  isWelcomeReturnCelebrationEnabled,
  setWelcomeReturnCelebrationEnabled,
  getWelcomeReturnCohortVersion,
  resetWelcomeReturnCelebrationForAllUsers,
  markFreshLoginForWelcomeCelebration,
  consumeFreshLoginForWelcomeCelebration,
  buildWelcomeSeenStorageKey,
  hasUserSeenWelcomeReturn,
  markWelcomeReturnSeenForUser,
  buildCurriculumTourSeenStorageKey,
  hasUserSeenCurriculumTour,
  markCurriculumTourSeenForUser,
  buildMushafTourSeenStorageKey,
  hasUserSeenMushafTour,
  markMushafTourSeenForUser,
  clearSubToursSeenForUser,
} from '../features/tour';

export interface WelcomeReturnCelebrationModalProps {
  isOpen: boolean;
  mode?: TourMode;
  userFullName?: string;
  siteName?: string;
  messages?: TourUpdateMessage[];
  tourBridge?: TourAppBridge;
  onCurriculumWalkthroughReached?: () => void;
  onMushafWalkthroughReached?: () => void;
  onClose: () => void;
}

/**
 * غلاف متوافق عكسياً يعرض جولة «جديد تحبير» التفاعلية الكاملة
 * أو جولة «إعداد المقررات» أو جولة «المصحف التفاعلي» مع الحفاظ على جميع دوال حفظ المشاهدة.
 */
export const WelcomeReturnCelebrationModal: React.FC<
  WelcomeReturnCelebrationModalProps
> = ({
  isOpen,
  mode = 'full',
  userFullName,
  siteName,
  messages,
  tourBridge,
  onCurriculumWalkthroughReached,
  onMushafWalkthroughReached,
  onClose,
}) => {
  return (
    <TahbeerReleaseTour
      isOpen={isOpen}
      mode={mode}
      userFullName={userFullName}
      siteName={siteName}
      messages={messages}
      bridge={tourBridge}
      onCurriculumWalkthroughReached={onCurriculumWalkthroughReached}
      onMushafWalkthroughReached={onMushafWalkthroughReached}
      onClose={onClose}
    />
  );
};
