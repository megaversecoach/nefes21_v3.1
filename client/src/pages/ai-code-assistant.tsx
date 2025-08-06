import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Code, 
  Play, 
  Search, 
  CheckCircle, 
  AlertCircle, 
  Zap, 
  BookOpen,
  Bug,
  Sparkles,
  Loader2
} from "lucide-react";
import PageNavigation from "@/components/PageNavigation";

interface CodeRequest {
  prompt?: string;
  code?: string;
  language: string;
  framework?: string;
  description?: string;
  reviewType?: 'security' | 'performance' | 'best-practices' | 'general';
  level?: 'beginner' | 'intermediate' | 'advanced';
  errorDescription?: string;
  optimizationType?: 'performance' | 'memory' | 'readability' | 'size';
}

export default function AICodeAssistant() {
  const [activeTab, setActiveTab] = useState("generate");
  const [request, setRequest] = useState<CodeRequest>({
    language: "javascript"
  });
  const [result, setResult] = useState<string>("");
  const { toast } = useToast();

  // Programlama dilleri
  const languages = [
    { value: "javascript", label: "JavaScript" },
    { value: "typescript", label: "TypeScript" },
    { value: "python", label: "Python" },
    { value: "java", label: "Java" },
    { value: "csharp", label: "C#" },
    { value: "php", label: "PHP" },
    { value: "go", label: "Go" },
    { value: "rust", label: "Rust" },
    { value: "cpp", label: "C++" },
    { value: "sql", label: "SQL" },
    { value: "html", label: "HTML" },
    { value: "css", label: "CSS" }
  ];

  // Framework seçenekleri
  const frameworks = {
    javascript: ["React", "Vue", "Angular", "Node.js", "Express"],
    typescript: ["React", "Vue", "Angular", "Node.js", "Express", "NestJS"],
    python: ["Django", "Flask", "FastAPI", "Pandas", "NumPy"],
    java: ["Spring", "Spring Boot", "Hibernate"],
    csharp: [".NET", "ASP.NET Core", "Entity Framework"],
    php: ["Laravel", "Symfony", "CodeIgniter"]
  };

  // Kod üretme mutation
  const generateCodeMutation = useMutation({
    mutationFn: async (data: CodeRequest) => {
      const response = await apiRequest('POST', '/api/ai-code/generate', {
        prompt: data.prompt,
        language: data.language,
        framework: data.framework,
        description: data.description
      });
      return response.data;
    },
    onSuccess: (data) => {
      setResult(data.code);
      toast({
        title: "Kod Başarıyla Üretildi",
        description: "AI tarafından kod üretimi tamamlandı.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Kod üretimi sırasında hata oluştu.",
        variant: "destructive",
      });
    },
  });

  // Kod inceleme mutation
  const reviewCodeMutation = useMutation({
    mutationFn: async (data: CodeRequest) => {
      const response = await apiRequest('POST', '/api/ai-code/review', {
        code: data.code,
        language: data.language,
        reviewType: data.reviewType
      });
      return response.data;
    },
    onSuccess: (data) => {
      setResult(data.review);
      toast({
        title: "Kod İncelemesi Tamamlandı",
        description: "AI tarafından kod analizi tamamlandı.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Kod incelemesi sırasında hata oluştu.",
        variant: "destructive",
      });
    },
  });

  // Kod açıklama mutation
  const explainCodeMutation = useMutation({
    mutationFn: async (data: CodeRequest) => {
      const response = await apiRequest('POST', '/api/ai-code/explain', {
        code: data.code,
        language: data.language,
        level: data.level
      });
      return response.data;
    },
    onSuccess: (data) => {
      setResult(data.explanation);
      toast({
        title: "Kod Açıklaması Hazırlandı",
        description: "AI tarafından kod açıklaması tamamlandı.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Kod açıklaması sırasında hata oluştu.",
        variant: "destructive",
      });
    },
  });

  // Kod debug mutation
  const debugCodeMutation = useMutation({
    mutationFn: async (data: CodeRequest) => {
      const response = await apiRequest('POST', '/api/ai-code/debug', {
        code: data.code,
        language: data.language,
        errorDescription: data.errorDescription
      });
      return response.data;
    },
    onSuccess: (data) => {
      setResult(data.solution);
      toast({
        title: "Debug Çözümü Hazır",
        description: "AI tarafından hata analizi ve çözümü tamamlandı.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Debug işlemi sırasında hata oluştu.",
        variant: "destructive",
      });
    },
  });

  // Kod optimizasyon mutation
  const optimizeCodeMutation = useMutation({
    mutationFn: async (data: CodeRequest) => {
      const response = await apiRequest('POST', '/api/ai-code/optimize', {
        code: data.code,
        language: data.language,
        optimizationType: data.optimizationType
      });
      return response.data;
    },
    onSuccess: (data) => {
      setResult(data.optimizedCode);
      toast({
        title: "Kod Optimizasyonu Tamamlandı",
        description: "AI tarafından kod optimizasyonu tamamlandı.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Kod optimizasyonu sırasında hata oluştu.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    switch (activeTab) {
      case "generate":
        if (!request.prompt) {
          toast({
            title: "Hata",
            description: "Lütfen kod üretimi için bir açıklama girin.",
            variant: "destructive",
          });
          return;
        }
        generateCodeMutation.mutate(request);
        break;
      case "review":
        if (!request.code) {
          toast({
            title: "Hata",
            description: "Lütfen incelenecek kodu girin.",
            variant: "destructive",
          });
          return;
        }
        reviewCodeMutation.mutate(request);
        break;
      case "explain":
        if (!request.code) {
          toast({
            title: "Hata",
            description: "Lütfen açıklanacak kodu girin.",
            variant: "destructive",
          });
          return;
        }
        explainCodeMutation.mutate(request);
        break;
      case "debug":
        if (!request.code) {
          toast({
            title: "Hata",
            description: "Lütfen debug edilecek kodu girin.",
            variant: "destructive",
          });
          return;
        }
        debugCodeMutation.mutate(request);
        break;
      case "optimize":
        if (!request.code) {
          toast({
            title: "Hata",
            description: "Lütfen optimize edilecek kodu girin.",
            variant: "destructive",
          });
          return;
        }
        optimizeCodeMutation.mutate(request);
        break;
    }
  };

  const isLoading = generateCodeMutation.isPending || 
                   reviewCodeMutation.isPending || 
                   explainCodeMutation.isPending || 
                   debugCodeMutation.isPending || 
                   optimizeCodeMutation.isPending;

  return (
    <div className="min-h-screen bg-black text-white">
      <PageNavigation />
      
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-red-900/20 to-black py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-6">
              <Code className="h-16 w-16 text-red-500 mr-4" />
              <h1 className="text-5xl font-bold">AI Kodlama Asistanı</h1>
            </div>
            <p className="text-xl text-gray-300 mb-8">
              OpenAI destekli AI kodlama asistanı ile kod üretin, inceleyin, debug edin ve optimize edin
            </p>
            <div className="flex items-center justify-center space-x-6">
              <Badge variant="secondary" className="px-4 py-2">
                <Sparkles className="h-4 w-4 mr-2" />
                OpenAI GPT-4
              </Badge>
              <Badge variant="secondary" className="px-4 py-2">
                <Code className="h-4 w-4 mr-2" />
                12+ Dil Desteği
              </Badge>
              <Badge variant="secondary" className="px-4 py-2">
                <Zap className="h-4 w-4 mr-2" />
                Anında Sonuç
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sol Panel - Girdi */}
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Play className="h-5 w-5 text-red-500 mr-2" />
                AI Kodlama Araçları
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-5 bg-gray-800">
                  <TabsTrigger value="generate" className="text-xs">Üret</TabsTrigger>
                  <TabsTrigger value="review" className="text-xs">İncele</TabsTrigger>
                  <TabsTrigger value="explain" className="text-xs">Açıkla</TabsTrigger>
                  <TabsTrigger value="debug" className="text-xs">Debug</TabsTrigger>
                  <TabsTrigger value="optimize" className="text-xs">Optimize</TabsTrigger>
                </TabsList>

                {/* Dil Seçimi */}
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Programlama Dili
                    </label>
                    <Select 
                      value={request.language} 
                      onValueChange={(value) => setRequest({ ...request, language: value })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Framework Seçimi */}
                  {frameworks[request.language as keyof typeof frameworks] && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Framework
                      </label>
                      <Select 
                        value={request.framework || ""} 
                        onValueChange={(value) => setRequest({ ...request, framework: value })}
                      >
                        <SelectTrigger className="bg-gray-800 border-gray-700">
                          <SelectValue placeholder="Framework seçin" />
                        </SelectTrigger>
                        <SelectContent>
                          {frameworks[request.language as keyof typeof frameworks]?.map((fw) => (
                            <SelectItem key={fw} value={fw.toLowerCase()}>
                              {fw}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                <TabsContent value="generate" className="space-y-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Kod Açıklaması
                    </label>
                    <Textarea
                      placeholder="Ne tür bir kod üretmek istiyorsunuz? Örnek: React component that displays user profile"
                      className="bg-gray-800 border-gray-700 min-h-[100px]"
                      value={request.prompt || ""}
                      onChange={(e) => setRequest({ ...request, prompt: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Ek Açıklama (Opsiyonel)
                    </label>
                    <Input
                      placeholder="Özel gereksinimler, kısıtlamalar vb."
                      className="bg-gray-800 border-gray-700"
                      value={request.description || ""}
                      onChange={(e) => setRequest({ ...request, description: e.target.value })}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="review" className="space-y-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      İnceleme Türü
                    </label>
                    <Select 
                      value={request.reviewType || "general"} 
                      onValueChange={(value: any) => setRequest({ ...request, reviewType: value })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">Genel İnceleme</SelectItem>
                        <SelectItem value="security">Güvenlik</SelectItem>
                        <SelectItem value="performance">Performans</SelectItem>
                        <SelectItem value="best-practices">Best Practices</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      İncelenecek Kod
                    </label>
                    <Textarea
                      placeholder="İncelemek istediğiniz kodu buraya yapıştırın..."
                      className="bg-gray-800 border-gray-700 min-h-[200px] font-mono"
                      value={request.code || ""}
                      onChange={(e) => setRequest({ ...request, code: e.target.value })}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="explain" className="space-y-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Açıklama Seviyesi
                    </label>
                    <Select 
                      value={request.level || "intermediate"} 
                      onValueChange={(value: any) => setRequest({ ...request, level: value })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Başlangıç</SelectItem>
                        <SelectItem value="intermediate">Orta</SelectItem>
                        <SelectItem value="advanced">İleri</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Açıklanacak Kod
                    </label>
                    <Textarea
                      placeholder="Açıklamak istediğiniz kodu buraya yapıştırın..."
                      className="bg-gray-800 border-gray-700 min-h-[200px] font-mono"
                      value={request.code || ""}
                      onChange={(e) => setRequest({ ...request, code: e.target.value })}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="debug" className="space-y-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Hata Açıklaması (Opsiyonel)
                    </label>
                    <Input
                      placeholder="Ne tür bir hata alıyorsunuz?"
                      className="bg-gray-800 border-gray-700"
                      value={request.errorDescription || ""}
                      onChange={(e) => setRequest({ ...request, errorDescription: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Debug Edilecek Kod
                    </label>
                    <Textarea
                      placeholder="Hatalı kodu buraya yapıştırın..."
                      className="bg-gray-800 border-gray-700 min-h-[200px] font-mono"
                      value={request.code || ""}
                      onChange={(e) => setRequest({ ...request, code: e.target.value })}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="optimize" className="space-y-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Optimizasyon Türü
                    </label>
                    <Select 
                      value={request.optimizationType || "performance"} 
                      onValueChange={(value: any) => setRequest({ ...request, optimizationType: value })}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="performance">Performans</SelectItem>
                        <SelectItem value="memory">Bellek Kullanımı</SelectItem>
                        <SelectItem value="readability">Okunabilirlik</SelectItem>
                        <SelectItem value="size">Kod Boyutu</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Optimize Edilecek Kod
                    </label>
                    <Textarea
                      placeholder="Optimize etmek istediğiniz kodu buraya yapıştırın..."
                      className="bg-gray-800 border-gray-700 min-h-[200px] font-mono"
                      value={request.code || ""}
                      onChange={(e) => setRequest({ ...request, code: e.target.value })}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <Button 
                onClick={handleSubmit}
                disabled={isLoading}
                className="w-full bg-red-600 hover:bg-red-700"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    İşleniyor...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    AI ile İşle
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Sağ Panel - Sonuç */}
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <BookOpen className="h-5 w-5 text-green-500 mr-2" />
                AI Sonucu
              </CardTitle>
            </CardHeader>
            <CardContent>
              {result ? (
                <div className="space-y-4">
                  <div className="bg-gray-800 p-4 rounded-lg">
                    <pre className="whitespace-pre-wrap text-sm text-gray-200 overflow-x-auto">
                      {result}
                    </pre>
                  </div>
                  <Button
                    onClick={() => navigator.clipboard.writeText(result)}
                    variant="outline"
                    className="w-full"
                  >
                    Panoya Kopyala
                  </Button>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <Code className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>AI kodlama asistanından henüz sonuç yok.</p>
                  <p className="text-sm mt-2">Yukarıdan bir işlem seçin ve AI'dan yardım alın.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Özellikler */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center p-6 bg-gray-900 rounded-lg">
            <Code className="h-12 w-12 text-blue-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Kod Üretimi</h3>
            <p className="text-gray-400">Açıklamanıza göre temiz, çalışır kod üretin</p>
          </div>
          <div className="text-center p-6 bg-gray-900 rounded-lg">
            <Search className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Kod İnceleme</h3>
            <p className="text-gray-400">Kodunuzu güvenlik ve performans açısından inceleyin</p>
          </div>
          <div className="text-center p-6 bg-gray-900 rounded-lg">
            <BookOpen className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Kod Açıklama</h3>
            <p className="text-gray-400">Karmaşık kodları anlayın ve öğrenin</p>
          </div>
          <div className="text-center p-6 bg-gray-900 rounded-lg">
            <Bug className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Debug & Optimize</h3>
            <p className="text-gray-400">Hataları bulun ve kodunuzu optimize edin</p>
          </div>
        </div>
      </div>
    </div>
  );
}