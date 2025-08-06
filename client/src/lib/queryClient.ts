import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<any> {
  const token = localStorage.getItem('authToken');
  const headers: Record<string, string> = {};
  
  // FormData için Content-Type header'ını otomatik ayarlanması için ekleme
  const isFormData = data instanceof FormData;
  if (data && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  
  if (token && token !== 'undefined' && token !== 'null' && token.trim() !== '') {
    headers.Authorization = `Bearer ${token}`;
    // Debug logging disabled to prevent excessive console output
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('apiRequest with token for', url + ':', token.substring(0, 20) + '...');
    // }
  } else {
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('apiRequest without token for', url, ', token value:', token);
    // }
  }

  if (process.env.NODE_ENV === 'development' && (url.includes('enhance-content') || url.includes('kgtv-mail-list'))) {
    console.log(`Request headers for ${url}:`, headers);
  }

  // AbortController with extended timeout for large uploads
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30 * 60 * 1000); // 30 minutes timeout

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: isFormData ? data : (data ? JSON.stringify(data) : undefined),
      credentials: "include",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (process.env.NODE_ENV === 'development' && url.includes('enhance-content')) {
      console.log('AI Enhancement response status:', res.status);
    }

    await throwIfResNotOk(res);
    return await res.json();
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout after 30 minutes - please try with smaller files');
    }
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const token = localStorage.getItem('authToken');
    const headers: Record<string, string> = {};
    
    // Clean up invalid tokens
    if (token === 'undefined' || token === 'null' || token === '' || !token) {
      localStorage.removeItem('authToken');
      // Debug logging disabled to prevent excessive console output
      // if (process.env.NODE_ENV === 'development') {
      //   console.log('Query without token (cleaned invalid token)');
      // }
    } else {
      headers.Authorization = `Bearer ${token}`;
      // if (process.env.NODE_ENV === 'development') {
      //   console.log('Query with token:', token.substring(0, 20) + '...');
      // }
    }

    const res = await fetch(queryKey.join("/") as string, {
      headers,
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 2 * 60 * 1000, // 2 dakika stale time
      gcTime: 5 * 60 * 1000, // 5 dakika garbage collection time
      retry: 1, // Sadece 1 kez retry
    },
    mutations: {
      retry: false,
    },
  },
});
