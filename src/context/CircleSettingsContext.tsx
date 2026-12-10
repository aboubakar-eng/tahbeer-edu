import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { CircleTrackingSettings, CircleTracksConfig, TrackDefinition } from '../types';
import { apiFetch } from '../utils/api';
import { io as socketIO } from 'socket.io-client';

export const DEFAULT_CIRCLE_TRACKS: CircleTracksConfig = {
  advanced: {
    id: 'advanced',
    name: 'المسار المتقدم',
    description: 'للطلاب المتميزين والسريعين في الإنجاز (صفحتين يومياً وجزء مراجعة)',
    linesPerDay: 30, // صفحتان (30 سطراً)
    reviewPagesPerDay: 20, // جزء كامل (20 وجهاً)
    reviewTrackType: 'juz',
  },
  general: {
    id: 'general',
    name: 'المسار العام (المتوسط)',
    description: 'المسار القياسي لعموم طلاب الحلقة (صفحة يومياً ونصف جزء مراجعة)',
    linesPerDay: 15, // صفحة واحدة (15 سطراً)
    reviewPagesPerDay: 10, // نصف جزء (10 أوجه)
    reviewTrackType: 'half_juz',
  },
  support: {
    id: 'support',
    name: 'مسار الدعم (المكثف / المتدرج)',
    description: 'للطلاب الصغار أو المتعثرين لضمان الإتقان والتدرج (نصف صفحة وربع/نصف حزب)',
    linesPerDay: 7, // نصف صفحة تقريباً (7 أسطر)
    reviewPagesPerDay: 5, // ربع إلى نصف حزب (5 أوجه)
    reviewTrackType: 'hizb',
  },
};

export const DEFAULT_TRACKING_SETTINGS: CircleTrackingSettings = {
  trackingMode: 'smart', // الافتراضي الرصد الذكي لضمان استمراريته للمستخدم
  workingDaysPerWeek: 5, // 5 أيام دوام أسبوعياً افتراضياً
  circleTracks: DEFAULT_CIRCLE_TRACKS,
  defaultLinesPerDay: 15,
  defaultReviewTrack: 'half_juz',
  weeklyWorkingDays: 5,
  cumulativeCapPages: 10,
};

export interface CircleSettingsContextType {
  settings: CircleTrackingSettings;
  updateSettings: (newSettings: Partial<CircleTrackingSettings>) => void;
  updateTrackConfig: (trackKey: keyof CircleTracksConfig, updatedTrack: Partial<TrackDefinition>) => void;
  toggleTrackingMode: (mode?: 'classic' | 'smart') => void;
  setWorkingDays: (days: number) => void;
  resetToDefaults: () => void;
  isSmartMode: boolean;
  
  // Circle-Scoped Tracks API
  getCircleTracks: (circleId?: string) => TrackDefinition[];
  saveCircleTracks: (circleId: string, tracks: TrackDefinition[]) => void;
  addCircleTrack: (circleId: string, track: Omit<TrackDefinition, 'id'> & { id?: string }) => TrackDefinition;
  updateCircleTrack: (circleId: string, trackId: string, updated: Partial<TrackDefinition>) => void;
  deleteCircleTrack: (circleId: string, trackId: string) => void;
  tracksVersion: number;

  // Circle-Scoped General Settings & Recitation Days
  getCircleGeneralSettings: (circleId?: string) => CircleGeneralSettings;
  updateCircleGeneralSettings: (circleId: string, partial: Partial<CircleGeneralSettings>) => void;
}

export interface CircleGeneralSettings {
  workingDaysPerWeek: number;
  trackingMode: 'classic' | 'smart';
  enableWeeklyConsolidation?: boolean;
}

const CircleSettingsContext = createContext<CircleSettingsContextType | undefined>(undefined);

const STORAGE_KEY = 'sms_circle_tracking_settings';
const CIRCLE_TRACKS_PREFIX = 'sms_circle_tracks_';
const CIRCLE_SETTINGS_PREFIX = 'sms_circle_settings_';

