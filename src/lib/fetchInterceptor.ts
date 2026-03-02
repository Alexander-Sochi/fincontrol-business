'use client';
import { COOKIE_NAMES } from '@/lib/cookieNames';

interface CustomRequestInit extends RequestInit {
  skipAuthRefresh?: boolean;
}

const staticPaths = [
  '/icons/',
  '/images/',
  '/assets/',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.ico'
];

async function refreshAccessToken(): Promise<boolean> {
  try {
    const response = await originalFetch('/api/auth/refreshToken', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      skipAuthRefresh: true
    } as CustomRequestInit);

    if (!response.ok) {
      if (response.status === 401) {
        window.location.href = '/login';
      }
      return false;
    }

    await new Promise(resolve => setTimeout(resolve, 100));
    return true;
  } catch (error) {
    console.error('Error refreshing token:', error);
    return false;
  }
}

const originalFetch = typeof window !== 'undefined' ? window.fetch : fetch;

async function getAccessToken(): Promise<string | null> {
  const cookies = document.cookie.split(';');
  const tokenCookie = cookies.find(cookie => cookie.trim().startsWith(`${COOKIE_NAMES.ACCESS}=`));
  return tokenCookie ? decodeURIComponent(tokenCookie.split('=')[1]) : null;
}

const customFetch = async (input: RequestInfo | URL, init?: CustomRequestInit): Promise<Response> => {
  try {
    const url = input instanceof URL ? input.pathname : input.toString();
    const isStaticResource = staticPaths.some(path => 
      url.includes(path) || url.endsWith(path)
    );

    if (isStaticResource) {
      return originalFetch(input, init);
    }

    const currentToken = await getAccessToken();
    const initialInit = {
      ...init,
      headers: {
        ...(init?.headers || {}),
        'Authorization': currentToken ? `Bearer ${currentToken}` : undefined
      } as HeadersInit
    };

    const response = await originalFetch(input, initialInit);

    if (response.status === 401 && !init?.skipAuthRefresh) {
      const refreshSuccess = await refreshAccessToken();
      
      if (refreshSuccess) {
        const newToken = await getAccessToken();
        
        if (!newToken) {
          return response;
        }

        const newInit: CustomRequestInit = {
          ...init,
          headers: {
            ...(init?.headers || {}),
            'Authorization': `Bearer ${newToken}`,
            'Content-Type': 'application/json'
          } as HeadersInit,
          skipAuthRefresh: true
        };

        const retryResponse = await originalFetch(input, newInit);
        return retryResponse;
      }
    }

    return response;
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
};

if (typeof window !== 'undefined') {
  window.fetch = customFetch;
}

export default customFetch; 