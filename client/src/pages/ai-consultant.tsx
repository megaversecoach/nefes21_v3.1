import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { 
  MessageCircle,
  Send,
  Bot,
  User,
  Brain,
  Heart,
  Lightbulb,
  Zap,
  Sparkles,
  Clock,
  Star
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import PageNavigation from "@/components/PageNavigation";

interface ConsultationMessage {
  id: string;
  type: 'user' | 'ai';
  content: string;
  provider?: 'openai' | 'gemini';
  timestamp: Date;
  category?: string;
}

export default function AIConsultant() {
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();

  // Consultation categories
  const categories = [
    { value: "kisisel-gelisim", label: "Kişisel Gelişim", icon: Brain, color: "bg-blue-500" },
    { value: "farkindali", label: "Farkındalık", icon: Lightbulb, color: "bg-yellow-500" },
    { value: "meditasyon", label: "Meditasyon", icon: Heart, color: "bg-green-500" },
    { value: "enerji", label: "Enerji Çalışmaları", icon: Zap, color: "bg-purple-500" },
    { value: "genel", label: "Genel Danışmanlık", icon: Sparkles, color: "bg-pink-500" }
  ];

  // AI consultation mutation
  const consultationMutation = useMutation({
    mutationFn: async (data: { question: string; category?: string }) => {
      const response = await apiRequest('POST', '/api/ai-consultant/chat', {
        message: data.question,
        category: data.category,
        context: user?.fullName ? `Kullanıcı: ${user.fullName}` : undefined
      });
      return response.data;
    },
    onSuccess: (data) => {
      // Add AI response to messages
      const aiMessage: ConsultationMessage = {
        id: Date.now().toString() + '_ai',
        type: 'ai',
        content: data.response,
        provider: 'openai',
        timestamp: new Date(),
        category: selectedCategory
      };
      
      setMessages(prev => [...prev, aiMessage]);
      setCurrentQuestion("");
      setSelectedCategory("");
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "AI danışmanlık servisi şu anda kullanılamıyor",
        variant: "destructive"
      });
    }
  });

  const handleSendMessage = () => {
    if (!currentQuestion.trim()) {
      toast({
        title: "Hata",
        description: "Lütfen bir soru yazın",
        variant: "destructive"
      });
      return;
    }

    // Add user message to chat
    const userMessage: ConsultationMessage = {
      id: Date.now().toString() + '_user',
      type: 'user',
      content: currentQuestion,
      timestamp: new Date(),
      category: selectedCategory
    };
    
    setMessages(prev => [...prev, userMessage]);

    // Send to AI
    consultationMutation.mutate({
      question: currentQuestion,
      category: selectedCategory
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <PageNavigation />
      
      {/* Hero Section */}
      <div className="relative">
        <div 
          className="h-[70vh] bg-cover bg-center bg-no-repeat relative"
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url('https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1920&h=1080')`
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center max-w-4xl px-4">
              <div className="flex items-center justify-center gap-3 mb-6">
                <Bot className="w-16 h-16 text-red-600" />
                <h1 className="text-6xl font-bold">AI Danışman</h1>
              </div>
              <p className="text-xl text-gray-300 mb-8 leading-relaxed">
                Kişisel gelişim yolculuğunuzda size rehberlik edecek yapay zeka danışmanınız. 
                Farkındalık, meditasyon ve iç huzur konularında 7/24 destek alın.
              </p>
              
              <div className="flex flex-wrap justify-center gap-4">
                {categories.map((category) => (
                  <Badge 
                    key={category.value}
                    className={`${category.color} text-white px-4 py-2 text-sm`}
                  >
                    <category.icon className="w-4 h-4 mr-2" />
                    {category.label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Interface */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Chat Messages */}
          <div className="lg:col-span-2">
            <Card className="bg-gray-900 border-gray-700 h-[600px] flex flex-col">
              <CardHeader className="border-b border-gray-700">
                <CardTitle className="flex items-center gap-3 text-white">
                  <MessageCircle className="w-6 h-6 text-red-600" />
                  AI Danışman Sohbeti
                  {isAuthenticated && (
                    <Badge variant="outline" className="text-green-400 border-green-400">
                      {user?.fullName} olarak bağlandınız
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              
              <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center py-12">
                    <Bot className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-400 mb-2">
                      AI Danışmanınız size yardımcı olmaya hazır
                    </h3>
                    <p className="text-gray-500">
                      Kişisel gelişim, farkındalık veya meditasyon hakkında herhangi bir sorunuz varsa çekinmeden sorun.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex gap-3 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex gap-3 max-w-[80%] ${message.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          message.type === 'user' ? 'bg-red-600' : 'bg-gray-700'
                        }`}>
                          {message.type === 'user' ? (
                            <User className="w-5 h-5 text-white" />
                          ) : (
                            <Bot className="w-5 h-5 text-white" />
                          )}
                        </div>
                        
                        <div className={`rounded-2xl p-4 ${
                          message.type === 'user' 
                            ? 'bg-red-600 text-white' 
                            : 'bg-gray-800 text-gray-200'
                        }`}>
                          <p className="leading-relaxed">{message.content}</p>
                          <div className="flex items-center justify-between mt-2 text-xs opacity-70">
                            <span>
                              {message.timestamp.toLocaleTimeString('tr-TR', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                            {message.provider && (
                              <Badge variant="outline" className="text-xs">
                                {message.provider === 'openai' ? 'GPT-4' : 'Gemini'}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
                
                {consultationMutation.isPending && (
                  <div className="flex justify-start">
                    <div className="flex gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-white" />
                      </div>
                      <div className="bg-gray-800 rounded-2xl p-4">
                        <div className="flex items-center gap-2">
                          <div className="animate-spin w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full"></div>
                          <span className="text-gray-400">Düşünüyor...</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
              
              {/* Message Input */}
              <div className="border-t border-gray-700 p-4 space-y-3">
                <div className="flex gap-3">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-48 bg-gray-800 border-gray-600 text-white">
                      <SelectValue placeholder="Kategori seçin" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      {categories.map((category) => (
                        <SelectItem 
                          key={category.value} 
                          value={category.value}
                          className="text-white hover:bg-gray-700"
                        >
                          <div className="flex items-center gap-2">
                            <category.icon className="w-4 h-4" />
                            {category.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex gap-3">
                  <Textarea
                    value={currentQuestion}
                    onChange={(e) => setCurrentQuestion(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Sorunuzu yazın... (Enter ile gönder)"
                    className="flex-1 bg-gray-800 border-gray-600 text-white resize-none min-h-[50px] max-h-[120px]"
                    disabled={consultationMutation.isPending}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={consultationMutation.isPending || !currentQuestion.trim()}
                    className="bg-red-600 hover:bg-red-700 px-6"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Features Card */}
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  AI Danışman Özellikleri
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                    <Brain className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium">Kişisel Gelişim</h4>
                    <p className="text-gray-400 text-sm">Kendinizi keşfetme yolculuğunda rehberlik</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                    <Heart className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium">Mindfulness</h4>
                    <p className="text-gray-400 text-sm">Bilinçli yaşam pratikleri</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                    <Zap className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium">Enerji Çalışmaları</h4>
                    <p className="text-gray-400 text-sm">İç enerji dengeleme teknikleri</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-yellow-600 rounded-lg flex items-center justify-center">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium">7/24 Destek</h4>
                    <p className="text-gray-400 text-sm">İstediğiniz zaman danışabilirsiniz</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Sample Questions */}
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Örnek Sorular</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  "Meditasyona nasıl başlayabilirim?",
                  "Stresimi nasıl yönetebilirim?",
                  "İç huzurumu nasıl bulabilirim?",
                  "Farkındalığımı nasıl geliştirebilirim?",
                  "Enerji seviyemi nasıl yükseltebilirim?"
                ].map((question, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentQuestion(question)}
                    className="w-full text-left p-3 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 text-sm transition-colors"
                    disabled={consultationMutation.isPending}
                  >
                    {question}
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}