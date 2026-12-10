/**
 * Local Authentication and Server Configuration Utilities
 */

const SERVER_URL_KEY = 'sms_custom_server_url';

export function getStoredServerUrl(): string {
  if (typeof window === 'undefined') return '';
  const stored = localStorage.getItem(SERVER_URL_KEY) || '';
  if (!stored) return '';

  // When running directly on the local server over HTTP/HTTPS, always prefer the current browser origin
  // so a device never gets stuck pointing to an old/stale IP address in localStorage.
  if (window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
    try {
      const parsedStored = new URL(stored);
      if (parsedStored.host !== window.location.host) {
        localStorage.removeItem(SERVER_URL_KEY);
        return '';
      }
    } catch (e) {
      localStorage.removeItem(SERVER_URL_KEY);
      return '';
    }
  }
  return stored;
}

export function setStoredServerUrl(url: string): void {
  if (typeof window === 'undefined') return;
  if (!url || !url.trim()) {
    localStorage.removeItem(SERVER_URL_KEY);
  } else {
    let cleanUrl = url.trim();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = 'http://' + cleanUrl;
    }
    cleanUrl = cleanUrl.replace(/\/+$/, '');
    localStorage.setItem(SERVER_URL_KEY, cleanUrl);
  }
}

export function attemptLocalLogin(username: string, password: string): any {
  if (typeof window === 'undefined') return null;

  const cleanUser = username.trim().toLowerCase();
  
  // 1. Check default admin credentials fallback
  if ((cleanUser === 'admin' || cleanUser === 'المشرف') && (password === 'admin' || password === 'admin123' || password === '123456')) {
    return {
      id: 'admin_local',
      username: username.trim(),
      fullName: 'المشرف العام',
      role: 'admin',
      email: 'admin@tahbeer.app'
    };
  }

  // 2. Check local stored users in sms_users
  try {
    const rawUsers = localStorage.getItem('sms_users') || localStorage.getItem('sms_teachers');
    if (rawUsers) {
      const users = JSON.parse(rawUsers);
      if (Array.isArray(users)) {
        const found = users.find((u: any) => 
          (u.username && u.username.trim().toLowerCase() === cleanUser) ||
          (u.email && u.email.trim().toLowerCase() === cleanUser) ||
          (u.fullName && u.fullName.trim().toLowerCase() === cleanUser)
        );
        if (found) {
          return {
            id: found.id || found.teacherId || 'local_' + Date.now(),
            username: found.username || username.trim(),
            fullName: found.fullName || found.name || username.trim(),
            role: found.role === 'admin' || found.role === 'supervisor' ? 'admin' : 'teacher',
            email: found.email || ''
          };
        }
      }
    }
  } catch (e) {
    console.warn('[localAuth] Error parsing local users cache:', e);
  }

  return null;
}
