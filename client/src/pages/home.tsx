import { useState } from "react";
import { Link } from "wouter";
import { 
  BookOpen, 
  Calendar, 
  Users, 
  Award,
  Play,
  Star,
  TrendingUp,
  Shield,
  Globe,
  Zap,
  Settings,
  ArrowRight,
  CheckCircle,
  Brain,
  Heart,
  Target,
  ChevronRight,
  UserCheck,
  Database,
  BarChart3,
  Clock,
  Sparkles,
  LogOut,
  Menu,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const handleLogout = () => {
    localStorage.removeItem('token');
    toast({
      title: "Çıkış Yapıldı",
      description: "Güvenle çıkış yapıldı.",
    });
    window.location.reload();
  };
  
  const features = [
    {
      icon: <Brain className="w-8 h-8 text-blue-600" />,
      title: "Kişisel Gelişim",
      description: "Aströloji, numeroloji ve enerji analiziyle kendinizi keşfedin",
      benefits: ["Detaylı astrolojik analiz", "Numeroloji raporları", "Enerji değerlendirmesi"]
    },
    {
      icon: <BookOpen className="w-8 h-8 text-purple-600" />,
      title: "Online Eğitim",
      description: "Uzman eğitmenlerden canlı dersler ve kurslar",
      benefits: ["Canlı webinarlar", "Sertifikalı kurslar", "İnteraktif workshoplar"]
    },
    {
      icon: <BarChart3 className="w-8 h-8 text-green-600" />,
      title: "Analiz Platformu",
      description: "Kişisel gelişim sürecinizi ölçün ve takip edin",
      benefits: ["İlerleme takibi", "Detaylı raporlar", "Kişiselleştirilmiş öneriler"]
    }
  ];

  const stats = [
    { number: "10,000+", label: "Aktif Kullanıcı", icon: <Users className="w-6 h-6" /> },
    { number: "500+", label: "Tamamlanan Kurs", icon: <BookOpen className="w-6 h-6" /> },
    { number: "50,000+", label: "Analiz Raporu", icon: <BarChart3 className="w-6 h-6" /> },
    { number: "%98", label: "Memnuniyet Oranı", icon: <Star className="w-6 h-6" /> }
  ];

  const testimonials = [
    {
      name: "Ayşe Yılmaz",
      role: "Girişimci",
      image: "/api/placeholder/60/60",
      quote: "NEFES21 sayesinde kendimi daha iyi anlıyor ve doğru kararlar alabiliyorum."
    },
    {
      name: "Mehmet Özkan",
      role: "Pazarlama Uzmanı", 
      image: "/api/placeholder/60/60",
      quote: "Astrolojik analizim kariyerimdeki yön değişikliğinde çok yardımcı oldu."
    },
    {
      name: "Zeynep Aksoy",
      role: "Psikolog",
      image: "/api/placeholder/60/60",
      quote: "Kurslar gerçekten kaliteli ve pratik. Hem kişisel hem mesleki gelişimime katkısı büyük."
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header - Navigation */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  NEFES21
                </h1>
              </div>
              <nav className="hidden md:ml-8 md:flex space-x-8">
                <Link to="/courses" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Kurslar
                </Link>
                <Link to="/events" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Etkinlikler
                </Link>
                <Link to="/analysis" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Analiz
                </Link>
                <Link to="/blogs" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Blog
                </Link>
                <Link to="/comments" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Yorumlar
                </Link>
                <Link to="/store" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Mağaza
                </Link>
                {isAuthenticated && (
                  <Link to="/dashboard" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                    Dashboard
                  </Link>
                )}
                {user?.role === 'admin' && (
                  <Link to="/admin" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                    Admin
                  </Link>
                )}
                {user?.role === 'author' && (
                  <Link to="/author-panel" className="text-gray-500 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                    Yazar Paneli
                  </Link>
                )}
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-700">Merhaba, {user?.fullName}</span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleLogout}
                    className="flex items-center space-x-1"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Çıkış</span>
                  </Button>
                </div>
              ) : (
                <div className="flex items-center space-x-4">
                  <Link to="/auth">
                    <Button variant="outline" size="sm">
                      Giriş Yap
                    </Button>
                  </Link>
                  <Link to="/auth">
                    <Button size="sm">
                      Üye Ol
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 pt-16 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <Badge variant="outline" className="mb-6 text-purple-600 border-purple-200">
              <Sparkles className="w-4 h-4 mr-2" />
              Kişisel gelişimde yeni nesil platform
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Kendinizi Keşfedin,
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent block">
                Potansiyelinizi Açığa Çıkarın
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-10 max-w-3xl mx-auto">
              Aströloji, numeroloji ve enerji analiziyle desteklenen kişisel gelişim platformu. 
              Online kurslar, canlı etkinlikler ve detaylı analizlerle hayatınızı dönüştürün.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  Ücretsiz Başla
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Button variant="outline" size="lg">
                <Play className="w-5 h-5 mr-2" />
                Tanıtım Videosu
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-r from-blue-100 to-purple-100 rounded-lg">
                    {stat.icon}
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-2">{stat.number}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Üç Platform, Tek Hedef
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Kişisel gelişim yolculuğunuzda ihtiyacınız olan her şey, entegre bir platformda
            </p>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              {features.map((feature, index) => (
                <Card 
                  key={index} 
                  className={`cursor-pointer transition-all duration-300 ${
                    activeFeature === index ? 'ring-2 ring-blue-500 shadow-lg' : 'hover:shadow-md'
                  }`}
                  onClick={() => setActiveFeature(index)}
                >
                  <CardHeader>
                    <div className="flex items-center space-x-4">
                      {feature.icon}
                      <div>
                        <CardTitle className="text-xl">{feature.title}</CardTitle>
                        <CardDescription>{feature.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  {activeFeature === index && (
                    <CardContent>
                      <ul className="space-y-2">
                        {feature.benefits.map((benefit, idx) => (
                          <li key={idx} className="flex items-center text-sm text-gray-600">
                            <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
            
            <div className="relative">
              <div className="aspect-square bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
                <div className="h-full flex flex-col justify-center items-center text-center">
                  {features[activeFeature].icon}
                  <h3 className="text-2xl font-bold mt-4 mb-2">{features[activeFeature].title}</h3>
                  <p className="text-blue-100">{features[activeFeature].description}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Nasıl Çalışır?
            </h2>
            <p className="text-xl text-gray-600">
              Sadece 3 adımda kişisel gelişim yolculuğunuza başlayın
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <UserCheck className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-4">1. Kayıt Olun</h3>
              <p className="text-gray-600">
                Ücretsiz hesap oluşturun ve kişisel bilgilerinizi girin
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Database className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold mb-4">2. Analiz Yaptırın</h3>
              <p className="text-gray-600">
                Astrolojik ve numerolojik analizlerinizi alın
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <TrendingUp className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-4">3. Gelişim Süreci</h3>
              <p className="text-gray-600">
                Kişiselleştirilmiş öneriler ve kurslarla ilerleyin
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Kullanıcılarımız Ne Diyor?
            </h2>
            <p className="text-xl text-gray-600">
              Binlerce kullanıcının deneyimlerinden örnekler
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="bg-white">
                <CardContent className="p-6">
                  <div className="flex items-center mb-4">
                    <img 
                      src={testimonial.image} 
                      alt={testimonial.name}
                      className="w-12 h-12 rounded-full mr-4"
                    />
                    <div>
                      <h4 className="font-semibold">{testimonial.name}</h4>
                      <p className="text-sm text-gray-600">{testimonial.role}</p>
                    </div>
                  </div>
                  <blockquote className="text-gray-700 italic">
                    "{testimonial.quote}"
                  </blockquote>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Kişisel Gelişim Yolculuğunuza Başlayın
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Ücretsiz hesap oluşturun ve ilk analizinizi alın. Hiçbir taahhüt yok.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="bg-white text-blue-600 hover:bg-blue-50">
                Ücretsiz Başla
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-blue-600">
              Daha Fazla Bilgi
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-2xl font-bold mb-4">NEFES21</h3>
              <p className="text-gray-400 mb-4">
                Kişisel gelişim ve ruhsal analiz platformu
              </p>
              <div className="flex space-x-4">
                <Globe className="w-5 h-5 text-gray-400 hover:text-white cursor-pointer" />
                <Shield className="w-5 h-5 text-gray-400 hover:text-white cursor-pointer" />
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Platform</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/courses" className="hover:text-white">Kurslar</Link></li>
                <li><Link to="/events" className="hover:text-white">Etkinlikler</Link></li>
                <li><Link to="/analysis" className="hover:text-white">Analiz</Link></li>
                <li><Link to="/blogs" className="hover:text-white">Blog</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Hesap</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/auth" className="hover:text-white">Giriş Yap</Link></li>
                <li><Link to="/auth" className="hover:text-white">Üye Ol</Link></li>
                <li><Link to="/dashboard" className="hover:text-white">Dashboard</Link></li>
                <li><Link to="/admin" className="hover:text-white">Admin</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Destek</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Yardım Merkezi</a></li>
                <li><a href="#" className="hover:text-white">İletişim</a></li>
                <li><a href="#" className="hover:text-white">Gizlilik</a></li>
                <li><a href="#" className="hover:text-white">Şartlar</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; 2025 NEFES21. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}