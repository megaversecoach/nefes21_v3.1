// Token Debug Page
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function TokenDebug() {
  const [token, setToken] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    const currentToken = localStorage.getItem('authToken');
    setToken(currentToken);
  }, []);

  const clearToken = () => {
    localStorage.removeItem('authToken');
    setToken(null);
    toast({ title: "Token temizlendi" });
  };

  const testLogin = async () => {
    try {
      const response = await apiRequest("POST", "/api/auth/login", {
        email: "admin@nefes21.com",
        password: "123456"
      });
      
      console.log('Login response:', response);
      
      if (response.success && response.data.token) {
        localStorage.setItem('authToken', response.data.token);
        setToken(response.data.token);
        setTestResult(response);
        toast({ title: "Login başarılı!", description: "Token kaydedildi" });
      }
    } catch (error: any) {
      setTestResult({ error: error.message });
      toast({ title: "Login hata", description: error.message, variant: "destructive" });
    }
  };

  const testAuth = async () => {
    try {
      const response = await apiRequest("GET", "/api/auth/me");
      setTestResult(response);
      toast({ title: "Auth test başarılı" });
    } catch (error: any) {
      setTestResult({ error: error.message });
      toast({ title: "Auth test hata", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Token Debug Panel</h1>
        
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Current Token</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <strong>Token exists:</strong> {token ? 'Yes' : 'No'}
                </div>
                {token && (
                  <div>
                    <strong>Token preview:</strong> {token.substring(0, 50)}...
                  </div>
                )}
                <div className="space-x-2">
                  <Button onClick={clearToken} variant="destructive">
                    Clear Token
                  </Button>
                  <Button onClick={testLogin}>
                    Test Login
                  </Button>
                  <Button onClick={testAuth}>
                    Test Auth
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {testResult && (
            <Card>
              <CardHeader>
                <CardTitle>Test Result</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="bg-gray-800 p-4 rounded text-sm overflow-auto">
                  {JSON.stringify(testResult, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}