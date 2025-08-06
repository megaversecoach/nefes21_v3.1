import { useState } from "react";
import { Link } from "wouter";
import { 
  BookOpen, 
  Search, 
  Filter, 
  Star, 
  Clock, 
  Users, 
  Play,
  ChevronRight,
  Grid3X3,
  List,
  Lock,
  Eye,
  Award,
  Menu,
  X,
  Heart,
  Plus,
  ThumbsUp,
  Share2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import PageNavigation from "@/components/PageNavigation";
import { useLanguage } from "@/contexts/LanguageContext";
import { LanguageSelector } from "@/components/LanguageSelector";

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
}

const mockCourses: Course[] = [
  {
    id: 1,
    title: "Mindfulness ve İç Huzur",
    description: "Günlük yaşamda mindfulness tekniklerini öğrenin ve iç huzurunuzu bulun",
    instructor: "Dr. Ayşe Kaya",
    duration: "8 hafta",
    level: "Başlangıç",
    rating: 4.8,
    studentsCount: 1250,
    price: 299,
    image: "/api/placeholder/400/250",
    category: "Kişisel Gelişim",
    tags: ["Mindfulness", "Meditasyon", "Stres Yönetimi"]
  },
  {
    id: 2,
    title: "Astroloji Temelleri",
    description: "Yıldızların dilini öğrenin ve kendi natal haritanızı yorumlayın",
    instructor: "Mehmet Öztürk",
    duration: "12 hafta",
    level: "Başlangıç",
    rating: 4.6,
    studentsCount: 890,
    price: 449,
    image: "/api/placeholder/400/250",
    category: "Astroloji",
    tags: ["Natal Harita", "Burçlar", "Gezegenler"]
  },
  {
    id: 3,
    title: "Enerji Şifa Teknikleri",
    description: "Reiki ve enerji şifa yöntemlerini pratik uygulamalarla öğrenin",
    instructor: "Zehra Demir",
    duration: "6 hafta",
    level: "Orta",
    rating: 4.9,
    studentsCount: 567,
    price: 199,
    image: "/api/placeholder/400/250",
    category: "Enerji Şifası",
    tags: ["Reiki", "Çakra", "Enerji Temizliği"]
  },
  {
    id: 4,
    title: "Numeroloji Analizi",
    description: "Sayıların gizli anlamlarını keşfedin ve kişisel sayı analizinizi yapın",
    instructor: "Ali Özkan",
    duration: "4 hafta",
    level: "Başlangıç",
    rating: 4.7,
    studentsCount: 432,
    price: 179,
    image: "/api/placeholder/400/250",
    category: "Numeroloji",
    tags: ["Yaşam Sayısı", "Kader Sayısı", "Analiz"]
  },
  {
    id: 5,
    title: "Nefes Teknikleri ve Pranayama",
    description: "Doğru nefes alma teknikleri ile bedeninizi ve zihninizi güçlendirin",
    instructor: "Fatma Yılmaz",
    duration: "5 hafta",
    level: "Başlangıç",
    rating: 4.8,
    studentsCount: 723,
    price: 149,
    image: "/api/placeholder/400/250",
    category: "Nefes Teknikleri",
    tags: ["Pranayama", "Nefes", "Yoga"]
  },
  {
    id: 6,
    title: "Kristal Şifa ve Taş Terapisi",
    description: "Kristallerin şifa gücünü öğrenin ve günlük yaşamınızda kullanın",
    instructor: "Selin Acar",
    duration: "7 hafta",
    level: "Orta",
    rating: 4.5,
    studentsCount: 345,
    price: 229,
    image: "/api/placeholder/400/250",
    category: "Kristal Şifa",
    tags: ["Kristal", "Taş Terapisi", "Şifa"]
  }
];

const categories = ["Tümü", "Kişisel Gelişim", "Astroloji", "Enerji Şifası", "Numeroloji", "Nefes Teknikleri", "Kristal Şifa"];
const levels = ["Tümü", "Başlangıç", "Orta", "İleri"];