export const getInitialCircleTracks = (circleId?: string): TrackDefinition[] => [
  {
    id: 'advanced',
    circleId,
    name: 'مسار الهمم (المتقدم)',
    description: 'للطلاب المتميزين والسريعين في الإنجاز (صفحتين يومياً وجزء مراجعة)',
    linesPerDay: 30, // صفحتان (30 سطراً)
    cumulativeCapPages: 10,
    reviewPagesPerDay: 20, // جزء كامل (20 وجهاً)
    reviewTrackType: 'juz',
    color: 'emerald',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'general',
    circleId,
    name: 'المسار العام (المتوسط)',
    description: 'المسار القياسي لعموم طلاب الحلقة (صفحة يومياً ونصف جزء مراجعة)',
    linesPerDay: 15, // صفحة واحدة (15 سطراً)
    cumulativeCapPages: 10,
    reviewPagesPerDay: 10, // نصف جزء (10 أوجه)
    reviewTrackType: 'half_juz',
    color: 'indigo',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'support',
    circleId,
    name: 'مسار التأسيس (الدعم)',
    description: 'للطلاب الصغار أو المتعثرين لضمان الإتقان والتدرج (نصف صفحة وحزب مراجعة)',
    linesPerDay: 8, // نصف صفحة تقريباً (8 أسطر)
    cumulativeCapPages: 5,
    reviewPagesPerDay: 5, // حزب كامل (5 أوجه)
    reviewTrackType: 'hizb',
    color: 'amber',
    createdAt: new Date().toISOString(),
  },
];

