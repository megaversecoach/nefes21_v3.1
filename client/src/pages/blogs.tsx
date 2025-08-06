import { useState, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, User, Calendar, Eye, Heart, Clock, BookOpen, Brain, Building2, Smartphone, Sprout, BarChart3, Shield, Users, GraduationCap, TrendingUp, ArrowLeft, Home, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageSelector } from '@/components/LanguageSelector';
import { FontSizeControls } from '@/components/FontSizeControls';

// Blog kategorileri - kısa ve ekrana sığacak şekilde
const blogCategories = [
  {
    id: 'all',
    name: 'Tümü',
    icon: BookOpen,
    color: 'bg-gradient-to-r from-red-600 to-red-800',
    description: 'Tüm blog yazıları'
  },
  {
    id: 'mental-strength',
    name: 'Zihinsel Güç',
    icon: Brain,
    color: 'bg-gradient-to-r from-purple-600 to-purple-800',
    description: 'Stres yönetimi, meditasyon, farkındalık',
    subcategories: [
      'Stres Yönetimi',
      'Meditasyon',
      'Uyku Kalitesi',
      'İçsel Gelişim',
      'AI Farkındalık',
      'Duygusal Denge'
    ]
  },
  {
    id: 'corporate-awareness',
    name: 'Kurumsal',
    icon: Building2,
    color: 'bg-gradient-to-r from-blue-600 to-blue-800',
    description: 'İş yerinde farkındalık, çalışan gelişimi',
    subcategories: [
      'Çalışan Gelişimi',
      'İş Farkındalığı',
      'Çalışan Bağlılığı',
      'Kurumsal Kültür',
      'Duygusal Zeka',
      'Modern Gelişim'
    ]
  },
  {
    id: 'digital-awareness',
    name: 'Hikayeler',
    icon: BookOpen,
    color: 'bg-gradient-to-r from-cyan-600 to-cyan-800',
    description: 'İlham verici hikayeler ve yaşam öyküleri',
    subcategories: [
      'Dönüşüm Hikayeleri',
      'Yaşam Deneyimleri',
      'İlham Verici Öyküler',
      'Kişisel Yolculuklar',
      'Başarı Hikayeleri',
      'Hayat Dersleri'
    ]
  },
  {
    id: 'personal-development',
    name: 'Kişisel Gelişim',
    icon: Sprout,
    color: 'bg-gradient-to-r from-green-600 to-green-800',
    description: 'Beden-zihin bağlantısı, kişiye özel planlar',
    subcategories: [
      'Farkındalık Tarama',
      'Beden-Zihin',
      'Beslenme Bilinci',
      'Kişiye Özel Plan',
      'Bilimsel Gelişim',
      'Holistik Yaşam Yaklaşımları'
    ]
  },
  {
    id: 'data-analytics',
    name: 'Meditasyon',
    icon: Brain,
    color: 'bg-gradient-to-r from-orange-600 to-orange-800',
    description: 'Meditasyon teknikleri ve zihinsel sakinlik',
    subcategories: [
      'Nefes Meditasyonu',
      'Farkındalık Meditasyonu',
      'Vücut Taraması',
      'Yürüyüş Meditasyonu',
      'Mantra Meditasyonu',
      'Sessizlik Pratikleri'
    ]
  },

  {
    id: 'user-experiences',
    name: 'Deneyimler',
    icon: Users,
    color: 'bg-gradient-to-r from-pink-600 to-pink-800',
    description: 'Kullanıcı hikayeleri ve başarı öyküleri',
    subcategories: [
      'Dönüşüm Hikayeleri',
      'Platform Değerlendirme',
      'Rehberlik Deneyimi',
      'Kurumsal Örnekler',
      'Başarı Hikayeleri',
      'Geri Bildirimler'
    ]
  },
  {
    id: 'education-tools',
    name: 'Eğitim Araçları',
    icon: GraduationCap,
    color: 'bg-gradient-to-r from-yellow-600 to-yellow-800',
    description: 'Eğitim metodları ve interaktif öğrenme',
    subcategories: [
      'İnteraktif Eğitim',
      'Etkinlik Yönetimi',
      'Katılımcı Etkileşim',
      'Eğitim Teknolojileri',
      'Öğrenme Tasarımı',
      'Dijital Platformlar'
    ]
  }
];

