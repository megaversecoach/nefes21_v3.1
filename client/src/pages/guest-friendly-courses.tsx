import { useState } from "react";
import { Link } from "wouter";
import { 
  Play,
  Star, 
  Clock, 
  Users, 
  Lock,
  Eye,
  Award,
  Search,
  TrendingUp,
  Heart,
  BookOpen,
  Zap,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";

interface Course {
  id: number;
  title: string;
  description: string;
  instructor: string;
  duration: string;
  level: 'Başlangıç' | 'Orta' | 'İleri';
  rating: number;
  studentsCount: number;
  price: number;
  image: string;
  category: string;
  tags: string[];
  isFree?: boolean;
  isPreview?: boolean;
  memberOnly?: boolean;
  isFeatured?: boolean;
}

const mockCourses: Course[] = [
  {
    id: 1,
    title: "Nefes21 Akademi Online Video Ders",
    description: "Nefes21 Akademi'nin kapsamlı online video ders serisi. Nefes çalışmaları ve kişisel gelişim teknikleri.",
    instructor: "Nefes 21 Akademi",
    duration: "12 hafta",
    level: "Başlangıç",
    rating: 4.9,
    studentsCount: 2340,
    price: 0,
    image: "https://grafpanel.kisiselgelisim.tv/upload_files/etkinlik/nefes21-akademi-online-video-ders-2025-03-10-673.jpg",
    category: "Nefes Çalışması",
    tags: ["Nefes", "Kişisel Gelişim", "Online"],
    isFree: true,
    isFeatured: true
  },
  {
    id: 2,
    title: "Özel Numeroloji Eğitimi ve Analizi",
    description: "Doğum tarihindeki gizemi çözmeye hazır mısın? Kendini, eşini ve çocuklarını kolaylıkla analiz yapabilme teknikleri",
    instructor: "Kişisel Gelişim TV",
    duration: "8 hafta",
    level: "Orta",
    rating: 4.7,
    studentsCount: 890,
    price: 299,
    image: "https://grafpanel.kisiselgelisim.tv/upload_files/etkinlik/ozel-numeroloji-egitimi-ve-analizi-2025-03-07-576.jpg",
    category: "Numeroloji",
    tags: ["Numeroloji", "Analiz", "Kişilik"],
    isPreview: true,
    isFeatured: true
  },
  {
    id: 3,
    title: "Cesaret Dört Sınav Atölyesi",
    description: "Dört Sınav Cesaret Atölyesi etkinliğimiz için kolaylıkla kayıt olabilirsiniz. Cesaret geliştirme teknikleri.",
    instructor: "Kişisel Gelişim TV",
    duration: "4 hafta",
    level: "Başlangıç",
    rating: 4.8,
    studentsCount: 567,
    price: 199,
    image: "https://grafpanel.kisiselgelisim.tv/upload_files/etkinlik/cesaret-dort-sinav-atolyesi-2025-03-07-439.jpg",
    category: "Kişisel Gelişim",
    tags: ["Cesaret", "Atölye", "Gelişim"],
    isPreview: true
  },
  {
    id: 4,
    title: "İlişkiler Dört Sınav Atölyesi",
    description: "Dört Sınav İlişkiler Atölyesi etkinliğimiz için kolaylıkla kayıt olabilirsiniz. İlişki geliştirme teknikleri.",
    instructor: "Kişisel Gelişim TV",
    duration: "6 hafta",
    level: "Orta",
    rating: 4.6,
    studentsCount: 1456,
    price: 249,
    image: "https://grafpanel.kisiselgelisim.tv/upload_files/etkinlik/iliskiler-dort-sinav-atolyesi-2025-03-18-168.png",
    category: "İlişkiler",
    tags: ["İlişkiler", "İletişim", "Atölye"],
    isPreview: true
  },
  {
    id: 5,
    title: "7 Çakra Ölçümü, Açma ve Dengeleme Atölyesi",
    description: "Çakra Ölçümü, Açma ve Dengeleme Atölyesi. Enerji merkezlerinizi tanıyın ve dengeleyeyin.",
    instructor: "Kişisel Gelişim TV",
    duration: "8 hafta",
    level: "İleri",
    rating: 4.9,
    studentsCount: 334,
    price: 399,
    image: "https://grafpanel.kisiselgelisim.tv/upload_files/etkinlik/7-cakra-olcumu-acma-ve-dengeleme-atolyesi-2025-03-10-275.jpg",
    category: "Enerji Çalışması",
    tags: ["Çakra", "Enerji", "Dengeleme"],
    memberOnly: true
  },
  {
    id: 6,
    title: "21 Günde Düşünce Detoksu Eğitimi",
    description: "21 Günde Düşünce Detoksu Çalışması. Zihinsel temizlik ve pozitif düşünce geliştirme programı.",
    instructor: "Kişisel Gelişim TV",
    duration: "3 hafta",
    level: "Başlangıç",
    rating: 4.8,
    studentsCount: 1123,
    price: 0,
    image: "https://grafpanel.kisiselgelisim.tv/upload_files/etkinlik/21-gunde-dusunce-detoksu-2025-03-10-842.jpg",
    category: "Zihinsel Gelişim",
    tags: ["Detoks", "Düşünce", "Zihin"],
    isFree: true
  }
];

export default function GuestFriendlyCourses() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const { isAuthenticated } = useAuth();

  const categories = ['Tümü', 'Nefes Çalışması', 'Numeroloji', 'Kişisel Gelişim', 'İlişkiler', 'Enerji Çalışması', 'Zihinsel Gelişim'];
  
  const filteredCourses = mockCourses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         course.instructor.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Tümü' || course.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredCourses = filteredCourses.filter(course => course.isFeatured);
  const freeCourses = filteredCourses.filter(course => course.isFree);
  const premiumCourses = filteredCourses.filter(course => !course.isFree);

  const CourseCard = ({ course, size = 'normal' }: { course: Course; size?: 'large' | 'normal' }) => {
    const isLarge = size === 'large';
    
    return (
      <div className={`group relative bg-zinc-900 rounded-lg overflow-hidden transition-all duration-300 hover:scale-105 hover:z-10 ${
        isLarge ? 'h-80' : 'h-64'
      }`}>
        <div className="absolute inset-0">
          <img
            src={course.image}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
        </div>
        
        {/* Content */}
        <div className="relative h-full flex flex-col justify-end p-4">
          {/* Badges */}
          <div className="absolute top-4 left-4 flex space-x-2">
            {course.isFree && (
              <Badge className="bg-green-600 text-white">Ücretsiz</Badge>
            )}
            {course.isPreview && (
              <Badge className="bg-blue-600 text-white">Önizleme</Badge>
            )}
            {course.memberOnly && (
              <Badge className="bg-purple-600 text-white">
                <Lock className="w-3 h-3 mr-1" />
                Üye
              </Badge>
            )}
          </div>

          {/* Play Button - Shows on Hover */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center shadow-lg">
              <Play className="w-8 h-8 text-white ml-1" />
            </div>
          </div>

          {/* Course Info */}
          <div className="space-y-2">
            <div className="flex items-center space-x-4 text-sm text-gray-300">
              <div className="flex items-center space-x-1">
                <Star className="w-4 h-4 text-yellow-500 fill-current" />
                <span>{course.rating}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>{course.duration}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Users className="w-4 h-4" />
                <span>{course.studentsCount}</span>
              </div>
            </div>
            
            <h3 className={`font-bold text-white line-clamp-2 ${isLarge ? 'text-xl' : 'text-lg'}`}>
              {course.title}
            </h3>
            
            <p className="text-gray-300 text-sm line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {course.description}
            </p>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">{course.instructor}</span>
              {course.price === 0 ? (
                <span className="text-green-400 font-semibold">Ücretsiz</span>
              ) : (
                <span className="text-white font-semibold">₺{course.price}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const CategoryButton = ({ category, isActive, onClick }: { category: string; isActive: boolean; onClick: () => void }) => (
    <button
      onClick={onClick}
      className={`px-6 py-2 rounded-full font-medium transition-all duration-200 ${
        isActive
          ? 'bg-white text-black'
          : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
      }`}
    >
      {category}
    </button>
  );

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero Section with Featured Course */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={featuredCourses[0]?.image || mockCourses[0].image}
            alt="Hero Background"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/60" />
        </div>
        
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">
            Kişisel Gelişim Yolculuğuna Başlayın
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Uzman eğitmenlerden öğrenin, kendi hızınızda ilerleyin. Ücretsiz kurslarla başlayın.
          </p>
          
          {/* Search Bar */}
          <div className="relative max-w-2xl mx-auto mb-8">
            <Input
              type="text"
              placeholder="Hangi konuda gelişmek istiyorsunuz?"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/50 border-gray-600 text-white placeholder-gray-400 h-14 text-lg px-6 pr-14"
            />
            <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400" />
          </div>

          {!isAuthenticated && (
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
              <Link to="/auth">
                <Button className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 text-lg font-semibold">
                  Ücretsiz Üye Ol
                </Button>
              </Link>
              <Button variant="outline" className="border-gray-600 text-white bg-transparent hover:bg-gray-800 px-8 py-4 text-lg">
                Ücretsiz Kurslara Göz At
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <main className="px-4 md:px-8 lg:px-12 pb-12">
        {/* Category Filter */}
        <section className="py-8">
          <div className="flex flex-wrap gap-4 justify-center">
            {categories.map((category) => (
              <CategoryButton
                key={category}
                category={category}
                isActive={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
              />
            ))}
          </div>
        </section>

        {/* Featured Courses */}
        {featuredCourses.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl md:text-3xl font-bold flex items-center">
                <TrendingUp className="w-8 h-8 text-red-500 mr-3" />
                Öne Çıkan Kurslar
              </h2>
              <Link to="/courses">
                <Button variant="ghost" className="text-gray-400 hover:text-white">
                  Tümünü Gör <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredCourses.slice(0, 3).map((course) => (
                <CourseCard key={course.id} course={course} size="large" />
              ))}
            </div>
          </section>
        )}

        {/* Free Courses */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl md:text-3xl font-bold flex items-center">
              <Heart className="w-8 h-8 text-green-500 mr-3" />
              Ücretsiz Kurslar
            </h2>
            <span className="text-green-400 text-sm bg-green-400/10 px-3 py-1 rounded-full">
              {freeCourses.length} Kurs Mevcut
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {freeCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>

        {/* Premium Courses */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl md:text-3xl font-bold flex items-center">
              <Zap className="w-8 h-8 text-yellow-500 mr-3" />
              Premium Kurslar
            </h2>
            {!isAuthenticated && (
              <div className="text-sm text-gray-400 bg-gray-800 px-4 py-2 rounded-full">
                💎 Üye olarak %20 indirim kazanın
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {premiumCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>

        {/* Guest Benefits */}
        {!isAuthenticated && (
          <section className="bg-gradient-to-r from-red-900/20 to-purple-900/20 rounded-2xl p-8 text-center">
            <h2 className="text-3xl font-bold mb-4">
              Daha Fazlasını Keşfetmeye Hazır mısınız?
            </h2>
            <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
              Üye olarak tüm premium kurslara erişim sağlayın, özel indirimlerden yararlanın ve kişisel gelişim yolculuğunuza hız verin.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="text-center">
                <BookOpen className="w-12 h-12 text-red-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">100+ Premium Kurs</h3>
                <p className="text-sm text-gray-400">Uzman eğitmenlerden öğrenin</p>
              </div>
              <div className="text-center">
                <Award className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Onaylanmış Sertifikalar</h3>
                <p className="text-sm text-gray-400">Başarılarınızı belgeleyin</p>
              </div>
              <div className="text-center">
                <Users className="w-12 h-12 text-blue-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Topluluk Erişimi</h3>
                <p className="text-sm text-gray-400">Benzer zihniyetteki kişilerle tanışın</p>
              </div>
            </div>
            <Link to="/auth">
              <Button className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-8 py-4 text-lg font-semibold">
                Ücretsiz Üye Ol - Hemen Başla
              </Button>
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}