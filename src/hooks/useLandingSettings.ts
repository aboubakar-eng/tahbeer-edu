import { apiFetch } from "../utils/api";
import { useState, useEffect } from 'react';

export interface LandingSettings {
  visionTitle?: string;
  visionText?: string;
  aboutTitle?: string;
  aboutText?: string;
  locationTitle?: string;
  locationText?: string;
  stats?: {
    students?: string;
    circles?: string;
    graduates?: string;
    teachers?: string;
    experience?: string;
  };
}

export const useLandingSettings = () => {
  const [settings, setSettings] = useState<LandingSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const response = await apiFetch('/api/public/landing-settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Failed to fetch landing settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const saveSettings = async (newSettings: LandingSettings) => {
    try {
      const token = localStorage.getItem('sms_auth_token');
      const response = await apiFetch('/api/admin/landing-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newSettings)
      });
      if (response.ok) {
        setSettings(newSettings);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to save landing settings:', error);
      return false;
    }
  };

  return { settings, isLoading, saveSettings, refetch: fetchSettings };
};
