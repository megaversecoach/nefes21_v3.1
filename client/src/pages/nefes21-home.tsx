import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { 
  Play,
  Info,
  Search,
  Bell,
  User,
  ChevronDown,
  Star,
  Clock,
  Users,
  BookOpen,
  Calendar,
  Heart,
  Plus,
  ThumbsUp,
  Share2,
  Eye,
  Menu,
  X,
  Sparkles,
  Brain,
  Sunrise,
  Sun,
  Moon,
  Headphones,
  MessageCircle,
  PenTool,
  Target,
  Zap,
  Video,
  Award,
  TrendingUp,
  Compass,
  Timer,
  Mic,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";
import CommentsSlider from "@/components/CommentsSlider";
// Geçici olarak yorumlandı - sorunlu import
// import { FontSizeControls } from "@/components/FontSizeControls";

// Function to get deck image path - using nefes21org placeholder cards  
const getDeckImagePath = (deckId: number): string => {
  // All decks use the same placeholder card image from nefes21org system
  return '/images/decks/placeholder-front.jpg';
};

// DeckGrid component - moved outside to prevent re-creation on every render
function DeckGrid({ decksData, decksLoading }: { decksData: any, decksLoading: boolean }) {
  if (decksLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  const decks = (decksData as any)?.data || [];

  return (
    <div className="overflow-x-auto scrollbar-hide">
      <div className="flex gap-4 md:gap-6 pb-4 w-max">
        {decks.map((deck: any) => (
          <Link key={deck.id} to="/cards">
            <div className="bg-gray-900 rounded-lg overflow-hidden hover:scale-105 transition-transform duration-300 cursor-pointer group flex-shrink-0 w-56 sm:w-64">
              <div className="relative h-32 sm:h-36 md:h-40">
              <img
                src={getDeckImagePath(deck.id)}
                alt={deck.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-400" />
              </div>
            </div>
            
            <div className="p-3 sm:p-4">
              <h3 className="font-semibold mb-2 text-white group-hover:text-red-400 transition-colors text-sm sm:text-base">
                {deck.title}
              </h3>
              
              <div className="flex items-center justify-between text-xs sm:text-sm text-gray-400 mb-3">
                <div className="flex items-center space-x-2">
                  <span>{deck.card_count} kart</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Badge variant={deck.is_public ? "default" : "secondary"} className="text-xs">
                    {deck.is_public ? 'Açık' : 'Özel'}
                  </Badge>
                </div>
              </div>
              
              <div className="text-xs text-gray-500 mb-3 line-clamp-2">
                {deck.description}
              </div>
              
              <div className="flex items-center space-x-2 mt-3 opacity-0 group-hover:opacity-100 sm:opacity-100 transition-opacity duration-300">
                <Button size="sm" variant="outline" className="border-yellow-400 text-yellow-400 hover:bg-yellow-400 hover:text-black text-xs sm:text-sm w-full sm:w-auto">
                  <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  Kart Çek
                </Button>
              </div>
              </div>
            </div>
          </Link>
        ))}
        
        {decks.length === 0 && !decksLoading && (
          <div className="text-center text-gray-400 py-8">
            <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Henüz deste bulunmuyor</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Nefes21Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  // Scroll references for horizontal scrolling
  const featuredScrollRef = useRef<HTMLDivElement>(null);
  const blogsRow1ScrollRef = useRef<HTMLDivElement>(null);
  const blogsRow2ScrollRef = useRef<HTMLDivElement>(null);
  const decksScrollRef = useRef<HTMLDivElement>(null);
  const aiScrollRef = useRef<HTMLDivElement>(null);

  // Scroll functions
  const scrollLeft = (ref: React.RefObject<HTMLDivElement>) => {
    if (ref.current) {
      ref.current.scrollBy({ left: -300, behavior: 'smooth' });
    }
  };

  const scrollRight = (ref: React.RefObject<HTMLDivElement>) => {
    if (ref.current) {
      ref.current.scrollBy({ left: 300, behavior: 'smooth' });
    }
  };

  // Fetch decks data
  const { data: decksData, isLoading: decksLoading } = useQuery({
    queryKey: ['/api/decks'],
    retry: false,
    staleTime: 10 * 60 * 1000, // 10 minutes - prevent frequent refetches
    refetchOnWindowFocus: false,
    refetchOnMount: false,  
    refetchInterval: false, // No automatic refetching
  });

  // Fetch podcasts data
  const { data: podcastsData, isLoading: podcastsLoading } = useQuery({
    queryKey: ['/api/podcast-series'],
    retry: false,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchInterval: false,
  });

  // Fetch featured podcasts for homepage
  const { data: featuredPodcastsData, isLoading: featuredPodcastsLoading } = useQuery({
    queryKey: ['/api/featured-podcasts'],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchInterval: false,
  });

  // Fetch blog articles for "Blog Yazılarımız" section
  const { data: blogsData, isLoading: blogsLoading } = useQuery({
    queryKey: ['/api/blogs?limit=30'],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchInterval: false,
  });



  // Tasavvuf sözleri koleksiyonu
  const sufiQuotes = [
    "Kalbin gözü açıldığında, ruh âlemlerin sırlarını görmeye başlar.",
    "Aşk, kalbin Hakk'a doğru yolculuğudur; bu yolda kaybolanlar asıl bulanlardır.",
    "Nefsini bilenin Rabbi'ni bilir; içinde saklı olan hazineyi keşfeder.",
    "Gönül, Allah'ın evi olduğunda, oraya hiçbir şey sığmaz; sadece O sığar.",
    "Sessizlikte konuşan kalp, en büyük sırrı fısıldar: 'La ilahe illa'llah'",
    "Hakikat arayışında olan, önce kendi varlığının yanılsamasından kurtulmalıdır.",
    "Manevi yolculukta her nefes, Rabbine yakınlaşmanın bir fırsatıdır.",
    "Tevazu, ruhu yücelten merdiven; kibir ise onu düşüren uçurumdur.",
    "Zikir, kalbin Rabbi ile buluşma anıdır; her 'La ilahe illa'llah' bir kapıdır.",
    "Fani olanda beka arayan, sonsuzda geçici peşinde koşar.",
    "Aşkın ateşinde yanan kalp, benlikten arınır ve Hakk'ı bulur.",
    "Riyazet, nefsin terbiyesi; sohbet, kalbin aydınlanmasıdır.",
    "Her soluk, Rahman'ın rahmetinin bir tecellisidir; fark eden müteşekkir olur.",
    "Tarikat, hakikate giden yol; hakikat ise varılacak son duraktır.",
    "Fenafillah makamında ben kalmaz, sadece O kalır; işte bu sırdır sırların."
  ];

  // Rastgele tasavvuf sözü seçimi
  const [selectedQuote] = useState(() => {
    return sufiQuotes[Math.floor(Math.random() * sufiQuotes.length)];
  });

  // Featured content (hero section)
  const featuredContent = {
    title: "Kişisel Gelişim ve Farkındalık Portalı",
    description: "Milyonlarca etkileşimimiz ile 16. yılımızı kutluyoruz. İç dünyanızı keşfetmenin en derin yolculuğuna hazır mısınız? Uzman rehberliğinde kişisel gelişim ve farkındalık deneyimini yaşayın. Meditasyon, mindfulness ve enerji çalışmaları ile yeni bir bilinç seviyesine ulaşın.",
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=800",
    duration: "12 Hafta",
    rating: 4.9,
    category: "Kişisel Gelişim ve Farkındalık",
    instructor: "Dr. Ayşe Kaya"
  };

  // Content categories
  const contentCategories = [
    {
      title: "Popüler Akademi İçerikleri",
      items: [
        {
          id: 1,
          title: "Kişisel Gelişim Temelleri",
          image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&h=400",
          duration: "8 hafta",
          rating: 4.8,
          students: 2340
        },
        {
          id: 2,
          title: "Astroloji ve Yaşam",
          image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400",
          duration: "6 hafta",
          rating: 4.7,
          students: 1850
        },
        {
          id: 3,
          title: "Meditasyon Sanatı",
          image: "https://images.unsplash.com/photo-1447452001602-7090c7ab2db3?w=300&h=400",
          duration: "4 hafta",
          rating: 4.9,
          students: 3120
        },
        {
          id: 4,
          title: "Enerji Temizliği",
          image: "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=300&h=400",
          duration: "3 hafta",
          rating: 4.6,
          students: 1560
        },
        {
          id: 5,
          title: "Kuantum Bilinç",
          image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400",
          duration: "10 hafta",
          rating: 4.8,
          students: 980
        }
      ]
    },
    {
      title: "Canlı Etkinlikler",
      items: [
        {
          id: 6,
          title: "Haftalık Grup Meditasyonu",
          image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400",
          duration: "Canlı",
          rating: 4.9,
          participants: 156
        },
        {
          id: 7,
          title: "Astroloji Sohbetleri",
          image: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=300&h=400",
          duration: "Canlı",
          rating: 4.7,
          participants: 89
        },
        {
          id: 8,
          title: "Enerji Çemberi",
          image: "https://images.unsplash.com/photo-1447452001602-7090c7ab2db3?w=300&h=400",
          duration: "Canlı",
          rating: 4.8,
          participants: 234
        }
      ]
    },
    {
      title: "Size Özel",
      items: [
        {
          id: 9,
          title: "Numeroloji Analizi",
          image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=300&h=400",
          duration: "Kişisel",
          rating: 4.9,
          completion: "85%"
        },
        {
          id: 10,
          title: "Chakra Balans Testi",
          image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400",
          duration: "30 dk",
          rating: 4.6,
          completion: "Yeni"
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Netflix-style Header - Mobile Responsive */}
      <header className="fixed top-0 w-full z-50 bg-gradient-to-b from-black via-black/80 to-transparent">
        <nav className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between items-start sm:items-center py-2 sm:py-3 lg:py-4 min-h-[60px] sm:min-h-[70px]">
            {/* Logo */}
            <div className="flex items-center space-x-2 sm:space-x-4 lg:space-x-8 flex-shrink-0">
              <Link to="/">
                <div className="font-bold tracking-wider">
                  <div className="text-base sm:text-xl lg:text-2xl text-red-600">NEFES21</div>
                  <div className="text-[9px] sm:text-[11px] lg:text-xs -mt-1 text-white whitespace-nowrap">Kişisel Gelişim TV</div>
                </div>
              </Link>
              
              {/* Desktop Navigation Menu */}
              <div className="hidden lg:flex space-x-6 xl:space-x-8">
                <Link to="/courses" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  Akademi
                </Link>
                <Link to="/media" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  Podcast
                </Link>
                <Link to="/events" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  Etkinlikler
                </Link>
                <Link to="/blogs" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  Blog
                </Link>
                <Link to="/comments" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  Yorumlar
                </Link>
                <Link to="/store" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  Mağaza
                </Link>
                <Link to="/cards" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  Kart Çek
                </Link>
                <Link to="/ai-consultant" className="text-white hover:text-gray-300 transition-colors text-sm lg:text-base">
                  AI Danışman
                </Link>
              </div>
            </div>

            {/* Right Side Actions - Mobile Responsive */}
            <div className="flex items-center space-x-2 sm:space-x-3 lg:space-x-4 flex-shrink-0 mt-1 sm:mt-0">
              {/* Mobile Search Button */}
              <button className="lg:hidden">
                <Search className="w-5 h-5 text-white hover:text-gray-300" />
              </button>
              
              {/* Desktop Search */}
              <div className="hidden lg:flex items-center bg-black/50 border border-gray-600 rounded px-2 py-1">
                <Search className="w-4 h-4 text-gray-400 mr-1" />
                <Input
                  type="text"
                  placeholder="Ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none text-white placeholder-gray-400 text-sm w-20 xl:w-28"
                />
              </div>

              {isAuthenticated ? (
                <>
                  <Bell className="w-5 h-5 text-white hover:text-gray-300 cursor-pointer hidden sm:block" />
                  <div className="flex items-center space-x-2">
                    <Link to="/dashboard" className="hidden sm:block">
                      <div className="flex items-center space-x-1 hover:bg-gray-800 rounded px-2 py-1 transition-colors">
                        <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
                          <User className="w-3 h-3" />
                        </div>
                        <span className="text-xs text-white hidden md:block">Panel</span>
                      </div>
                    </Link>
                    
                    {/* Admin Panel Link */}
                    {user?.role === 'admin' && (
                      <Link to="/admin">
                        <Button variant="outline" size="sm" className="bg-red-600 border-red-600 text-white hover:bg-red-700 text-xs px-3 py-1">
                          <span className="hidden md:block">Admin</span>
                          <span className="md:hidden">A</span>
                        </Button>
                      </Link>
                    )}
                    
                    {/* Author Panel Link */}
                    {(user?.role === 'author' || user?.role === 'admin') && (
                      <Link to="/yazar-panel">
                        <Button variant="outline" size="sm" className="bg-purple-600 border-purple-600 text-white hover:bg-purple-700 text-xs px-3 py-1">
                          <span className="hidden md:block">Yazar</span>
                          <span className="md:hidden">Y</span>
                        </Button>
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center space-x-2">
                  <Link to="/auth?redirect=/admin">
                    <Button variant="outline" size="sm" className="bg-red-600 border-red-600 text-white hover:bg-red-700 text-xs px-3 py-1 font-semibold">
                      <span className="hidden md:block">Admin</span>
                      <span className="md:hidden">A</span>
                    </Button>
                  </Link>
                  <Link to="/auth?redirect=/yazar-panel">
                    <Button variant="outline" size="sm" className="bg-purple-600 border-purple-600 text-white hover:bg-purple-700 text-xs px-3 py-1 font-semibold">
                      <span className="hidden md:block">Yazar</span>
                      <span className="md:hidden">Y</span>
                    </Button>
                  </Link>
                  <Link to="/auth">
                    <Button variant="outline" size="sm" className="bg-blue-600 border-blue-600 text-white hover:bg-blue-700 text-xs px-3 py-1">
                      <span className="hidden md:block">Üye Ol</span>
                      <span className="md:hidden">Ü</span>
                    </Button>
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden ml-2"
              >
                {mobileMenuOpen ? <X className="w-5 h-5 text-white" /> : <Menu className="w-5 h-5 text-white" />}
              </button>
            </div>
          </div>
        </nav>
      </header>
      {/* Hero Section - Mobile Responsive */}
      <section className="relative h-screen">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('${featuredContent.image}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
        </div>
        
        <div className="relative z-10 flex items-center h-full pt-20 sm:pt-24 lg:pt-20">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
            <div className="max-w-xl lg:max-w-2xl">
              <Badge className="mb-3 lg:mb-4 bg-red-600 text-white text-xs sm:text-sm">
                {featuredContent.category}
              </Badge>
              
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 lg:mb-6 leading-tight">
                {featuredContent.title}
              </h1>
              
              {/* Tasavvuf Sözü */}
              <div className="mb-4 lg:mb-6 p-3 lg:p-4 bg-gradient-to-r from-purple-900/50 to-blue-900/50 rounded-lg border border-white/20">
                <p className="text-base sm:text-lg lg:text-xl xl:text-2xl text-yellow-300 font-medium italic text-center leading-relaxed">
                  "{selectedQuote}"
                </p>
              </div>
              
              <p className="text-base sm:text-lg lg:text-xl xl:text-2xl text-gray-300 mb-4 lg:mb-6 leading-relaxed">
                {featuredContent.description}
              </p>
              
              {!isAuthenticated && (
                <div className="bg-black/50 border border-yellow-500/50 rounded-lg p-3 lg:p-4 mb-4 lg:mb-6">
                  <p className="text-yellow-400 text-xs sm:text-sm mb-2">
                    ✨ Bu içeriğin tamamını izlemek için üye olun
                  </p>
                  <p className="text-gray-300 text-xs sm:text-sm">
                    Ücretsiz üyelikle sınırsız içeriğe erişin ve kişisel gelişim yolculuğunuza başlayın
                  </p>
                </div>
              )}
              
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:gap-4 mb-6 lg:mb-8">
                <div className="flex items-center space-x-1 sm:space-x-2">
                  <Star className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400 fill-current" />
                  <span className="text-white font-semibold text-sm sm:text-base">{featuredContent.rating}</span>
                </div>
                <div className="flex items-center space-x-1 sm:space-x-2">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                  <span className="text-gray-300 text-sm sm:text-base">{featuredContent.duration}</span>
                </div>
                <div className="text-gray-300 text-sm sm:text-base">
                  Eğitmen: {featuredContent.instructor}
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                {isAuthenticated ? (
                  <>
                    <Button className="bg-white text-black hover:bg-gray-200 px-4 sm:px-6 lg:px-8 py-2 sm:py-3 text-sm sm:text-base lg:text-lg font-semibold">
                      <Play className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 mr-2 fill-current" />
                      İzlemeye Başla
                    </Button>
                    <Button variant="outline" className="border-gray-400 text-white hover:border-white px-4 sm:px-6 lg:px-8 py-2 sm:py-3 text-sm sm:text-base lg:text-lg">
                      <Info className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 mr-2" />
                      Detaylar
                    </Button>
                  </>
                ) : (
                  <>
                    <Button className="bg-white text-black hover:bg-gray-200 px-4 sm:px-6 lg:px-8 py-2 sm:py-3 text-sm sm:text-base lg:text-lg font-semibold">
                      <Play className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 mr-2 fill-current" />
                      Önizleme İzle
                    </Button>
                    <Link to="/auth">
                      <Button className="bg-red-600 hover:bg-red-700 text-white px-4 sm:px-6 lg:px-8 py-2 sm:py-3 text-sm sm:text-base lg:text-lg font-semibold">
                        Üye Ol - Tam Erişim
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Content Rows - Mobile Responsive */}
      <main className="relative z-10 -mt-20 sm:-mt-24 lg:-mt-32 pb-12 lg:pb-16">
        
        {/* Featured Podcasts Section - Öne Çıkanlar */}
        <section className="mb-8 lg:mb-12">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
            <div className="flex items-center justify-between mb-6 lg:mb-8">
              <div className="flex flex-col">
                <h2 className="text-xl sm:text-2xl font-bold flex items-center">
                  <Star className="w-6 h-6 text-yellow-400 mr-2 fill-current" />
                  Öne Çıkanlar
                </h2>
                {(featuredPodcastsData as any)?.data && (featuredPodcastsData as any).data.length > 0 && (
                  <p className="text-sm text-gray-400 mt-1">
                    Toplam {(featuredPodcastsData as any).data.length} episode • 
                    {(() => {
                      const totalSeconds = (featuredPodcastsData as any).data.reduce((acc: number, podcast: any) => acc + (podcast.durationSeconds || 0), 0);
                      const hours = Math.floor(totalSeconds / 3600);
                      const minutes = Math.floor((totalSeconds % 3600) / 60);
                      const seconds = totalSeconds % 60;
                      return ` ${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
                    })()}
                  </p>
                )}
              </div>
              <Link to="/media">
                <Button variant="outline" className="border-yellow-600 text-yellow-600 hover:bg-yellow-600 hover:text-white text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-2">
                  Tümünü Gör
                </Button>
              </Link>
            </div>
            
            {featuredPodcastsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-yellow-600 border-t-transparent rounded-full" />
              </div>
            ) : (
              <>
                {(featuredPodcastsData as any)?.data && (featuredPodcastsData as any).data.length > 0 ? (
                  <div className="relative">
                    {/* Scroll Buttons */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
                      onClick={() => scrollLeft(featuredScrollRef)}
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
                      onClick={() => scrollRight(featuredScrollRef)}
                    >
                      <ChevronRight className="w-5 h-5" />
                    </Button>
                    
                    <div 
                      ref={featuredScrollRef}
                      className="flex space-x-3 sm:space-x-4 overflow-x-auto pb-4 scrollbar-hide"
                    >
                    {(featuredPodcastsData as any).data.map((podcast: any) => (
                      <div
                        key={podcast.id}
                        className="flex-none w-48 sm:w-56 lg:w-64 bg-gradient-to-br from-yellow-900/50 to-orange-900/50 rounded-lg overflow-hidden hover:scale-105 transition-transform duration-300 cursor-pointer group border border-yellow-500/30"
                      >
                        <div className="relative">
                          {podcast.thumbnailUrl ? (
                            <img
                              src={podcast.thumbnailUrl}
                              alt={podcast.title}
                              className="w-full h-28 sm:h-32 lg:h-36 object-cover"
                            />
                          ) : (
                            <div className="w-full h-28 sm:h-32 lg:h-36 bg-gradient-to-br from-yellow-600 to-orange-600 flex items-center justify-center">
                              <Headphones className="w-8 h-8 text-white" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                            <Play className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white" />
                          </div>
                          
                          {/* Featured Badge */}
                          <div className="absolute top-2 left-2">
                            <Badge className="bg-yellow-600 text-white text-xs px-2 py-1">
                              ⭐ ÖNE ÇIKAN
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="p-3 sm:p-4">
                          <h3 className="font-semibold mb-2 text-white group-hover:text-yellow-300 transition-colors text-sm sm:text-base line-clamp-2">
                            {podcast.title}
                          </h3>
                          
                          {podcast.description && (
                            <p className="text-gray-300 text-xs sm:text-sm mb-3 line-clamp-2">
                              {podcast.description}
                            </p>
                          )}
                          
                          <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
                            <div className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>
                                {podcast.durationSeconds ? 
                                  `${Math.floor(podcast.durationSeconds / 3600)}:${String(Math.floor((podcast.durationSeconds % 3600) / 60)).padStart(2, '0')}:${String(podcast.durationSeconds % 60).padStart(2, '0')}` 
                                  : '0:00:00'
                                }
                              </span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                podcast.subscriptionLevel === 0 ? 'bg-green-600 text-white' :
                                podcast.subscriptionLevel === 1 ? 'bg-blue-600 text-white' :
                                podcast.subscriptionLevel === 2 ? 'bg-yellow-600 text-white' :
                                podcast.subscriptionLevel === 3 ? 'bg-orange-600 text-white' :
                                podcast.subscriptionLevel === 4 ? 'bg-red-600 text-white' :
                                podcast.subscriptionLevel === 5 ? 'bg-purple-600 text-white' :
                                'bg-gray-600 text-white'
                              }`}>
                                {podcast.subscriptionLevel === 0 ? 'Ücretsiz' :
                                 podcast.subscriptionLevel === 1 ? 'Temel' :
                                 podcast.subscriptionLevel === 2 ? 'Standart' :
                                 podcast.subscriptionLevel === 3 ? 'Premium' :
                                 podcast.subscriptionLevel === 4 ? 'Pro' :
                                 podcast.subscriptionLevel === 5 ? 'Elite' : 'Bilinmiyor'}
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Link to={`/media/${podcast.id}`}>
                              <Button 
                                className="bg-yellow-600 hover:bg-yellow-700 text-white text-sm flex-1 px-3 py-2"
                              >
                                <Play className="w-4 h-4 mr-2" />
                                Dinle
                              </Button>
                            </Link>
                            <Button variant="outline" size="sm" className="border-yellow-600 text-yellow-400 hover:bg-yellow-900/20 px-2 py-2">
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-400 py-8">
                    <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Henüz öne çıkan podcast bulunmuyor</p>
                    <p className="text-sm mt-2">Admin panelinden podcast'ları öne çıkarabilirsiniz!</p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Blog Articles Section */}
        <section className="mb-8 lg:mb-12">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
            <div className="flex items-center justify-between mb-6 lg:mb-8">
              <h2 className="text-xl sm:text-2xl font-bold flex items-center">
                <BookOpen className="w-6 h-6 text-blue-400 mr-2" />
                Blog Yazılarımız
              </h2>
              <Link to="/blogs">
                <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-2">
                  Tümünü Gör
                </Button>
              </Link>
            </div>
            
            {blogsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
              </div>
            ) : (
              <>
                {/* First Row */}
                {(blogsData as any)?.data && (blogsData as any).data.length > 0 && (
                  <>
                    <div className="relative mb-6">
                      {/* Scroll Buttons for First Row */}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
                        onClick={() => scrollLeft(blogsRow1ScrollRef)}
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
                        onClick={() => scrollRight(blogsRow1ScrollRef)}
                      >
                        <ChevronRight className="w-5 h-5" />
                      </Button>
                      
                      <div 
                        ref={blogsRow1ScrollRef}
                        className="flex space-x-3 sm:space-x-4 overflow-x-auto pb-4 scrollbar-hide"
                      >
                      {(blogsData as any).data.slice(0, 15).map((blog: any) => (
                        <Link
                          key={blog.id}
                          to={`/blog/${blog.id}`}
                          className="flex-none w-48 sm:w-56 lg:w-64 bg-gradient-to-br from-blue-900/50 to-indigo-900/50 rounded-lg overflow-hidden hover:scale-105 transition-transform duration-300 cursor-pointer group border border-blue-500/30 block"
                        >
                          <div className="relative">
                            <img
                              src={(() => {
                                const imageUrl = blog.featuredImage || blog.coverImage || blog.imageUrl;
                                if (!imageUrl) return 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop';
                                return imageUrl.startsWith('http') ? imageUrl : `${window.location.origin}/${imageUrl.replace(/^\/+/, '')}`;
                              })()}
                              alt={blog.title}
                              className="w-full h-28 sm:h-32 lg:h-36 object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop';
                              }}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                              <BookOpen className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white" />
                            </div>
                          </div>
                          
                          <div className="p-3 sm:p-4">
                            <h3 className="font-semibold mb-2 text-white group-hover:text-blue-300 transition-colors text-sm sm:text-base line-clamp-2">
                              {blog.title}
                            </h3>
                            
                            {(blog.description || blog.excerpt) && (
                              <p className="text-gray-300 text-xs sm:text-sm mb-3 line-clamp-2">
                                {blog.description || blog.excerpt}
                              </p>
                            )}
                            
                            <div className="flex items-center justify-between text-xs text-gray-400 mb-2 sm:mb-3">
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-3 h-3" />
                                <span>{new Date(blog.publishedAt || blog.createdAt).toLocaleDateString('tr-TR')}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span>{blog.readingTime || '5'} dk</span>
                              </div>
                            </div>
                            
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <div className="flex items-center space-x-1">
                                <User className="w-3 h-3" />
                                <span>{blog.author?.fullName || blog.authorName || 'Nefes21'}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Eye className="w-3 h-3" />
                                <span>{blog.viewsCount || 0}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2 mt-3">
                              <div className="bg-blue-600 hover:bg-blue-700 text-white text-sm w-full px-3 py-2 rounded flex items-center justify-center flex-1 group-hover:bg-blue-500 transition-colors">
                                <BookOpen className="w-4 h-4 mr-2" />
                                Oku
                              </div>
                              <div className="border border-blue-600 text-blue-400 hover:bg-blue-900/20 px-2 py-2 rounded group-hover:border-blue-400 transition-colors">
                                <Plus className="w-4 h-4" />
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                      </div>
                    </div>
                    
                    {/* Second Row */}
                    {(blogsData as any).data.length > 15 && (
                      <div className="relative">
                        {/* Scroll Buttons for Second Row */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
                          onClick={() => scrollLeft(blogsRow2ScrollRef)}
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
                          onClick={() => scrollRight(blogsRow2ScrollRef)}
                        >
                          <ChevronRight className="w-5 h-5" />
                        </Button>
                        
                        <div 
                          ref={blogsRow2ScrollRef}
                          className="flex space-x-3 sm:space-x-4 overflow-x-auto pb-4 scrollbar-hide"
                        >
                        {(blogsData as any).data.slice(15, 30).map((blog: any) => (
                          <Link
                            key={blog.id}
                            to={`/blog/${blog.id}`}
                            className="flex-none w-48 sm:w-56 lg:w-64 bg-gradient-to-br from-blue-900/50 to-indigo-900/50 rounded-lg overflow-hidden hover:scale-105 transition-transform duration-300 cursor-pointer group border border-blue-500/30 block"
                          >
                            <div className="relative">
                              <img
                                src={(() => {
                                  const imageUrl = blog.featuredImage || blog.coverImage || blog.imageUrl;
                                  if (!imageUrl) return 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop';
                                  return imageUrl.startsWith('http') ? imageUrl : `${window.location.origin}/${imageUrl.replace(/^\/+/, '')}`;
                                })()}
                                alt={blog.title}
                                className="w-full h-28 sm:h-32 lg:h-36 object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop';
                                }}
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                <BookOpen className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white" />
                              </div>
                            </div>
                            
                            <div className="p-3 sm:p-4">
                              <h3 className="font-semibold mb-2 text-white group-hover:text-blue-300 transition-colors text-sm sm:text-base line-clamp-2">
                                {blog.title}
                              </h3>
                              
                              {(blog.description || blog.excerpt) && (
                                <p className="text-gray-300 text-xs sm:text-sm mb-3 line-clamp-2">
                                  {blog.description || blog.excerpt}
                                </p>
                              )}
                              
                              <div className="flex items-center justify-between text-xs text-gray-400 mb-2 sm:mb-3">
                                <div className="flex items-center space-x-1">
                                  <Calendar className="w-3 h-3" />
                                  <span>{new Date(blog.publishedAt || blog.createdAt).toLocaleDateString('tr-TR')}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{blog.readingTime || '5'} dk</span>
                                </div>
                              </div>
                              
                              <div className="flex items-center justify-between text-xs text-gray-500">
                                <div className="flex items-center space-x-1">
                                  <User className="w-3 h-3" />
                                  <span>{blog.author?.fullName || blog.authorName || 'Nefes21'}</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <Eye className="w-3 h-3" />
                                  <span>{blog.viewsCount || 0}</span>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2 mt-3">
                                <div className="bg-blue-600 hover:bg-blue-700 text-white text-sm w-full px-3 py-2 rounded flex items-center justify-center flex-1 group-hover:bg-blue-500 transition-colors">
                                  <BookOpen className="w-4 h-4 mr-2" />
                                  Oku
                                </div>
                                <div className="border border-blue-600 text-blue-400 hover:bg-blue-900/20 px-2 py-2 rounded group-hover:border-blue-400 transition-colors">
                                  <Plus className="w-4 h-4" />
                                </div>
                              </div>
                            </div>
                          </Link>
                        ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
                
                {(!blogsData || !(blogsData as any)?.data || (blogsData as any).data.length === 0) && (
                  <div className="text-center text-gray-400 py-8">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Henüz blog yazısı bulunmuyor</p>
                    <p className="text-sm mt-2">Yakında ilginç yazılar ekleyeceğiz!</p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      {/* Deck Section - Mobile Responsive */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex items-center justify-between mb-4 lg:mb-6">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-white flex items-center">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-400 mr-2 sm:mr-3" />
              <span className="hidden sm:block">Günlük Kartınız - Desteler</span>
              <span className="sm:hidden">Kartlar</span>
            </h2>
            <Link to="/cards">
              <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-2">
                Kart Çek
              </Button>
            </Link>
          </div>
          
          <DeckGrid decksData={decksData} decksLoading={decksLoading} />
        </div>
      </section>
      {/* AI Features Section */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <h2 className="text-xl sm:text-2xl font-bold mb-6 lg:mb-8 text-center">
            <Brain className="w-6 h-6 text-purple-400 inline mr-2" />
            Yapay Zeka Destekli Özellikler
          </h2>
          
          <div className="relative">
            {/* Scroll Buttons for AI Features */}
            <Button
              variant="ghost"
              size="sm"
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
              onClick={() => scrollLeft(aiScrollRef)}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white border-none rounded-full w-10 h-10 p-0"
              onClick={() => scrollRight(aiScrollRef)}
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
            
            <div 
              ref={aiScrollRef}
              className="overflow-x-auto scrollbar-hide"
            >
              <div className="flex gap-4 md:gap-6 pb-4 w-max">
              {/* AI Emotional Onboarding */}
              <div className="bg-gradient-to-br from-purple-900/50 to-blue-900/50 rounded-lg p-4 md:p-6 border border-purple-500/30 hover:border-purple-400/50 transition-colors flex-shrink-0 w-72">
              <div className="text-center mb-4">
                <Brain className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                <h3 className="text-lg font-semibold text-white mb-2">Duygusal Profil Analizi</h3>
                <p className="text-gray-300 text-sm mb-4">5 soruluk farkındalık testi ile duygusal profilinizi keşfedin</p>
                <Button className="bg-purple-600 hover:bg-purple-700 text-white text-sm">
                  <Target className="w-4 h-4 mr-2" />
                  Testi Başlat
                </Button>
              </div>
            </div>

              {/* AI Recommendation Engine */}
              <div className="bg-gradient-to-br from-green-900/50 to-teal-900/50 rounded-lg p-4 md:p-6 border border-green-500/30 hover:border-green-400/50 transition-colors flex-shrink-0 w-72">
              <div className="text-center mb-4">
                <Compass className="w-8 h-8 text-green-400 mx-auto mb-2" />
                <h3 className="text-lg font-semibold text-white mb-2">Kişisel Öneri Motoru</h3>
                <p className="text-gray-300 text-sm mb-4">Davranışlarınıza göre uyarlanmış günlük içerik önerileri</p>
                <Link to="/ai-consultant">
                  <Button className="bg-green-600 hover:bg-green-700 text-white text-sm">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Önerileri Gör
                  </Button>
                </Link>
              </div>
            </div>

              {/* AI Spirit Guide */}
              <div className="bg-gradient-to-br from-yellow-900/50 to-orange-900/50 rounded-lg p-4 md:p-6 border border-yellow-500/30 hover:border-yellow-400/50 transition-colors flex-shrink-0 w-72">
              <div className="text-center mb-4">
                <MessageCircle className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                <h3 className="text-lg font-semibold text-white mb-2">AI Ruh Rehberi</h3>
                <p className="text-gray-300 text-sm mb-4">Spiritüel rehberlik için konuşma yardımcısı</p>
                <Link to="/ai-consultant">
                  <Button className="bg-yellow-600 hover:bg-yellow-700 text-white text-sm">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Sohbete Başla
                  </Button>
                </Link>
              </div>
              </div>
            </div>
            </div>
          </div>
        </div>
      </section>
      {/* Daily Flow System */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <h2 className="text-xl sm:text-2xl font-bold mb-6 lg:mb-8 text-center">
            <Sun className="w-6 h-6 text-orange-400 inline mr-2" />
            Günlük Akış Sistemi
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            {/* Morning Flow */}
            <div className="bg-gradient-to-br from-orange-900/50 to-red-900/50 rounded-lg p-4 md:p-6 border border-orange-500/30">
              <div className="text-center">
                <Sunrise className="w-8 h-8 text-orange-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-white mb-2">Sabah Akışı</h3>
                <p className="text-gray-300 text-sm mb-4">Niyet + nefes egzersizleri ile güne başlayın</p>
                <div className="space-y-2 text-xs text-gray-400">
                  <div>• 5 dakika meditasyon</div>
                  <div>• Günlük niyet belirleme</div>
                  <div>• Nefes farkındalığı</div>
                </div>
              </div>
            </div>

            {/* Noon Flow */}
            <div className="bg-gradient-to-br from-blue-900/50 to-cyan-900/50 rounded-lg p-4 md:p-6 border border-blue-500/30">
              <div className="text-center">
                <Sun className="w-8 h-8 text-blue-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-white mb-2">Öğle Sıfırlaması</h3>
                <p className="text-gray-300 text-sm mb-4">Günün ortasında sakinlik ve yeniden odaklanma</p>
                <div className="space-y-2 text-xs text-gray-400">
                  <div>• 3 dakika sakinleşme</div>
                  <div>• Bilinçli nefes alma</div>
                  <div>• Enerji dengeleme</div>
                </div>
              </div>
            </div>

            {/* Evening Flow */}
            <div className="bg-gradient-to-br from-purple-900/50 to-indigo-900/50 rounded-lg p-4 md:p-6 border border-purple-500/30">
              <div className="text-center">
                <Moon className="w-8 h-8 text-purple-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-white mb-2">Akşam Şükrü</h3>
                <p className="text-gray-300 text-sm mb-4">Şükran + iyileştirici meditasyon ile günü tamamlayın</p>
                <div className="space-y-2 text-xs text-gray-400">
                  <div>• Şükran günlüğü</div>
                  <div>• İyileştirici meditasyon</div>
                  <div>• Rüya hazırlığı</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Audio Meditation Library */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex items-center justify-between mb-6 lg:mb-8">
            <h2 className="text-xl sm:text-2xl font-bold">
              <Headphones className="w-6 h-6 text-green-400 inline mr-2" />
              Ses Meditasyon Kütüphanesi
            </h2>
            <Link to="/courses">
              <Button variant="outline" className="border-green-600 text-green-600 hover:bg-green-600 hover:text-white text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-2">
                Akademiye Git
              </Button>
            </Link>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
            {[
              { name: "Stres Azaltma", icon: "🧘", color: "blue" },
              { name: "Öfke Yönetimi", icon: "🔥", color: "red" },
              { name: "İç Çocuk", icon: "👶", color: "pink" },
              { name: "Bolluk Bilinci", icon: "💰", color: "yellow" },
              { name: "Ata İyileştirme", icon: "🌳", color: "green" }
            ].map((category, index) => (
              <div key={index} className={`${category.color === 'blue' ? 'bg-gradient-to-br from-blue-900/50 to-blue-800/50 border border-blue-500/30 hover:border-blue-400/50' : 
                                          category.color === 'red' ? 'bg-gradient-to-br from-red-900/50 to-red-800/50 border border-red-500/30 hover:border-red-400/50' :
                                          category.color === 'pink' ? 'bg-gradient-to-br from-pink-900/50 to-pink-800/50 border border-pink-500/30 hover:border-pink-400/50' :
                                          category.color === 'yellow' ? 'bg-gradient-to-br from-yellow-900/50 to-yellow-800/50 border border-yellow-500/30 hover:border-yellow-400/50' :
                                          'bg-gradient-to-br from-green-900/50 to-green-800/50 border border-green-500/30 hover:border-green-400/50'} rounded-lg p-3 md:p-4 transition-colors cursor-pointer group`}>
                <div className="text-center">
                  <div className="text-2xl mb-2">{category.icon}</div>
                  <h3 className="text-sm font-medium text-white group-hover:text-gray-200">{category.name}</h3>
                  <p className="text-xs text-gray-400 mt-1">12+ meditasyon</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* 21-Day Programs & Gamification */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <h2 className="text-xl sm:text-2xl font-bold mb-6 lg:mb-8 text-center">
            <Award className="w-6 h-6 text-amber-400 inline mr-2" />
            21 Günlük Dönüşüm Programları
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {[
              { title: "Bolluk Programı", description: "Finansal ve ruhsal bolluk yaratma", icon: "💎", progress: "3/21", color: "yellow" },
              { title: "Affetme Yolculuğu", description: "Geçmişi bırakma ve huzur bulma", icon: "💚", progress: "Yeni", color: "green" },
              { title: "İç Huzur", description: "Zihinsel sakinlik ve denge", icon: "🕯️", progress: "12/21", color: "blue" }
            ].map((program, index) => (
              <div key={index} className={`${program.color === 'yellow' ? 'bg-gradient-to-br from-yellow-900/50 to-yellow-800/50 border border-yellow-500/30 hover:border-yellow-400/50' :
                                          program.color === 'green' ? 'bg-gradient-to-br from-green-900/50 to-green-800/50 border border-green-500/30 hover:border-green-400/50' :
                                          'bg-gradient-to-br from-blue-900/50 to-blue-800/50 border border-blue-500/30 hover:border-blue-400/50'} rounded-lg p-4 md:p-6 transition-colors`}>
                <div className="text-center mb-4">
                  <div className="text-3xl mb-3">{program.icon}</div>
                  <h3 className="text-lg font-semibold text-white mb-2">{program.title}</h3>
                  <p className="text-gray-300 text-sm mb-4">{program.description}</p>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs text-gray-400">İlerleme</span>
                    <span className={`text-xs font-medium ${program.progress === 'Yeni' ? 'text-green-400' : 
                                     program.color === 'yellow' ? 'text-yellow-400' :
                                     program.color === 'green' ? 'text-green-400' : 'text-blue-400'}`}>
                      {program.progress}
                    </span>
                  </div>
                  <Button className={`${program.color === 'yellow' ? 'bg-yellow-600 hover:bg-yellow-700' :
                                      program.color === 'green' ? 'bg-green-600 hover:bg-green-700' :
                                      'bg-blue-600 hover:bg-blue-700'} text-white text-sm w-full`}>
                    <Timer className="w-4 h-4 mr-2" />
                    {program.progress === 'Yeni' ? 'Başla' : 'Devam Et'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Podcast Section */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex items-center justify-between mb-6 lg:mb-8">
            <h2 className="text-xl sm:text-2xl font-bold">
              <Mic className="w-6 h-6 text-purple-400 inline mr-2" />
              Nefes21 Podcast
            </h2>
            <Link to="/media">
              <Button variant="outline" className="border-purple-600 text-purple-600 hover:bg-purple-600 hover:text-white text-xs sm:text-sm px-3 sm:px-4 py-1 sm:py-2">
                Tüm Podcastler
              </Button>
            </Link>
          </div>
          
          {podcastsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full" />
            </div>
          ) : (
            <>
              {(podcastsData as any)?.data && (podcastsData as any).data.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                  {(podcastsData as any).data.slice(0, 6).map((podcast: any) => (
                    <div
                      key={podcast.id}
                      onClick={() => setLocation(`/media/${podcast.id || encodeURIComponent(podcast.albumName || podcast.title || '')}`)}
                      className="bg-gradient-to-br from-purple-900/50 to-indigo-900/50 rounded-lg p-4 border border-purple-500/30 hover:border-purple-400/50 transition-colors cursor-pointer group"
                    >
                      <div className="flex flex-col">
                        {(podcast.imageUrl || podcast.thumbnailUrl) && (
                          <div className="relative mb-3">
                            <img 
                              src={podcast.imageUrl || podcast.thumbnailUrl || 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=400&h=300&fit=crop'} 
                              alt={podcast.albumName || podcast.title || 'Podcast'}
                              className="w-full h-32 object-cover rounded-lg"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=400&h=300&fit=crop';
                              }}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center rounded-lg">
                              <Play className="w-8 h-8 text-white" />
                            </div>
                          </div>
                        )}
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-purple-600 text-white text-xs">PODCAST</Badge>
                          </div>
                          
                          <h3 className="text-base font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors line-clamp-2">
                            {podcast.title || podcast.albumName || 'Başlıksız Podcast'}
                          </h3>
                          
                          {(podcast.description || podcast.albumDescription) && (
                            <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                              {podcast.description || podcast.albumDescription}
                            </p>
                          )}
                          
                          <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
                            <div className="flex items-center gap-3">
                              <span>🎙️ {podcast.authorName || 'Nefes21'}</span>
                              {podcast.episodeCount && (
                                <span>📚 {podcast.episodeCount} bölüm</span>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setLocation(`/media/${podcast.id || encodeURIComponent(podcast.albumName || podcast.title || '')}`);
                              }}
                              className="bg-purple-600 hover:bg-purple-700 text-white text-sm w-full px-3 py-2 flex-1"
                            >
                              <Play className="w-4 h-4 mr-2" />
                              Dinle
                            </Button>
                            <Button 
                              onClick={(e) => e.stopPropagation()}
                              variant="outline" 
                              size="sm" 
                              className="border-purple-600 text-purple-400 hover:bg-purple-900/20 px-2 py-2"
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-400 py-8">
                  <Mic className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Henüz podcast bulunmuyor</p>
                  <p className="text-sm mt-2">Yakında ilginç podcastler ekleyeceğiz!</p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Community & Journal Features */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            {/* Gratitude Journal */}
            <div className="bg-gradient-to-br from-pink-900/50 to-purple-900/50 rounded-lg p-4 md:p-6 border border-pink-500/30">
              <div className="text-center mb-4">
                <PenTool className="w-8 h-8 text-pink-400 mx-auto mb-3" />
                <h3 className="text-xl font-semibold text-white mb-2">Şükran Günlüğü</h3>
                <p className="text-gray-300 text-sm mb-4">
                  Özel veya paylaşımlı girdiler yapın, AI haftalık özet sunar
                </p>
                <div className="space-y-2 mb-4">
                  <div className="text-xs text-gray-400">• Günlük şükran kayıtları</div>
                  <div className="text-xs text-gray-400">• Haftalık AI özetleri</div>
                  <div className="text-xs text-gray-400">• Toplulukla paylaşım</div>
                </div>
                <Button className="bg-pink-600 hover:bg-pink-700 text-white">
                  <PenTool className="w-4 h-4 mr-2" />
                  Günlük Yaz
                </Button>
              </div>
            </div>

            {/* Community Wall */}
            <div className="bg-gradient-to-br from-indigo-900/50 to-blue-900/50 rounded-lg p-4 md:p-6 border border-indigo-500/30">
              <div className="text-center mb-4">
                <Users className="w-8 h-8 text-indigo-400 mx-auto mb-3" />
                <h3 className="text-xl font-semibold text-white mb-2">Topluluk Duvarı</h3>
                <p className="text-gray-300 text-sm mb-4">
                  Anonim paylaşımlar, yorumlar ve etkileşimler
                </p>
                <div className="space-y-2 mb-4">
                  <div className="text-xs text-gray-400">• Anonim deneyim paylaşımı</div>
                  <div className="text-xs text-gray-400">• Topluluk desteği</div>
                  <div className="text-xs text-gray-400">• Moderasyonlu ortam</div>
                </div>
                <Link to="/comments">
                  <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    <Users className="w-4 h-4 mr-2" />
                    Topluluğa Katıl
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Live Sessions & Calendar */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            {/* Live Sessions */}
            <div className="bg-gradient-to-br from-red-900/50 to-orange-900/50 rounded-lg p-4 md:p-6 border border-red-500/30">
              <div className="text-center mb-4">
                <Video className="w-8 h-8 text-red-400 mx-auto mb-3" />
                <h3 className="text-xl font-semibold text-white mb-2">Canlı Oturumlar</h3>
                <p className="text-gray-300 text-sm mb-4">
                  Zoom entegreli canlı grup meditasyonları ve sohbetler
                </p>
                <div className="space-y-2 mb-4">
                  <div className="text-xs text-gray-400">• Haftalık grup meditasyonları</div>
                  <div className="text-xs text-gray-400">• QR kod ile check-in</div>
                  <div className="text-xs text-gray-400">• Canlı rehberlik</div>
                </div>
                <Link to="/events">
                  <Button className="bg-red-600 hover:bg-red-700 text-white">
                    <Video className="w-4 h-4 mr-2" />
                    Etkinlikleri Gör
                  </Button>
                </Link>
              </div>
            </div>

            {/* Spiritual Calendar */}
            <div className="bg-gradient-to-br from-cyan-900/50 to-teal-900/50 rounded-lg p-4 md:p-6 border border-cyan-500/30">
              <div className="text-center mb-4">
                <Calendar className="w-8 h-8 text-cyan-400 mx-auto mb-3" />
                <h3 className="text-xl font-semibold text-white mb-2">Spiritüel Takvim</h3>
                <p className="text-gray-300 text-sm mb-4">
                  Dolunay/yeniay hatırlatmaları ve mevsimsel enerji kaymaları
                </p>
                <div className="space-y-2 mb-4">
                  <div className="text-xs text-gray-400">• Ay evresi hatırlatmaları</div>
                  <div className="text-xs text-gray-400">• Özel meditasyonlar</div>
                  <div className="text-xs text-gray-400">• Mevsimsel ritüeller</div>
                </div>
                <Button className="bg-cyan-600 hover:bg-cyan-700 text-white">
                  <Calendar className="w-4 h-4 mr-2" />
                  Takvimi Aç
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Energy Score & Gamification */}
      <section className="relative z-10 pb-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="bg-gradient-to-br from-amber-900/50 to-yellow-900/50 rounded-lg p-6 md:p-8 border border-amber-500/30 text-center">
            <Zap className="w-12 h-12 text-amber-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-4">Enerji Skoru Sistemi</h2>
            <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
              Katılımınıza ve tamamladığınız aktivitelere göre enerji puanları kazanın. 
              Özel meditasyonları ve rozetleri açarak spiritüel yolculuğunuzu ilerletin.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-black/30 rounded-lg p-4">
                <div className="text-2xl font-bold text-amber-400">2,845</div>
                <div className="text-sm text-gray-400">Enerji Puanı</div>
              </div>
              <div className="bg-black/30 rounded-lg p-4">
                <div className="text-2xl font-bold text-blue-400">15</div>
                <div className="text-sm text-gray-400">Rozet</div>
              </div>
              <div className="bg-black/30 rounded-lg p-4">
                <div className="text-2xl font-bold text-green-400">7</div>
                <div className="text-sm text-gray-400">Seviye</div>
              </div>
            </div>
            
            <Button className="bg-amber-600 hover:bg-amber-700 text-black font-semibold">
              <Award className="w-5 h-5 mr-2" />
              Rozetlerimi Gör
            </Button>
          </div>
        </div>
      </section>
      {/* Comments Slider Section */}
      <CommentsSlider />
      {/* Language Selector Footer */}
      <footer className="bg-gray-900 border-t border-gray-800 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="flex items-center gap-3">
              <span className="text-gray-400 text-sm">Dil Seçeneği:</span>
              <LanguageSelector variant="compact" />
            </div>
          </div>
        </div>
      </footer>
      {/* Mobile Menu - Enhanced Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 lg:hidden">
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-center p-4 border-b border-gray-800">
              <div className="font-bold">
                <div className="text-xl text-red-600">NEFES21</div>
                <div className="text-xs -mt-1 text-white">Kişisel Gelişim TV</div>
              </div>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X className="w-6 h-6 text-white" />
              </button>
            </div>
            
            <nav className="flex-1 px-4 py-6 space-y-4">
              <Link to="/courses" className="block text-xl text-white hover:text-red-400">
                Akademi
              </Link>
              <Link to="/media" className="block text-xl text-white hover:text-red-400">
                Podcast
              </Link>
              <Link to="/events" className="block text-xl text-white hover:text-red-400">
                Etkinlikler
              </Link>
              <Link to="/blogs" className="block text-xl text-white hover:text-red-400">
                Blog
              </Link>
              <Link to="/comments" className="block text-xl text-white hover:text-red-400">
                Yorumlar
              </Link>
              <Link to="/store" className="block text-xl text-white hover:text-red-400">
                Mağaza
              </Link>
              <Link to="/cards" className="block text-xl text-white hover:text-red-400">
                Kart Çek
              </Link>
              <Link to="/ai-consultant" className="block text-xl text-white hover:text-red-400">
                AI Danışman
              </Link>
              
              {!isAuthenticated && (
                <Link to="/auth" className="block">
                  <Button className="w-full bg-red-600 hover:bg-red-700 text-white">
                    Giriş Yap
                  </Button>
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}