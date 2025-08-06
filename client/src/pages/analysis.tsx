import { useState } from "react";
import { Link } from "wouter";
import { 
  Star, 
  Calculator, 
  Zap, 
  Moon,
  Sun,
  Calendar,
  ChevronRight,
  User,
  Heart,
  TrendingUp,
  Eye,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PageNavigation from "@/components/PageNavigation";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AnalysisType {
  id: string;
  title: string;
  description: string;
  icon: any;
  color: string;
  price: number;
  duration: string;
  fields: Array<{
    name: string;
    label: string;
    type: 'text' | 'date' | 'select';
    options?: string[];
    required: boolean;
  }>;
}

const analysisTypes: AnalysisType[] = [
  {
    id: 'astrology',
    title: 'Astroloji Analizi',
    description: 'Doğum haritanızı çıkarın ve kişilik özelliklerinizi keşfedin',
    icon: Star,
    color: 'bg-purple-500',
    price: 299,
    duration: '45 dakika',
    fields: [
      { name: 'name', label: 'Adınız Soyadınız', type: 'text', required: true },
      { name: 'birthDate', label: 'Doğum Tarihi', type: 'date', required: true },
      { name: 'birthTime', label: 'Doğum Saati', type: 'text', required: true },
      { name: 'birthPlace', label: 'Doğum Yeri', type: 'text', required: true }
    ]
  },
  {
    id: 'numerology',
    title: 'Numeroloji Analizi',
    description: 'Yaşam sayınızı hesaplayın ve sayısal kaderinizi öğrenin',
    icon: Calculator,
    color: 'bg-blue-500',
    price: 199,
    duration: '30 dakika',
    fields: [
      { name: 'name', label: 'Tam Adınız', type: 'text', required: true },
      { name: 'birthDate', label: 'Doğum Tarihi', type: 'date', required: true }
    ]
  },
  {
    id: 'energy',
    title: 'Enerji Analizi',
    description: 'Çakra dengenizi kontrol edin ve enerji alanınızı keşfedin',
    icon: Zap,
    color: 'bg-green-500',
    price: 249,
    duration: '40 dakika',
    fields: [
      { name: 'name', label: 'Adınız', type: 'text', required: true },
      { name: 'concern', label: 'Ana Endişeniz', type: 'select', 
        options: ['Stres', 'İlişkiler', 'Kariyer', 'Sağlık', 'Maddi Durum', 'Kişisel Gelişim'], 
        required: true },
      { name: 'experience', label: 'Enerji Çalışması Deneyimi', type: 'select',
        options: ['Hiç yok', 'Başlangıç', 'Orta', 'İleri'], required: false }
    ]
  },
  {
    id: 'tarot',
    title: 'Tarot Falı',
    description: 'Gelecek hakkında rehberlik alın ve sorularınıza yanıt bulun',
    icon: Moon,
    color: 'bg-indigo-500',
    price: 179,
    duration: '35 dakika',
    fields: [
      { name: 'name', label: 'Adınız', type: 'text', required: true },
      { name: 'question', label: 'Sorunuz', type: 'text', required: true },
      { name: 'area', label: 'Alan', type: 'select',
        options: ['Aşk ve İlişkiler', 'Kariyer', 'Para ve Finans', 'Sağlık', 'Aile', 'Genel'],
        required: true }
    ]
  },
  {
    id: 'biorhythm',
    title: 'Biyoritim Analizi',
    description: 'Fiziksel, duygusal ve zihinsel döngülerinizi keşfedin',
    icon: TrendingUp,
    color: 'bg-orange-500',
    price: 149,
    duration: '25 dakika',
    fields: [
      { name: 'name', label: 'Adınız', type: 'text', required: true },
      { name: 'birthDate', label: 'Doğum Tarihi', type: 'date', required: true }
    ]
  },
  {
    id: 'aura',
    title: 'Aura Analizi',
    description: 'Aura renginizi ve enerji alanınızın özelliklerini öğrenin',
    icon: Sparkles,
    color: 'bg-pink-500',
    price: 219,
    duration: '30 dakika',
    fields: [
      { name: 'name', label: 'Adınız', type: 'text', required: true },
      { name: 'favoriteColor', label: 'En Sevdiğiniz Renk', type: 'text', required: true },
      { name: 'mood', label: 'Şu Anki Ruh Haliniz', type: 'select',
        options: ['Mutlu', 'Huzurlu', 'Endişeli', 'Heyecanlı', 'Üzgün', 'Kararlı'],
        required: true }
    ]
  }
];

export default function Analysis() {
  const [selectedAnalysis, setSelectedAnalysis] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentAnalysis = selectedAnalysis 
    ? analysisTypes.find(type => type.id === selectedAnalysis)
    : null;

  const handleInputChange = (fieldName: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [fieldName]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simüle edilmiş form gönderimi
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Gerçek uygulamada burada analiz API'si çağrılacak
    console.log('Analysis request:', { type: selectedAnalysis, data: formData });
    
    setIsSubmitting(false);
    alert('Analiz talebiniz alındı! Sonuçlar e-posta adresinize gönderilecek.');
  };

  const isFormValid = () => {
    if (!currentAnalysis) return false;
    
    return currentAnalysis.fields
      .filter(field => field.required)
      .every(field => formData[field.name]?.trim());
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-600 to-purple-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Analiz Araçları</h1>
            <p className="text-xl text-violet-100 max-w-3xl mx-auto">
              Astroloji, numeroloji, enerji analizi ve daha fazlası ile kendinizi keşfedin
            </p>
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-2 text-sm">
            <Link to="/" className="text-blue-600 hover:text-blue-700">Ana Sayfa</Link>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <span className="text-slate-600">Analiz Araçları</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!selectedAnalysis ? (
          /* Analysis Type Selection */
          <div>
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-slate-900 mb-4">Hangi Analizi Yaptırmak İstiyorsunuz?</h2>
              <p className="text-lg text-slate-600">Uzman analiz ekibimiz tarafından hazırlanan kişisel raporlar</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {analysisTypes.map(analysis => {
                const IconComponent = analysis.icon;
                return (
                  <Card 
                    key={analysis.id}
                    className="cursor-pointer hover:shadow-lg transition-shadow duration-200"
                    onClick={() => setSelectedAnalysis(analysis.id)}
                  >
                    <CardHeader>
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 ${analysis.color} rounded-lg flex items-center justify-center`}>
                          <IconComponent className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-xl">{analysis.title}</CardTitle>
                          <CardDescription className="text-sm">
                            {analysis.duration} • ₺{analysis.price}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-600 mb-4">{analysis.description}</p>
                      <Button className="w-full">
                        Analiz Yaptır
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Features Section */}
            <div className="mt-16 bg-white rounded-lg shadow-md p-8">
              <h3 className="text-2xl font-bold text-slate-900 mb-6 text-center">Analiz Hizmetlerimizin Özellikleri</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <User className="w-8 h-8 text-blue-600" />
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-2">Uzman Analiz</h4>
                  <p className="text-slate-600">Alanında uzman kişiler tarafından hazırlanan detaylı raporlar</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Heart className="w-8 h-8 text-green-600" />
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-2">Kişisel Rehberlik</h4>
                  <p className="text-slate-600">Size özel hazırlanmış tavsiyeleri ve yönlendirmeler</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Eye className="w-8 h-8 text-purple-600" />
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-2">Detaylı Rapor</h4>
                  <p className="text-slate-600">PDF formatında kapsamlı analiz raporları</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Analysis Form */
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
                <Button
                  variant="ghost"
                  onClick={() => setSelectedAnalysis(null)}
                  className="text-white hover:bg-white hover:bg-opacity-20 mb-4"
                >
                  ← Geri Dön
                </Button>
                
                <div className="flex items-center space-x-4">
                  <div className={`w-16 h-16 ${currentAnalysis?.color} rounded-lg flex items-center justify-center`}>
                    {currentAnalysis?.icon && (
                      <currentAnalysis.icon className="w-8 h-8 text-white" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{currentAnalysis?.title}</h2>
                    <p className="text-blue-100">
                      {currentAnalysis?.duration} • ₺{currentAnalysis?.price}
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="p-6">
                <div className="space-y-6">
                  {currentAnalysis?.fields.map(field => (
                    <div key={field.name}>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </label>
                      
                      {field.type === 'text' && (
                        <Input
                          type="text"
                          value={formData[field.name] || ''}
                          onChange={(e) => handleInputChange(field.name, e.target.value)}
                          required={field.required}
                          className="w-full"
                        />
                      )}
                      
                      {field.type === 'date' && (
                        <Input
                          type="date"
                          value={formData[field.name] || ''}
                          onChange={(e) => handleInputChange(field.name, e.target.value)}
                          required={field.required}
                          className="w-full"
                        />
                      )}
                      
                      {field.type === 'select' && (
                        <select
                          value={formData[field.name] || ''}
                          onChange={(e) => handleInputChange(field.name, e.target.value)}
                          required={field.required}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Seçiniz...</option>
                          {field.options?.map(option => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-8 p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold text-slate-900 mb-2">Analiz Süreci</h4>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• Uzman ekibimiz bilgilerinizi analiz eder</li>
                    <li>• Kişisel raporunuz 24-48 saat içinde hazırlanır</li>
                    <li>• Rapor PDF formatında e-posta adresinize gönderilir</li>
                    <li>• İsteğe bağlı olarak 15 dakikalık danışmanlık görüşmesi yapılabilir</li>
                  </ul>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <div className="text-lg font-bold text-slate-900">
                    Toplam: ₺{currentAnalysis?.price}
                  </div>
                  <Button
                    type="submit"
                    disabled={!isFormValid() || isSubmitting}
                    className="px-8"
                  >
                    {isSubmitting ? 'Gönderiliyor...' : 'Analiz Yaptır'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}