import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { getComplexId, isComplexActive } from '../utils/complexManager';
import { CLOUD_SYNC_ENABLED } from '../config';

let globalIsUnlocked = false;
let unlockTimeout: any = null;
const listeners: Set<() => void> = new Set();

const notifyListeners = () => {
  listeners.forEach(listener => listener());
};

export const updatePrivacySettingsInFirestore = async (settings: {
  enabled?: boolean;
  password?: string;
  duration?: string;
}) => {
  if (!CLOUD_SYNC_ENABLED) return;
  const complexId = getComplexId();
  if (complexId && isComplexActive()) {
    try {
      const settingsRef = doc(db, 'complexes', complexId, 'system_settings', 'default');
      const payload: Record<string, any> = {
        updatedAt: serverTimestamp()
      };
      if (settings.enabled !== undefined) {
        payload.sms_privacy_enabled = String(settings.enabled);
      }
      if (settings.password !== undefined) {
        payload.sms_privacy_password = settings.password;
      }
      if (settings.duration !== undefined) {
        payload.sms_privacy_duration = settings.duration;
      }
      await setDoc(settingsRef, payload, { merge: true });
    } catch (err) {
      console.warn('Failed to update privacy settings in Firestore:', err);
    }
  }
};

export const usePrivacyMode = () => {
  const [isUnlocked, setIsUnlocked] = useState(globalIsUnlocked);
  const [enabled, setEnabled] = useState(localStorage.getItem('sms_privacy_enabled') === 'true');

  useEffect(() => {
    const listener = () => {
      setIsUnlocked(globalIsUnlocked);
      setEnabled(localStorage.getItem('sms_privacy_enabled') === 'true');
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  // Real-time synchronization scoped to the active complex in Firestore
  useEffect(() => {
    if (!CLOUD_SYNC_ENABLED) return;
    const complexId = getComplexId();
    if (!complexId || !isComplexActive()) return;

    const settingsRef = doc(db, 'complexes', complexId, 'system_settings', 'default');
    const unsubscribe = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        let changed = false;

        if (data.sms_privacy_enabled !== undefined) {
          const remoteEnabled = data.sms_privacy_enabled === 'true';
          const localEnabled = localStorage.getItem('sms_privacy_enabled') === 'true';
          if (remoteEnabled !== localEnabled) {
            localStorage.setItem('sms_privacy_enabled', String(remoteEnabled));
            changed = true;
          }
        }

        if (data.sms_privacy_password !== undefined) {
          const currentPassword = localStorage.getItem('sms_privacy_password');
          if (currentPassword !== data.sms_privacy_password) {
            localStorage.setItem('sms_privacy_password', data.sms_privacy_password);
            changed = true;
          }
        }

        if (data.sms_privacy_duration !== undefined) {
          const currentDuration = localStorage.getItem('sms_privacy_duration');
          if (currentDuration !== data.sms_privacy_duration) {
            localStorage.setItem('sms_privacy_duration', data.sms_privacy_duration);
            changed = true;
          }
        }

        if (changed) {
          notifyListeners();
        }
      }
    }, (error) => {
      console.warn('Error listening to privacy settings in Firestore:', error);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const unlock = (password: string) => {
    const savedPassword = localStorage.getItem('sms_privacy_password');
    if (password === savedPassword) {
      globalIsUnlocked = true;
      notifyListeners();

      if (unlockTimeout) clearTimeout(unlockTimeout);

      const durationStr = localStorage.getItem('sms_privacy_duration') || '1';
      const durationMins = parseInt(durationStr, 10);
      
      // If 0, 30 seconds
      const durationMs = durationMins === 0 ? 30 * 1000 : durationMins * 60 * 1000;
      
      unlockTimeout = setTimeout(() => {
        globalIsUnlocked = false;
        notifyListeners();
      }, durationMs);

      return true;
    }
    return false;
  };

  const lock = () => {
    if (unlockTimeout) clearTimeout(unlockTimeout);
    globalIsUnlocked = false;
    notifyListeners();
  };
  
  const refreshSettings = () => {
     notifyListeners();
  };

  return { enabled, isUnlocked, unlock, lock, refreshSettings };
};