export default function Courses() {
  const { selectedLanguage } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tümü");
  const [selectedLevel, setSelectedLevel] = useState("Tümü");
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);

  const filteredCourses = mockCourses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.instructor.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "Tümü" || course.category === selectedCategory;
    const matchesLevel = selectedLevel === "Tümü" || course.level === selectedLevel;
    
    return matchesSearch && matchesCategory && matchesLevel;
  });

  const CourseCard = ({ course }: { course: Course }) => (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 overflow-hidden">
      <div className="relative">
        <img 
          src={course.image} 
          alt={course.title}
          className="w-full h-48 object-cover"
        />
        <div className="absolute top-4 right-4 bg-white px-2 py-1 rounded-full text-sm font-semibold text-blue-600">
          ₺{course.price}
        </div>
      </div>
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-blue-600 font-medium">{course.category}</span>
          <span className="text-sm text-slate-500">{course.level}</span>
        </div>
        
        <h3 className="text-xl font-bold text-slate-900 mb-2">{course.title}</h3>
        <p className="text-slate-600 mb-4 line-clamp-2">{course.description}</p>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-1">
            <Star className="w-4 h-4 text-yellow-400 fill-current" />
            <span className="text-sm font-medium">{course.rating}</span>
            <span className="text-sm text-slate-500">({course.studentsCount} öğrenci)</span>
          </div>
          <div className="flex items-center text-slate-500">
            <Clock className="w-4 h-4 mr-1" />
            <span className="text-sm">{course.duration}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-slate-600">Eğitmen: {course.instructor}</span>
        </div>
        
        <div className="flex flex-wrap gap-1 mb-4">
          {course.tags.map(tag => (
            <span key={tag} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
              {tag}
            </span>
          ))}
        </div>
        
        <Link
          to={`/courses/${course.id}`}
          className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center"
        >
          <Play className="w-4 h-4 mr-2" />
          Kursu İncele
        </Link>
      </div>
    </div>
  );

  const CourseListItem = ({ course }: { course: Course }) => (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 overflow-hidden">
      <div className="flex">
        <img 
          src={course.image} 
          alt={course.title}
          className="w-48 h-32 object-cover"
        />
        <div className="flex-1 p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-4 mb-2">
                <span className="text-sm text-blue-600 font-medium">{course.category}</span>
                <span className="text-sm text-slate-500">{course.level}</span>
                <div className="flex items-center space-x-1">
                  <Star className="w-4 h-4 text-yellow-400 fill-current" />
                  <span className="text-sm font-medium">{course.rating}</span>
                </div>
              </div>
              
              <h3 className="text-xl font-bold text-slate-900 mb-2">{course.title}</h3>
              <p className="text-slate-600 mb-3">{course.description}</p>
              
              <div className="flex items-center space-x-4 text-sm text-slate-500">
                <span>Eğitmen: {course.instructor}</span>
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  {course.duration}
                </div>
                <div className="flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  {course.studentsCount} öğrenci
                </div>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-600 mb-2">₺{course.price}</div>
              <Link
                to={`/courses/${course.id}`}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-200 inline-flex items-center"
              >
                <Play className="w-4 h-4 mr-2" />
                İncele
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Tasavvuf sözleri koleksiyonu
  const sufiQuotes = [
    "İlim tahsili beşikten mezara kadardır; öğrenmeye devam eden ruh asla yaşlanmaz.",
    "Her kurs, kalbin yeni bir kapısını açar; bilgi ile hikmet buluştuğunda nur doğar.",
    "Öğretmen, öğrencinin içindeki ışığı yakar; asıl bilgi zaten ruhta mevcuttur.",
    "Sabır ile öğrenilen her bilgi, kalbin hazinesine eklenen değerli bir cevherdir.",
    "Hakiki ilim, kişiyi tevazuya götürür; bilgi arttıkça acz daha çok anlaşılır."
  ];

  // Rastgele tasavvuf sözü seçimi
  const [selectedQuote] = useState(() => {
    return sufiQuotes[Math.floor(Math.random() * sufiQuotes.length)];
  });

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Netflix-Style Hero Section */}
      <div className="relative h-[70vh] overflow-hidden">
        <div 
          className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent z-10"
          style={{
            backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.5) 50%, rgba(0,0,0,0.2) 100%)'
          }}
        />
        <img 
          src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&h=1080"
          alt="Kurslar"
          className="absolute inset-0 w-full h-full object-cover"
        />
        
        {/* Hero Content */}
        <div className="relative z-20 flex items-center h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Kurslar
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 mb-8 leading-relaxed">
              Kişisel gelişim ve farkındalık yolculuğunuzda size rehberlik edecek uzman eğitmenlerden öğrenin
            </p>
            
            {/* Tasavvuf Sözü */}
            <div className="mb-8 p-4 bg-black/40 backdrop-blur-sm rounded-lg border-l-4 border-red-600">
              <p className="text-yellow-400 italic text-lg font-medium">
                "{selectedQuote}"
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                className="bg-white text-black hover:bg-gray-200 font-semibold text-lg px-8 py-3 h-auto"
              >
                <Play className="w-6 h-6 mr-3" />
                Kurslara Başla
              </Button>
              
              <Button 
                size="lg" 
                variant="outline" 
                className="border-2 border-gray-400 text-white hover:bg-white hover:text-black font-semibold text-lg px-8 py-3 h-auto bg-transparent"
              >
                <BookOpen className="w-6 h-6 mr-3" />
                Daha Fazla Bilgi
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-gray-900 border-b border-gray-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            {/* Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="Kurs ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-gray-800 border-gray-700 text-white placeholder-gray-400 focus:border-red-600"
              />
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                    selectedCategory === category
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-2 bg-gray-800 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'grid' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'list' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Results Count */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            {filteredCourses.length} kurs bulundu
          </h2>
          <p className="text-gray-400">
            {selectedCategory !== 'Tümü' && `${selectedCategory} kategorisinde `}
            {searchTerm && `"${searchTerm}" araması için `}
            sonuçlar
          </p>
        </div>

        {/* NEFES21-Style Course Grid */}
        <div className={viewMode === 'grid' 
          ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4" 
          : "space-y-6"
        }>
          {filteredCourses.map((course) => (
            viewMode === 'grid' ? (
              <Nefes21CourseCard key={course.id} course={course} />
            ) : (
              <Nefes21CourseListItem key={course.id} course={course} />
            )
          ))}
        </div>

        {filteredCourses.length === 0 && (
          <div className="text-center py-20">
            <BookOpen className="w-20 h-20 text-gray-600 mx-auto mb-6" />
            <h3 className="text-2xl font-bold text-white mb-4">Kurs bulunamadı</h3>
            <p className="text-gray-400 mb-8">
              Arama kriterlerinizi değiştirerek tekrar deneyin
            </p>
            <Button 
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('Tümü');
                setSelectedLevel('Tümü');
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Filtreleri Temizle
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// NEFES21-Style Course Card Component
const Nefes21CourseCard = ({ course }: { course: Course }) => {
  // SEO uyumlu slug oluştur
  const courseSlug = course.title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .trim();
    
  return (
    <Link to={`/course/${courseSlug}`} className="group cursor-pointer">
    <div className="relative rounded-lg overflow-hidden bg-gray-900 transition-transform duration-300 group-hover:scale-105 group-hover:z-10">
      <div className="aspect-video relative">
        <img 
          src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&h=600"
          alt={course.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
        
        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <Play className="w-12 h-12 text-white" />
        </div>
        
        {/* Course Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="flex items-center justify-between mb-2">
            <Badge className="bg-red-600 text-white text-xs">
              {course.category}
            </Badge>
            <div className="flex items-center text-yellow-400">
              <Star className="w-3 h-3 fill-current mr-1" />
              <span className="text-xs font-medium">{course.rating}</span>
            </div>
          </div>
          
          <h3 className="text-white font-bold text-sm mb-1 line-clamp-2">
            {course.title}
          </h3>
          
          <div className="flex items-center justify-between text-xs text-gray-300">
            <span>{course.duration}</span>
            <span>₺{course.price}</span>
          </div>
        </div>
      </div>
      
      {/* Hidden Detailed Info (shows on hover) */}
      <div className="absolute top-full left-0 right-0 bg-gray-800 p-4 shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:translate-y-0 translate-y-2 z-20">
        <p className="text-gray-300 text-sm mb-3 line-clamp-3">
          {course.description}
        </p>
        
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-gray-400">Eğitmen: {course.instructor}</span>
          <div className="flex items-center text-gray-400">
            <Users className="w-3 h-3 mr-1" />
            <span className="text-xs">{course.studentsCount}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            <button className="p-1 bg-gray-700 rounded-full hover:bg-gray-600">
              <Heart className="w-3 h-3" />
            </button>
            <button className="p-1 bg-gray-700 rounded-full hover:bg-gray-600">
              <Plus className="w-3 h-3" />
            </button>
            <button className="p-1 bg-gray-700 rounded-full hover:bg-gray-600">
              <Share2 className="w-3 h-3" />
            </button>
          </div>
          
          <Badge variant="outline" className="text-xs border-gray-600 text-gray-300">
            {course.level}
          </Badge>
        </div>
      </div>
    </div>
  </Link>
);

// NEFES21-Style List Item Component
const Nefes21CourseListItem = ({ course }: { course: Course }) => {
  // SEO uyumlu slug oluştur
  const courseSlug = course.title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .trim();
    
  return (
    <Link to={`/course/${courseSlug}`} className="block group">
    <div className="flex bg-gray-900 rounded-lg overflow-hidden hover:bg-gray-800 transition-colors duration-200">
      <div className="w-80 h-48 flex-shrink-0">
        <img 
          src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&h=300"
          alt={course.title}
          className="w-full h-full object-cover"
        />
      </div>
      
      <div className="flex-1 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <Badge className="bg-red-600 text-white">
              {course.category}
            </Badge>
            <div className="flex items-center text-yellow-400">
              <Star className="w-4 h-4 fill-current mr-1" />
              <span className="font-medium">{course.rating}</span>
              <span className="text-gray-400 ml-2">({course.studentsCount} öğrenci)</span>
            </div>
          </div>
          
          <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-red-400 transition-colors">
            {course.title}
          </h3>
          
          <p className="text-gray-300 mb-4 line-clamp-2">
            {course.description}
          </p>
          
          <div className="flex items-center gap-6 text-sm text-gray-400 mb-4">
            <span>Eğitmen: {course.instructor}</span>
            <div className="flex items-center">
              <Clock className="w-4 h-4 mr-1" />
              {course.duration}
            </div>
            <Badge variant="outline" className="border-gray-600 text-gray-300">
              {course.level}
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <Button size="sm" className="bg-white text-black hover:bg-gray-200">
              <Play className="w-4 h-4 mr-2" />
              Kursu İncele
            </Button>
            <button className="p-2 bg-gray-800 rounded-full hover:bg-gray-700">
              <Heart className="w-4 h-4" />
            </button>
            <button className="p-2 bg-gray-800 rounded-full hover:bg-gray-700">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          
          <div className="text-2xl font-bold text-white">
            ₺{course.price}
          </div>
        </div>
      </div>
    </div>
  </Link>
  );
};