import React from 'react';
import {
  TahbeerReleaseTour,
  TourAppBridge,
  TourUpdateMessage,
} from '../features/tour';

export {
  TOUR_RELEASE_VERSION,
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
} from '../features/tour';

export interface WelcomeReturnCelebrationModalProps {
  isOpen: boolean;
  userFullName?: string;
  siteName?: string;
  messages?: TourUpdateMessage[];
  tourBridge?: TourAppBridge;
  onClose: () => void;
}

/**
 * غلاف متوافق عكسياً يعرض جولة «جديد تحبير» التفاعلية الكاملة
 * مع الحفاظ على جميع دوال حفظ المشاهدة وتفعيل الميزة الحالية.
 */
export const WelcomeReturnCelebrationModal: React.FC<
  WelcomeReturnCelebrationModalProps
> = ({ isOpen, userFullName, siteName, messages, tourBridge, onClose }) => {
  return (
    <TahbeerReleaseTour
      isOpen={isOpen}
      userFullName={userFullName}
      siteName={siteName}
      messages={messages}
      bridge={tourBridge}
      onClose={onClose}
    />
  );
};
