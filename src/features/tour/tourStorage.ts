import {
  CURRICULUM_TOUR_VERSION,
  MUSHAF_TOUR_VERSION,
  TOUR_RELEASE_VERSION,
} from './tourConfig';

const STORAGE_ENABLED_KEY = 'sms_welcome_return_enabled';
const STORAGE_COHORT_KEY = 'sms_welcome_return_cohort_v';
const STORAGE_FRESH_LOGIN_KEY = 'sms_welcome_return_fresh_login';

const TITLE_PREFIXES = new Set([
  'أ.',
  'أ/',
  'أ',
  'استاذ',
  'أستاذ',
  'الأستاذ',
  'الاستاذ',
  'شيخ',
  'الشيخ',
  'د.',
  'د/',
  'المعلم',
  'معلم',
]);

/**
 * Extracts the teacher/user's first name cleanly (e.g. "محمد عبدالله" -> "محمد").
 */
export function extractUserFirstName(rawName?: string | null): string {
  if (!rawName || typeof rawName !== 'string') return '';
  const cleaned = rawName.trim();
  if (!cleaned) return '';

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';

  if (parts.length > 1 && TITLE_PREFIXES.has(parts[0])) {
    return parts[1];
  }
  return parts[0];
}

export function isWelcomeReturnCelebrationEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(STORAGE_ENABLED_KEY);
  return val === null ? true : val === 'true';
}

export function setWelcomeReturnCelebrationEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_ENABLED_KEY, enabled ? 'true' : 'false');
  window.dispatchEvent(
    new CustomEvent('sms-welcome-celebration-config-changed', {
      detail: { enabled },
    }),
  );
}

export function getWelcomeReturnCohortVersion(): string {
  if (typeof window === 'undefined') return '1';
  return localStorage.getItem(STORAGE_COHORT_KEY) || '1';
}

export function resetWelcomeReturnCelebrationForAllUsers(): void {
  if (typeof window === 'undefined') return;
  const current = parseInt(getWelcomeReturnCohortVersion(), 10) || 1;
  const next = String(current + 1);
  localStorage.setItem(STORAGE_COHORT_KEY, next);
  window.dispatchEvent(
    new CustomEvent('sms-welcome-celebration-config-changed', {
      detail: { cohort: next },
    }),
  );
}

export function markFreshLoginForWelcomeCelebration(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(STORAGE_FRESH_LOGIN_KEY, 'true');
}

export function consumeFreshLoginForWelcomeCelebration(): boolean {
  if (typeof window === 'undefined') return false;
  const val = sessionStorage.getItem(STORAGE_FRESH_LOGIN_KEY);
  if (val === 'true') {
    sessionStorage.removeItem(STORAGE_FRESH_LOGIN_KEY);
    return true;
  }
  return false;
}

export function buildWelcomeSeenStorageKey(
  userKey: string,
  releaseVersion: string = TOUR_RELEASE_VERSION,
): string {
  const cohort = getWelcomeReturnCohortVersion();
  return `sms_welcome_return_seen_v${releaseVersion}_c${cohort}_${userKey}`;
}

export function hasUserSeenWelcomeReturn(
  userKey: string,
  releaseVersion: string = TOUR_RELEASE_VERSION,
): boolean {
  if (typeof window === 'undefined' || !userKey) return false;
  return localStorage.getItem(buildWelcomeSeenStorageKey(userKey, releaseVersion)) === 'true';
}

export function markWelcomeReturnSeenForUser(
  userKey: string,
  releaseVersion: string = TOUR_RELEASE_VERSION,
): void {
  if (typeof window === 'undefined' || !userKey) return;
  localStorage.setItem(buildWelcomeSeenStorageKey(userKey, releaseVersion), 'true');
}

export function buildCurriculumTourSeenStorageKey(
  userKey: string,
  curriculumVersion: string = CURRICULUM_TOUR_VERSION,
): string {
  const cohort = getWelcomeReturnCohortVersion();
  return `sms_curriculum_tour_seen_v${curriculumVersion}_c${cohort}_${userKey}`;
}

export function hasUserSeenCurriculumTour(
  userKey: string,
  curriculumVersion: string = CURRICULUM_TOUR_VERSION,
): boolean {
  if (typeof window === 'undefined' || !userKey) return false;
  return localStorage.getItem(buildCurriculumTourSeenStorageKey(userKey, curriculumVersion)) === 'true';
}

export function markCurriculumTourSeenForUser(
  userKey: string,
  curriculumVersion: string = CURRICULUM_TOUR_VERSION,
): void {
  if (typeof window === 'undefined' || !userKey) return;
  localStorage.setItem(buildCurriculumTourSeenStorageKey(userKey, curriculumVersion), 'true');
}

export function buildMushafTourSeenStorageKey(
  userKey: string,
  mushafVersion: string = MUSHAF_TOUR_VERSION,
): string {
  const cohort = getWelcomeReturnCohortVersion();
  return `sms_mushaf_tour_seen_v${mushafVersion}_c${cohort}_${userKey}`;
}

export function hasUserSeenMushafTour(
  userKey: string,
  mushafVersion: string = MUSHAF_TOUR_VERSION,
): boolean {
  if (typeof window === 'undefined' || !userKey) return false;
  return localStorage.getItem(buildMushafTourSeenStorageKey(userKey, mushafVersion)) === 'true';
}

export function markMushafTourSeenForUser(
  userKey: string,
  mushafVersion: string = MUSHAF_TOUR_VERSION,
): void {
  if (typeof window === 'undefined' || !userKey) return;
  localStorage.setItem(buildMushafTourSeenStorageKey(userKey, mushafVersion), 'true');
}

/**
 * يعيد تصفير علامة مشاهدة عروض التحديث الفرعية (إعداد المقررات + المصحف في الرصد الذكي)
 * لحساب معيّن عند إعادة عرض الجولة، بحيث إذا تخطى المستخدم الجولة الأساسية يظهر له عرض كل قسم مرة واحدة عند دخوله.
 */
export function clearSubToursSeenForUser(userKey: string): void {
  if (typeof window === 'undefined' || !userKey) return;
  localStorage.removeItem(buildCurriculumTourSeenStorageKey(userKey));
  localStorage.removeItem(buildMushafTourSeenStorageKey(userKey));
}