// Sahte içerikler kaldırıldı - sadece gerçek content_articles tablosundan veri kullanılıyor

export default function BlogsPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const { selectedLanguage } = useLanguage();

  // Kişisel gelişim ile ilgili gerçek görseller - her yükleme farklı
  const personalDevelopmentImages = [
    "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=1200&h=600&fit=crop",
    "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=600&fit=crop",
    "https://images.unsplash.com/photo-1447452001602-7090c7ab2db3?w=1200&h=600&fit=crop",
    "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1200&h=600&fit=crop",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1200&h=600&fit=crop",
    "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=1200&h=600&fit=crop",
    "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=1200&h=600&fit=crop",
    "https://images.unsplash.com/photo-1529693662653-9d480530a697?w=1200&h=600&fit=crop"
  ];

  // Her sayfa yüklemesinde rastgele görsel seç
  const [heroImage] = useState(() => 
    personalDevelopmentImages[Math.floor(Math.random() * personalDevelopmentImages.length)]
  );

  // Veritabanından gerçek kategorileri getir
  const { data: categoriesResponse } = useQuery({
    queryKey: ['/api/admin/blog-categories'],
    queryFn: async () => {
      const response = await fetch('/api/admin/blog-categories');
      if (!response.ok) throw new Error('Kategoriler yüklenemedi');
      return response.json();
    }
  });

  // Veritabanından alt kategorileri getir
  const { data: subcategoriesResponse } = useQuery({
    queryKey: ['/api/admin/blog-subcategories', selectedCategory],
    queryFn: async () => {
      if (selectedCategory === 'all') return { data: [] };
      
      // Seçili kategoriye ait kategori ID'sini bul
      const dbCategories = categoriesResponse?.data || [];
      const selectedDbCategory = dbCategories.find((cat: any) => cat.slug === selectedCategory);
      if (!selectedDbCategory) return { data: [] };
      
      const response = await fetch(`/api/admin/blog-categories/${selectedDbCategory.id}/subcategories`);
      if (!response.ok) throw new Error('Alt kategoriler yüklenemedi');
      return response.json();
    },
    enabled: !!categoriesResponse?.data
  });

  // Blog verileri için API çağrısı - gerçek content_articles tablosundan
  const { data: blogsResponse, isLoading } = useQuery({
    queryKey: ['/api/blogs', selectedCategory, searchTerm, selectedSubcategory, selectedLanguage.name],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (selectedSubcategory) params.append('subcategory', selectedSubcategory);
      if (searchTerm) params.append('search', searchTerm);
      // Language filtering: Use 'tr' for Turkish to match database format  
      if (selectedLanguage.code === 'tr') {
        params.append('language', 'tr');
      } else {
        params.append('language', selectedLanguage.name);
      }
      
      const response = await fetch(`/api/blogs?${params.toString()}`);
      if (!response.ok) throw new Error('Blog yazıları yüklenemedi');
      return response.json();
    }
  });

  const blogs = blogsResponse?.data || [];
  const dbCategories = categoriesResponse?.data || [];
  const dbSubcategories = subcategoriesResponse?.data || [];

  // Filtrelenmiş bloglar
  const filteredBlogs = blogs.filter((blog: any) => {
    const matchesCategory = selectedCategory === 'all' || blog.category === selectedCategory;
    const matchesSearch = blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (blog.excerpt && blog.excerpt.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesSubcategory = !selectedSubcategory || blog.subcategory === selectedSubcategory;
    
    return matchesCategory && matchesSearch && matchesSubcategory;
  });

  // Öne çıkan bloglar
  const featuredBlogs = blogs.filter((blog: any) => blog.featured).slice(0, 3);
  
  // Seçili kategori bilgisi - hem static hem de dinamik kategorilerden
  const currentCategory = blogCategories.find(cat => cat.id === selectedCategory);
  const currentDbCategory = dbCategories.find((cat: any) => cat.slug === selectedCategory);
  
  // Dinamik kategoriler varsa onları kullan, yoksa static kategorileri kullan
  const displayCategories = dbCategories.length > 0 ? dbCategories : blogCategories;
  const displaySubcategories = dbSubcategories.length > 0 ? 
    dbSubcategories.map((sub: any) => sub.name) : 
    (currentCategory?.subcategories || []);
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Navigation Header */}
      <div className="bg-gray-900 border-b border-gray-800">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            {/* Sol taraf - Ana Sayfa butonu */}
            <div className="flex-shrink-0">
              <Button
                variant="ghost"
                onClick={() => navigate('/')}
                className="text-white hover:bg-gray-800 hover:text-red-400 px-2 sm:px-3 py-1 sm:py-2"
              >
                <Home className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Ana Sayfa</span>
              </Button>
            </div>
            
            {/* Sağ taraf - Font kontrolü, dil bilgisi ve seçici */}
            <div className="flex items-center gap-1 sm:gap-3 min-w-0">
              {/* Font Size Controls */}
              <FontSizeControls variant="compact" className="mr-1 sm:mr-2" />
              {/* Dil bilgisi - mobilde gizli */}
              <span className="hidden md:inline text-xs sm:text-sm text-gray-400 truncate">
                {selectedLanguage.flag} {selectedLanguage.nativeName} içerikler
              </span>
              {/* Sadece flag mobilde */}
              <span className="md:hidden text-sm text-gray-400">
                {selectedLanguage.flag}
              </span>
              <div className="flex-shrink-0">
                <LanguageSelector variant="compact" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div 
        className="relative h-[25vh] sm:h-[20vh] bg-gradient-to-r from-red-900/50 to-black flex items-center bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(127, 29, 29, 0.8), rgba(0, 0, 0, 0.8)), url('${heroImage}')`
        }}
      >
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="max-w-4xl">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4 leading-tight">
              İlham Verici <span className="text-red-500">Blog Yazıları</span>
            </h1>
            <p className="text-sm sm:text-base lg:text-lg text-gray-200 mb-4 sm:mb-6 leading-relaxed">
              Üç uzman yazarımızın faydalı Türkçe yazıları. Kişisel gelişim, farkındalık ve 
              yaşam deneyimleri konularında derinlemesine içerikler.
            </p>
            <div className="flex flex-wrap gap-2 sm:gap-4">
              <div className="flex items-center gap-1 sm:gap-2 text-gray-200 text-xs sm:text-sm">
                <BookOpen className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>{blogs.length} Faydalı Yazı</span>
              </div>
              <div className="flex items-center gap-1 sm:gap-2 text-gray-200 text-xs sm:text-sm">
                <User className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>3 Uzman Yazar</span>
              </div>
              <div className="flex items-center gap-1 sm:gap-2 text-gray-200 text-xs sm:text-sm">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>Güncel İçerikler</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Arama ve Filtreler */}
      <div className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col gap-4 sm:gap-6">
            {/* Arama */}
            <div className="w-full">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 sm:h-5 sm:w-5" />
                <Input
                  placeholder="Blog yazılarında ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-800 border-gray-700 text-white h-10 sm:h-12 text-sm sm:text-base"
                />
              </div>
            </div>

            {/* Kategori Filtreleri */}
            <div className="flex gap-1 sm:gap-2 overflow-x-auto scrollbar-hide pb-2 -mx-2 sm:-mx-4 px-2 sm:px-4">
              {/* Tümü Butonu */}
              <Button
                variant={selectedCategory === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSubcategory('');
                }}
                className={`flex items-center gap-1 whitespace-nowrap px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-all duration-200 min-w-fit flex-shrink-0 ${
                  selectedCategory === 'all' 
                    ? 'bg-white text-black hover:bg-gray-100 border-white shadow-lg' 
                    : 'bg-black border-2 border-white text-white hover:bg-white hover:text-black'
                }`}
              >
                <Tag className="h-3 w-3" />
                <span>Tümü</span>
              </Button>
              
              {/* Dinamik kategoriler */}
              {displayCategories.map((category: any) => {
                // Icon mapping - static kategorilerden ikon al ya da varsayılan
                const staticCategory = blogCategories.find(c => c.id === category.slug || c.name === category.name);
                const IconComponent = staticCategory?.icon || Tag;
                const categoryId = category.slug || category.id;
                
                return (
                  <Button
                    key={categoryId}
                    variant={selectedCategory === categoryId ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      setSelectedCategory(categoryId);
                      setSelectedSubcategory('');
                    }}
                    className={`flex items-center gap-1 whitespace-nowrap px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-all duration-200 min-w-fit flex-shrink-0 ${
                      selectedCategory === categoryId 
                        ? 'bg-white text-black hover:bg-gray-100 border-white shadow-lg' 
                        : 'bg-black border-2 border-white text-white hover:bg-white hover:text-black'
                    }`}
                  >
                    <IconComponent className="h-3 w-3" />
                    <span className="truncate max-w-[60px] sm:max-w-none">{category.name}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Alt Kategori Filtreleri */}
          {selectedCategory !== 'all' && displaySubcategories.length > 0 && (
            <div className="flex gap-1 sm:gap-2 overflow-x-auto scrollbar-hide pb-2 -mx-2 sm:-mx-4 px-2 sm:px-4 mt-2">
              <Button
                variant={!selectedSubcategory ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedSubcategory('')}
                className={`px-2 sm:px-3 py-1 text-xs font-medium transition-all duration-200 whitespace-nowrap min-w-fit flex-shrink-0 ${!selectedSubcategory ? 'bg-gray-200 text-black hover:bg-white border-gray-200' : 'bg-black border border-gray-400 text-gray-300 hover:bg-gray-200 hover:text-black'}`}
              >
                Tümü
              </Button>
              {displaySubcategories.map((subcategory: string) => (
                <Button
                  key={subcategory}
                  variant={selectedSubcategory === subcategory ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedSubcategory(subcategory)}
                  className={`whitespace-nowrap px-2 sm:px-3 py-1 text-xs font-medium transition-all duration-200 min-w-fit flex-shrink-0 ${
                    selectedSubcategory === subcategory 
                      ? 'bg-gray-200 text-black hover:bg-white border-gray-200' 
                      : 'bg-black border border-gray-400 text-gray-300 hover:bg-gray-200 hover:text-black'
                  }`}
                >
                  <span className="truncate max-w-[80px] sm:max-w-none">{subcategory}</span>
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ana İçerik */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-8 lg:py-12">
        {/* Öne Çıkan Yazılar */}
        {selectedCategory === 'all' && !searchTerm && (
          <div className="mb-8 sm:mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 lg:mb-8">Öne Çıkan Yazılar</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
              {featuredBlogs.map((blog: any) => (
                <Link key={blog.id} href={`/blog/${blog.slug}`} target="_blank">
                  <Card className="bg-gray-900 border-gray-700 group hover:border-gray-600 transition-all duration-300 overflow-hidden cursor-pointer">
                    <div className="relative">
                      {blog.coverImage ? (
                        <img 
                          src={blog.coverImage} 
                          alt={blog.title}
                          className="aspect-video w-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            // Fallback to gradient background if image fails to load
                            const target = e.currentTarget as HTMLImageElement;
                            const fallback = target.nextElementSibling as HTMLElement;
                            target.style.display = 'none';
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className="aspect-video bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center" 
                        style={{ display: blog.coverImage ? 'none' : 'flex' }}
                      >
                        <BookOpen className="h-12 w-12 text-gray-600" />
                      </div>
                      <div className="absolute top-4 left-4">
                        <Badge className="bg-red-600 text-white">Öne Çıkan</Badge>
                      </div>
                    </div>
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center gap-2 mb-2 sm:mb-3">
                        <Badge variant="outline" className="border-gray-600 text-gray-300 text-xs">
                          {blogCategories.find(cat => cat.id === blog.category)?.name}
                        </Badge>
                      </div>
                      <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3 text-white group-hover:text-red-400 transition-colors leading-tight">
                        {blog.title}
                      </h3>
                      <p className="text-gray-400 mb-3 sm:mb-4 line-clamp-2 text-sm sm:text-base">{blog.excerpt}</p>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 text-xs sm:text-sm text-gray-400">
                        <div className="flex items-center gap-3 sm:gap-4">
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3 sm:h-4 sm:w-4" />
                            <span className="truncate">{blog.author}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                            {blog.readTime}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3">
                          <span className="flex items-center gap-1">
                            <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                            {blog.views.toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <Heart className="h-3 w-3 sm:h-4 sm:w-4" />
                            {blog.likes}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Konu Başlıkları Bölümü */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold mb-8">📖 Blog Konu Başlıkları (Duygular Odaklı Yeni Versiyon)</h2>
          
          <div className="space-y-8">
            {/* Zihin ve Duyguların Dansı */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-2xl font-bold text-red-400 mb-4 flex items-center gap-2">
                🔹 Zihin ve Duyguların Dansı
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Link href="/blog-topic/Hayatını%20Şekillendiren%20Sessiz%20Güç">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🧠</span> Hayatını Şekillendiren Sessiz Güç: Düşüncelerinle Barışmak
                  </div>
                </Link>
                <Link href="/blog-topic/Kalbine%20Sığmayan%20Duygularla">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>😔</span> Kalbine Sığmayan Duygularla Nasıl Şefkatle Kucaklaşılır?
                  </div>
                </Link>
                <Link href="/blog-topic/Zihinsel%20Karmaşayı%20Hafifletmenin">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🌀</span> Zihinsel Karmaşayı Hafifletmenin Kalpten Gelen Yolları
                  </div>
                </Link>
                <Link href="/blog-topic/İçindeki%20Ses">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>💭</span> İçindeki Ses Sana Nasıl Hitap Ediyor? Kendinle Şefkatli Diyalog
                  </div>
                </Link>
                <Link href="/blog-topic/Duygusal%20Kalıpları%20Şifalandırmak">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🧩</span> Köklerden Gelen Duygusal Kalıpları Şifalandırmak Mümkün mü?
                  </div>
                </Link>
              </div>
            </div>

            {/* Farkındalık ve Ruhsal Derinlik */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-2xl font-bold text-red-400 mb-4 flex items-center gap-2">
                🔹 Farkındalık ve Ruhsal Derinlik
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Link href="/blog-topic/Nefesle%20Kalbine%20Yolculuk">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🧘</span> Nefesle Kalbine Yolculuk: Şimdi'de Olmanın Hafifliği
                  </div>
                </Link>
                <Link href="/blog-topic/Zamanı%20Bırakmak">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>⏳</span> Zamanı Bırakmak: Geçmişin Yükünü Kalbinden İndirmek
                  </div>
                </Link>
                <Link href="/blog-topic/Doğanın%20Kalbinde">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🌿</span> Doğanın Kalbinde Kendini Dinlemek
                  </div>
                </Link>
                <Link href="/blog-topic/Ruhunu%20Saran%20Tınılar">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🎧</span> Ruhunu Saran Tınılar: Meditasyon Müziği ile Derinleşmek
                  </div>
                </Link>
                <Link href="/blog-topic/Yeni%20Bir%20Güne%20Uyanırken">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🔔</span> Yeni Bir Güne Uyanırken Ruhunla Buluşmak
                  </div>
                </Link>
              </div>
            </div>

            {/* Beden, Zihin ve Ruhun Ahengi */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-2xl font-bold text-red-400 mb-4 flex items-center gap-2">
                🔹 Beden, Zihin ve Ruhun Ahengi
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Link href="/blog-topic/Enerji%20Merkezlerin">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🧬</span> Enerji Merkezlerin Ne Anlatıyor? Ruhsal Denge İçin Pratikler
                  </div>
                </Link>
                <Link href="/blog-topic/Gecenin%20Şifasında">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🌙</span> Gecenin Şifasında Kaybolmak: Ruhun Dinlendiği Ritüeller
                  </div>
                </Link>
                <Link href="/blog-topic/Her%20Adımda%20İç%20Sesinle">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🚶‍♀️</span> Her Adımda İç Sesinle Buluşmak
                  </div>
                </Link>
                <Link href="/blog-topic/Derin%20Nefeslerle">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🫁</span> Derin Nefeslerle Duygularını Serbest Bırakmak
                  </div>
                </Link>
                <Link href="/blog-topic/Sessizlikle%20Dolu%20Bir%20Gün">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🍃</span> Sessizlikle Dolu Bir Gün: Ruhuna Alan Açmak
                  </div>
                </Link>
              </div>
            </div>

            {/* İlişkilerde Farkındalık ve Duygusal Zeka */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-2xl font-bold text-red-400 mb-4 flex items-center gap-2">
                🔹 İlişkilerde Farkındalık ve Duygusal Zeka
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Link href="/blog-topic/Hayır%20Diyebilmek">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>❤️</span> Hayır Diyebilmek: Kalbine Sadık Kalmanın Gücü
                  </div>
                </Link>
                <Link href="/blog-topic/Başkasını%20Anlamadan%20Önce">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🫂</span> Başkasını Anlamadan Önce Kendini Anlamak: Gerçek Empati
                  </div>
                </Link>
                <Link href="/blog-topic/İçindekileri%20Kelimelere">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>💬</span> İçindekileri Kelimelere Dökmek: Duygusal Dürüstlük
                  </div>
                </Link>
                <Link href="/blog-topic/Kendini%20Başkasında%20Görmek">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🪞</span> Kendini Başkasında Görmek: Aynalama ile Derin Bağlar Kurmak
                  </div>
                </Link>
                <Link href="/blog-topic/Aynı%20Döngüleri">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🔄</span> Aynı Döngüleri Neden Yaşıyorum? İlişkisel Kalıpları Dönüştürmek
                  </div>
                </Link>
              </div>
            </div>

            {/* Yaşamın Anlamı ve Ruhsal Keşif */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-2xl font-bold text-red-400 mb-4 flex items-center gap-2">
                🔹 Yaşamın Anlamı ve Ruhsal Keşif
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Link href="/blog-topic/Ben%20Kimim%2C%20Neden%20Buradayım">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>✨</span> "Ben Kimim, Neden Buradayım?" Derin Sorgulamalar
                  </div>
                </Link>
                <Link href="/blog-topic/Evrensel%20Dengeyle%20Uyumlanmak">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🌌</span> Evrensel Dengeyle Uyumlanmak: Ruhunla Barış İçinde Yaşamak
                  </div>
                </Link>
                <Link href="/blog-topic/Hayat%20Yolculuğunda">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🛤</span> Hayat Yolculuğunda Kalbine Kulak Ver
                  </div>
                </Link>
                <Link href="/blog-topic/Dış%20Dünyadan%20İçsel%20Gerçekliğe">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🔍</span> Dış Dünyadan İçsel Gerçekliğe: Varlık Bilinci ile Yaşamak
                  </div>
                </Link>
                <Link href="/blog-topic/Hedeflerinin%20Arkasındaki">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🎯</span> Hedeflerinin Arkasındaki Duygusal Motiveyi Keşfet
                  </div>
                </Link>
              </div>
            </div>

            {/* Yeni Nesil Farkındalık Araçları */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-2xl font-bold text-red-400 mb-4 flex items-center gap-2">
                🔹 Yeni Nesil Farkındalık Araçları
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Link href="/blog-topic/Yapay%20Zeka%20ile%20Kişisel%20Gelişim">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🤖</span> Yapay Zeka ile Kişisel Gelişimde Fayda Sağlamak Mümkün mü?
                  </div>
                </Link>
                <Link href="/blog-topic/Dijital%20Dünyada%20Kalbine">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>📱</span> Dijital Dünyada Kalbine Alan Açmak: Mindfulness Uygulamaları
                  </div>
                </Link>
                <Link href="/blog-topic/Kendini%20Tanımak%20mı%2C%20Etiketlemek%20mi">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🧩</span> Kendini Tanımak mı, Etiketlemek mi? Kişilik Testlerinin Psikolojisi
                  </div>
                </Link>
                <Link href="/blog-topic/Zihin%20Haritaları">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🧭</span> Zihin Haritaları ile İçsel Dönüşümü Adım Adım Planlamak
                  </div>
                </Link>
                <Link href="/blog-topic/Ruhsal%20Enerji%20Kaynaklarını">
                  <div className="text-gray-300 hover:text-white cursor-pointer transition-colors flex items-start gap-2">
                    <span>🔋</span> Ruhsal Enerji Kaynaklarını Günlük Hayatta Yeniden Canlandırmak
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Tüm Blog Yazıları */}
        <div>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold">
              {selectedCategory === 'all' ? 'Tüm Blog Yazıları' : currentCategory?.name}
            </h2>
            <div className="text-gray-400">
              {filteredBlogs.length} yazı bulundu
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="bg-gray-900 border-gray-700">
                  <div className="aspect-video bg-gray-800 animate-pulse" />
                  <CardContent className="p-6">
                    <div className="h-4 bg-gray-800 rounded animate-pulse mb-3" />
                    <div className="h-6 bg-gray-800 rounded animate-pulse mb-3" />
                    <div className="h-4 bg-gray-800 rounded animate-pulse mb-4" />
                    <div className="flex justify-between">
                      <div className="h-4 bg-gray-800 rounded animate-pulse w-1/3" />
                      <div className="h-4 bg-gray-800 rounded animate-pulse w-1/4" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredBlogs.length === 0 ? (
            <Card className="bg-gray-900 border-gray-700">
              <CardContent className="p-12 text-center">
                <BookOpen className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Henüz blog yazısı bulunamadı</h3>
                <p className="text-gray-400 mb-6">
                  {searchTerm 
                    ? `"${searchTerm}" araması için sonuç bulunamadı.` 
                    : 'Bu kategoride henüz blog yazısı bulunmuyor.'
                  }
                </p>
                <Button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory('all');
                    setSelectedSubcategory('');
                  }}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Tüm Yazıları Görüntüle
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredBlogs.map((blog: any) => (
                <Link key={blog.id} href={`/blog/${blog.slug}`}>
                  <Card className="bg-gray-900 border-gray-700 group hover:border-gray-600 transition-all duration-300 overflow-hidden cursor-pointer">
                    <div className="relative">
                      {blog.coverImage ? (
                        <img 
                          src={blog.coverImage} 
                          alt={blog.title}
                          className="aspect-video w-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            // Fallback to gradient background if image fails to load
                            const target = e.currentTarget as HTMLImageElement;
                            const fallback = target.nextElementSibling as HTMLElement;
                            target.style.display = 'none';
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className="aspect-video bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center" 
                        style={{ display: blog.coverImage ? 'none' : 'flex' }}
                      >
                        <BookOpen className="h-12 w-12 text-gray-600" />
                      </div>
                      {blog.featured && (
                        <div className="absolute top-4 left-4">
                          <Badge className="bg-red-600 text-white">Öne Çıkan</Badge>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <Badge variant="outline" className="border-gray-600 text-gray-300">
                          {blogCategories.find(cat => cat.id === blog.category)?.name}
                        </Badge>
                        {blog.subcategory && (
                          <Badge variant="outline" className="border-blue-600 text-blue-400 text-xs">
                            {blog.subcategory}
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-xl font-semibold mb-3 text-white group-hover:text-red-400 transition-colors">
                        {blog.title}
                      </h3>
                      <p className="text-gray-400 mb-4 line-clamp-2">{blog.excerpt}</p>
                      <div className="flex items-center justify-between text-sm text-gray-400">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            {blog.author}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {blog.readTime}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Eye className="h-4 w-4" />
                            {blog.views.toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <Heart className="h-4 w-4" />
                            {blog.likes}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}