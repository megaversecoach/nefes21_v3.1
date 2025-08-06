// NEFES21 Unified Platform - Admin Login Page
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Shield, Lock, Mail } from "lucide-react";

// Admin login form schema
const adminLoginSchema = z.object({
  email: z.string().email("Geçerli bir email adresi girin"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalı"),
});

type AdminLoginData = z.infer<typeof adminLoginSchema>;

export default function AdminLoginPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const loginMutation = useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", credentials);
      return response as any;
    },
    onSuccess: async (data) => {
      // Store token
      localStorage.setItem('authToken', data.data.token);
      
      // Update auth query cache immediately
      queryClient.setQueryData(["/api/auth/me"], data.data.user);
      
      // Invalidate and refetch to ensure fresh data
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      
      toast({
        title: "Başarılı",
        description: "Admin paneline yönlendiriliyorsunuz...",
      });

      // Wait a bit then redirect to admin panel
      setTimeout(() => {
        window.location.href = '/admin';
      }, 1500);
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Giriş yapılamadı",
        variant: "destructive",
      });
    },
  });

  const form = useForm<AdminLoginData>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (data: AdminLoginData) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-900 to-black flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-red-800">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold text-red-600">
            Admin Paneli
          </CardTitle>
          <CardDescription className="text-gray-400">
            Sistem yöneticisi girişi
          </CardDescription>
          
          {/* Admin Access Notice */}
          <div className="mt-4 p-4 bg-red-950 border border-red-800 rounded-lg">
            <h3 className="text-sm font-semibold text-red-400 mb-2">⚠️ Yetkilendirilmiş Erişim</h3>
            <div className="space-y-1 text-xs text-red-300">
              <div>• Sadece sistem yöneticileri erişebilir</div>
              <div>• Blog import ve kullanıcı yönetimi</div>
              <div>• Platform ayarları ve istatistikler</div>
              <div>• Tüm içerik ve veri yönetimi</div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Admin Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@nefes21.com"
                className="border-red-800 focus:border-red-600"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-sm text-red-400">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Admin Şifresi
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                className="border-red-800 focus:border-red-600"
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p className="text-sm text-red-400">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Giriş yapılıyor...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-4 w-4" />
                  Admin Girişi
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-red-800 text-center">
            <p className="text-xs text-gray-500">
              Yazarlar için: <a href="/auth" className="text-red-400 hover:text-red-300">Normal Giriş</a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}