export const CircleSettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [tracksVersion, setTracksVersion] = useState<number>(0);

  // Initialize settings from localStorage (preferring saved sms_tracking_mode)
  const [settings, setSettings] = useState<CircleTrackingSettings>(() => {
    try {
      const explicitMode = localStorage.getItem('sms_tracking_mode') as 'classic' | 'smart' | null;
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_TRACKING_SETTINGS,
          ...parsed,
          trackingMode: explicitMode || parsed.trackingMode || 'smart',
          circleTracks: {
            advanced: { ...DEFAULT_CIRCLE_TRACKS.advanced, ...(parsed.circleTracks?.advanced || {}) },
            general: { ...DEFAULT_CIRCLE_TRACKS.general, ...(parsed.circleTracks?.general || {}) },
            support: { ...DEFAULT_CIRCLE_TRACKS.support, ...(parsed.circleTracks?.support || {}) },
          },
        };
      }
      if (explicitMode) {
        return {
          ...DEFAULT_TRACKING_SETTINGS,
          trackingMode: explicitMode,
        };
      }
    } catch (e) {
      console.error('Failed to load tracking settings from storage', e);
    }
    return DEFAULT_TRACKING_SETTINGS;
  });

  // Sync settings with local server on startup & listen for live socket updates
  useEffect(() => {
    let isMounted = true;

    // 1. Fetch server settings
    apiFetch('/api/circle-tracking-settings')
      .then(res => res.json())
      .then(resp => {
        if (!isMounted || !resp?.data) return;
        const serverData = resp.data;
        if (serverData.settings) {
          setSettings(prev => {
            const explicitLocal = localStorage.getItem('sms_tracking_mode') as 'classic' | 'smart' | null;
            const merged: CircleTrackingSettings = {
              ...prev,
              ...serverData.settings,
              trackingMode: explicitLocal || serverData.settings.trackingMode || prev.trackingMode || 'smart',
              circleTracks: {
                ...prev.circleTracks,
                ...(serverData.settings.circleTracks || {})
              }
            };
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
              localStorage.setItem('sms_tracking_mode', merged.trackingMode);
            } catch (e) {}
            return merged;
          });
        }

        // Restore circle general settings if present
        if (serverData.circleGeneralSettings && typeof serverData.circleGeneralSettings === 'object') {
          Object.entries(serverData.circleGeneralSettings).forEach(([cId, genSettings]) => {
            try {
              const currentLocal = localStorage.getItem(`${CIRCLE_SETTINGS_PREFIX}${cId}`);
              if (!currentLocal && genSettings) {
                localStorage.setItem(`${CIRCLE_SETTINGS_PREFIX}${cId}`, JSON.stringify(genSettings));
              }
            } catch (e) {}
          });
          setTracksVersion(v => v + 1);
        }

        // Restore custom tracks if present
        if (serverData.circleTracks && typeof serverData.circleTracks === 'object') {
          Object.entries(serverData.circleTracks).forEach(([cId, tList]) => {
            try {
              const currentLocal = localStorage.getItem(`${CIRCLE_TRACKS_PREFIX}${cId}`);
              if (!currentLocal && Array.isArray(tList)) {
                localStorage.setItem(`${CIRCLE_TRACKS_PREFIX}${cId}`, JSON.stringify(tList));
              }
            } catch (e) {}
          });
          setTracksVersion(v => v + 1);
        }
      })
      .catch(err => {
        console.warn('Could not fetch server circle-tracking-settings (using local)', err);
      });

    // 2. Real-time WebSocket listener
    try {
      const socket = socketIO();
      socket.on('circle-tracking-settings-update', (payload: any) => {
        if (!isMounted || !payload) return;
        if (payload.settings?.trackingMode) {
          setSettings(prev => ({
            ...prev,
            ...payload.settings,
            trackingMode: payload.settings.trackingMode
          }));
          try {
            localStorage.setItem('sms_tracking_mode', payload.settings.trackingMode);
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...settings, ...payload.settings }));
          } catch (e) {}
        }
        if (payload.circleGeneralSettings) {
          Object.entries(payload.circleGeneralSettings).forEach(([cId, genSettings]) => {
            try {
              localStorage.setItem(`${CIRCLE_SETTINGS_PREFIX}${cId}`, JSON.stringify(genSettings));
            } catch (e) {}
          });
          setTracksVersion(v => v + 1);
        }
      });

      return () => {
        isMounted = false;
        socket.disconnect();
      };
    } catch (e) {
      return () => { isMounted = false; };
    }
  }, []);

  // Helper to persist to server in background
  const pushToServer = useCallback((
    updatedSettings?: Partial<CircleTrackingSettings>,
    updatedCircleGeneral?: Record<string, CircleGeneralSettings>,
    updatedCircleTracks?: Record<string, TrackDefinition[]>
  ) => {
    try {
      apiFetch('/api/circle-tracking-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: updatedSettings || settings,
          circleGeneralSettings: updatedCircleGeneral,
          circleTracks: updatedCircleTracks
        })
      }).catch(err => console.warn('Failed background server sync of tracking settings:', err));
    } catch (e) {}
  }, [settings]);

  // Circle-Scoped Tracks Implementation
  const getCircleTracks = (circleId?: string): TrackDefinition[] => {
    if (!circleId) {
      return Object.values(settings.circleTracks).filter(Boolean) as TrackDefinition[];
    }
    try {
      const key = `${CIRCLE_TRACKS_PREFIX}${circleId}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error(`Failed to load tracks for circle ${circleId}`, e);
    }
    // Return default initial tracks tagged with this circle
    const defaults = getInitialCircleTracks(circleId);
    try {
      localStorage.setItem(`${CIRCLE_TRACKS_PREFIX}${circleId}`, JSON.stringify(defaults));
    } catch (e) {
      // ignore
    }
    return defaults;
  };

  const saveCircleTracks = (circleId: string, tracks: TrackDefinition[]) => {
    if (!circleId) return;
    try {
      localStorage.setItem(`${CIRCLE_TRACKS_PREFIX}${circleId}`, JSON.stringify(tracks));
      setTracksVersion((v) => v + 1);
      pushToServer(undefined, undefined, { [circleId]: tracks });
    } catch (e) {
      console.error(`Failed to save tracks for circle ${circleId}`, e);
    }
  };

  const addCircleTrack = (
    circleId: string,
    track: Omit<TrackDefinition, 'id'> & { id?: string }
  ): TrackDefinition => {
    const existing = getCircleTracks(circleId);
    const newId = track.id || `track_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newTrack: TrackDefinition = {
      ...track,
      id: newId,
      circleId,
      createdAt: track.createdAt || new Date().toISOString(),
    };
    const updated = [...existing, newTrack];
    saveCircleTracks(circleId, updated);
    return newTrack;
  };

  const updateCircleTrack = (
    circleId: string,
    trackId: string,
    updated: Partial<TrackDefinition>
  ) => {
    const existing = getCircleTracks(circleId);
    const updatedList = existing.map((t) => (t.id === trackId ? { ...t, ...updated } : t));
    saveCircleTracks(circleId, updatedList);
  };

  const deleteCircleTrack = (circleId: string, trackId: string) => {
    const existing = getCircleTracks(circleId);
    const filtered = existing.filter((t) => t.id !== trackId);
    saveCircleTracks(circleId, filtered);
  };

  // Persist to localStorage whenever settings change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      if (settings.trackingMode) {
        localStorage.setItem('sms_tracking_mode', settings.trackingMode);
      }
    } catch (e) {
      console.error('Failed to persist tracking settings', e);
    }
  }, [settings]);

  const updateSettings = (partial: Partial<CircleTrackingSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...partial };
      if (partial.workingDaysPerWeek !== undefined) {
        updated.weeklyWorkingDays = partial.workingDaysPerWeek;
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        if (updated.trackingMode) {
          localStorage.setItem('sms_tracking_mode', updated.trackingMode);
        }
      } catch (e) {}
      pushToServer(updated);
      return updated;
    });
  };

  const updateTrackConfig = (trackKey: keyof CircleTracksConfig, updatedTrack: Partial<TrackDefinition>) => {
    setSettings((prev) => {
      const updated = {
        ...prev,
        circleTracks: {
          ...prev.circleTracks,
          [trackKey]: {
            ...prev.circleTracks[trackKey],
            ...updatedTrack,
          },
        },
      };
      pushToServer(updated);
      return updated;
    });
  };

  const toggleTrackingMode = (explicitMode?: 'classic' | 'smart') => {
    setSettings((prev) => {
      const newMode = explicitMode || (prev.trackingMode === 'smart' ? 'classic' : 'smart');
      const updated = {
        ...prev,
        trackingMode: newMode,
      };
      try {
        localStorage.setItem('sms_tracking_mode', newMode);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {}
      pushToServer(updated);
      return updated;
    });
  };

  const setWorkingDays = (days: number) => {
    const validDays = Math.max(1, Math.min(7, days));
    setSettings((prev) => {
      const updated = {
        ...prev,
        workingDaysPerWeek: validDays,
        weeklyWorkingDays: validDays,
      };
      pushToServer(updated);
      return updated;
    });
  };

  const resetToDefaults = () => {
    setSettings(DEFAULT_TRACKING_SETTINGS);
    pushToServer(DEFAULT_TRACKING_SETTINGS);
  };

  const isSmartMode = settings.trackingMode === 'smart';

  // Circle-Scoped General Settings & Recitation Days Implementation
  const getCircleGeneralSettings = (circleId?: string): CircleGeneralSettings => {
    if (!circleId) {
      return {
        workingDaysPerWeek: settings.workingDaysPerWeek || 5,
        trackingMode: settings.trackingMode || 'smart',
      };
    }
    try {
      const key = `${CIRCLE_SETTINGS_PREFIX}${circleId}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        const resolvedMode: 'classic' | 'smart' =
          parsed.trackingMode === 'classic'
            ? 'classic'
            : parsed.trackingMode === 'smart'
            ? 'smart'
            : settings.trackingMode || 'smart';

        return {
          workingDaysPerWeek: typeof parsed.workingDaysPerWeek === 'number' ? parsed.workingDaysPerWeek : (settings.workingDaysPerWeek || 5),
          trackingMode: resolvedMode,
          enableWeeklyConsolidation: typeof parsed.enableWeeklyConsolidation === 'boolean' ? parsed.enableWeeklyConsolidation : false,
        };
      }
    } catch (e) {
      console.error(`Failed to load general settings for circle ${circleId}`, e);
    }
    return {
      workingDaysPerWeek: settings.workingDaysPerWeek || 5,
      trackingMode: settings.trackingMode || 'smart',
      enableWeeklyConsolidation: false,
    };
  };

  const updateCircleGeneralSettings = (circleId: string, partial: Partial<CircleGeneralSettings>) => {
    if (!circleId) return;
    try {
      const current = getCircleGeneralSettings(circleId);
      const updated: CircleGeneralSettings = {
        workingDaysPerWeek: partial.workingDaysPerWeek !== undefined ? Math.max(1, Math.min(7, partial.workingDaysPerWeek)) : current.workingDaysPerWeek,
        trackingMode: partial.trackingMode || current.trackingMode,
        enableWeeklyConsolidation: partial.enableWeeklyConsolidation !== undefined ? partial.enableWeeklyConsolidation : (current.enableWeeklyConsolidation || false),
      };
      localStorage.setItem(`${CIRCLE_SETTINGS_PREFIX}${circleId}`, JSON.stringify(updated));

      // Synchronize trackingMode with global state when explicitly specified
      if (partial.trackingMode) {
        setSettings(prev => ({
          ...prev,
          trackingMode: partial.trackingMode!
        }));
        try {
          localStorage.setItem('sms_tracking_mode', partial.trackingMode);
          const currentStorage = localStorage.getItem(STORAGE_KEY);
          if (currentStorage) {
            const parsed = JSON.parse(currentStorage);
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...parsed, trackingMode: partial.trackingMode }));
          }
        } catch (e) {}
      }

      setTracksVersion((v) => v + 1);

      // Push to server so circle settings persist across server restarts & devices
      pushToServer(partial.trackingMode ? { trackingMode: partial.trackingMode } : undefined, { [circleId]: updated });
    } catch (e) {
      console.error(`Failed to save general settings for circle ${circleId}`, e);
    }
  };

  return (
    <CircleSettingsContext.Provider
      value={{
        settings,
        updateSettings,
        updateTrackConfig,
        toggleTrackingMode,
        setWorkingDays,
        resetToDefaults,
        isSmartMode,
        getCircleTracks,
        saveCircleTracks,
        addCircleTrack,
        updateCircleTrack,
        deleteCircleTrack,
        tracksVersion,
        getCircleGeneralSettings,
        updateCircleGeneralSettings,
      }}
    >
      {children}
    </CircleSettingsContext.Provider>
  );
};

export function useCircleSettings(): CircleSettingsContextType {
  const context = useContext(CircleSettingsContext);
  if (!context) {
    // Graceful fallback for components rendered outside provider
    return {
      settings: DEFAULT_TRACKING_SETTINGS,
      updateSettings: () => {},
      updateTrackConfig: () => {},
      toggleTrackingMode: () => {},
      setWorkingDays: () => {},
      resetToDefaults: () => {},
      isSmartMode: false,
      getCircleTracks: (circleId?: string) => getInitialCircleTracks(circleId),
      saveCircleTracks: () => {},
      addCircleTrack: (circleId, track) => ({ ...track, id: 'temp', circleId }),
      updateCircleTrack: () => {},
      deleteCircleTrack: () => {},
      tracksVersion: 0,
      getCircleGeneralSettings: () => ({
        workingDaysPerWeek: 5,
        trackingMode: 'smart',
      }),
      updateCircleGeneralSettings: () => {},
    };
  }
  return context;
}
