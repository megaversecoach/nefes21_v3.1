// NEFES21 Unified Platform - Auth Hook
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: number;
  email: string;
  fullName: string;
  role: string;
  avatarUrl?: string;
  bio?: string;
  isActive: boolean;
}

interface AuthResponse {
  user: User;
  token: string;
}

// Get current user
export function useAuth() {
  // Sadece token varsa sorgu yap
  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
  
  // Clear invalid tokens automatically
  if (token === 'undefined' || token === 'null' || token === '') {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
    }
    return {
      user: null,
      isLoading: false,
      isAuthenticated: false,
      error: null
    };
  }
  
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    enabled: !!token, // Sadece token varsa çalıştır
    retry: false,
    staleTime: 30 * 60 * 1000, // 30 minutes - prevent frequent checks
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Don't refetch on mount to prevent redirects
    refetchInterval: false, // No automatic refetching
    gcTime: 60 * 60 * 1000, // 60 minutes garbage collection time
    refetchOnReconnect: false, // Don't refetch on reconnect
  });

  // Debug logging disabled to prevent excessive console output
  // if (process.env.NODE_ENV === 'development') {
  //   console.log('useAuth debug:', { 
  //     token: !!token, 
  //     tokenPreview: token ? token.substring(0, 20) + '...' : null,
  //     user, 
  //     isLoading, 
  //     error: error ? error.message || error : null 
  //   });
  // }

  return {
    user,
    isLoading: token ? isLoading : false, // Token yoksa loading gösterme
    isAuthenticated: !!user && !error && !!token,
    error
  };
}

// Login mutation
export function useLogin(redirectTo?: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", credentials);
      return response as AuthResponse;
    },
    onSuccess: (response) => {
      console.log('Login response:', response);
      
      // Extract data from response
      const data = response.data || response;
      const token = data.token;
      const user = data.user;
      
      if (!token) {
        console.error('No token received!');
        toast({
          title: "Hata",
          description: "Giriş başarısız - token bulunamadı",
          variant: "destructive",
        });
        return;
      }
      
      // Store token
      localStorage.setItem('authToken', token);
      console.log('Token saved to localStorage');
      
      // Set authorization header for future requests
      const event = new CustomEvent('authTokenChanged', { 
        detail: { token: token } 
      });
      window.dispatchEvent(event);
      
      // Update auth query cache immediately
      if (user) {
        queryClient.setQueryData(["/api/auth/me"], user);
      }
      
      // Force immediate query refetch to ensure token is working  
      // Only invalidate auth query during login, not during admin operations
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"], exact: true });
      
      toast({
        title: "Başarılı", 
        description: "Giriş yapıldı!",
      });

      // Ensure token is properly set before redirect
      setTimeout(() => {
        console.log('Login redirect - redirectTo:', redirectTo);
        console.log('Login redirect - user role:', user?.role);
        console.log('Login redirect - token stored:', localStorage.getItem('authToken') ? 'yes' : 'no');
        
        // Force page reload to ensure auth state is refreshed
        if (redirectTo) {
          console.log('Redirecting to:', redirectTo);
          window.location.href = redirectTo;
        } else if (user && user.role === 'admin') {
          console.log('Redirecting to admin panel');
          window.location.href = '/admin';
        } else if (user && user.role === 'author') {
          console.log('Redirecting to yazar panel');
          window.location.href = '/yazar-panel';
        } else {
          console.log('Redirecting to dashboard');
          window.location.href = '/dashboard';
        }
      }, 300);
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Giriş yapılamadı",
        variant: "destructive",
      });
    },
  });
}

// Register mutation
export function useRegister() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (userData: {
      email: string;
      password: string;
      fullName: string;
      birthDate?: string;
      phone?: string;
    }) => {
      const response = await apiRequest("POST", "/api/auth/register", userData);
      return response as AuthResponse;
    },
    onSuccess: (data) => {
      // Store token
      localStorage.setItem('authToken', data.token);
      
      // Set authorization header for future requests
      const event = new CustomEvent('authTokenChanged', { 
        detail: { token: data.token } 
      });
      window.dispatchEvent(event);
      
      // Update auth query cache
      queryClient.setQueryData(["/api/auth/me"], data.user);
      
      toast({
        title: "Başarılı",
        description: "Hesabınız oluşturuldu!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Kayıt yapılamadı",
        variant: "destructive",
      });
    },
  });
}

// Logout function
export function useLogout() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      // Clear token
      localStorage.removeItem('authToken');
      
      // Clear authorization header
      const event = new CustomEvent('authTokenChanged', { 
        detail: { token: null } 
      });
      window.dispatchEvent(event);
      
      // Clear all queries
      queryClient.clear();
      
      return true;
    },
    onSuccess: () => {
      toast({
        title: "Başarılı",
        description: "Çıkış yapıldı!",
      });
    },
  });
}

// Update profile mutation
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (profileData: {
      fullName?: string;
      bio?: string;
      phone?: string;
      birthDate?: string;
    }) => {
      return await apiRequest("PUT", "/api/auth/profile", profileData);
    },
    onSuccess: () => {
      // Invalidate user data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      
      toast({
        title: "Başarılı",
        description: "Profil güncellendi!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Profil güncellenemedi",
        variant: "destructive",
      });
    },
  });
}