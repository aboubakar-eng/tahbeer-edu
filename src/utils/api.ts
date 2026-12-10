import { getStoredServerUrl } from './localAuth';

let isAuthRevoking = false;

/**
 * 🔒 Safe Network Client wrapper to avoid altering read-only browser properties.
 * Cleans user context and forces redirection under unauthorized (401) states.
 */
export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  try {
    const token = localStorage.getItem('sms_auth_token');
    const headers = new Headers(init?.headers || {});
    
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const complexId = localStorage.getItem('sms_complex_id');
    if (complexId && !headers.has('x-complex-id')) {
      headers.set('x-complex-id', complexId);
    }

    let userRole = localStorage.getItem('sms_user_role');
    if (!userRole) {
      try {
        const savedUser = localStorage.getItem('sms_logged_in_user');
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
          if (parsedUser?.role === 'supervisor' || parsedUser?.role === 'admin') {
            userRole = 'admin';
          } else if (parsedUser?.role) {
            userRole = parsedUser.role;
          }
          if (userRole) localStorage.setItem('sms_user_role', userRole);
        }
      } catch (e) {}
    }
    if (userRole && !headers.has('x-user-role')) {
      headers.set('x-user-role', userRole);
    }

    let urlString = typeof input === 'string' ? input : input.toString();
    const serverUrl = getStoredServerUrl();
    if (serverUrl && urlString.startsWith('/api/')) {
      urlString = `${serverUrl}${urlString}`;
    }

    const modifiedInit: RequestInit = {
      cache: 'no-store',
      ...init,
      headers
    };

    // Automatic retry on transient mobile Wi-Fi / keep-alive socket drops
    let response: Response | null = null;
    let lastFetchErr: any = null;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        response = await fetch(urlString, modifiedInit);
        lastFetchErr = null;
        break;
      } catch (fetchErr) {
        lastFetchErr = fetchErr;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, attempt * 400));
        }
      }
    }

    if (!response) {
      throw lastFetchErr || new Error('Network fetch failed');
    }

    // Wrap json() safely to prevent syntax errors when server returns HTML or non-JSON
    const originalJson = response.json.bind(response);
    response.json = async () => {
      try {
        return await originalJson();
      } catch (err) {
        console.warn('[apiFetch] Non-JSON response received from server for:', urlString);
        return {
          error: response!.ok 
            ? 'استجابة الخادم غير صالحة.' 
            : `خطأ في الخادم (رمز ${response!.status}). يرجى التأكد من تشغيل خادم النظام.`
        };
      }
    };

    // If session/JWT token is expired or invalid on protected routes
    if (response.status === 401) {
      const cloned = response.clone();
      cloned.json().then(data => {
        if (data && data.error && (data.error.includes('JWT') || data.error.includes('جلسة العمل') || data.error.includes('رمز التفويض') || data.error.includes('هويتك الإلكترونية'))) {
          if (!isAuthRevoking) {
            isAuthRevoking = true;
            console.warn('[Security Auth] Token expired or invalid. Revoking local session...');
            localStorage.removeItem('sms_auth_token');
            localStorage.removeItem('sms_logged_in_user');
            window.dispatchEvent(new CustomEvent('sms-unauthorized-auth'));
            setTimeout(() => {
              isAuthRevoking = false;
            }, 2000);
          }
        }
      }).catch(() => {});
    }

    return response;
  } catch (error) {
    console.warn('[Offline Mode] Network fetch failed after retries, falling back to local handlers.');
    // Construct a mock response to prevent throwing so local storage handlers can take over.
    return new Response(JSON.stringify({ error: 'تعذر الاتصال بالخادم، يرجى التأكد من تشغيل خادم النظام.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
