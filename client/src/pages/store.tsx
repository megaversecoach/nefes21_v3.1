import { useState } from "react";
import { Link } from "wouter";
import { 
  Search,
  Star,
  ShoppingCart,
  ExternalLink,
  Globe,
  MapPin,
  BookOpen,
  Heart,
  Eye,
  TrendingUp,
  Award,
  ChevronRight,
  Filter,
  MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import PageNavigation from "@/components/PageNavigation";
import { useLanguage } from "@/contexts/LanguageContext";

interface StoreProduct {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  price: string;
  currency: string;
  internalLink?: string;
  externalLink?: string;
  turkeyPurchaseLink?: string;
  europePurchaseLink?: string;
  isActive: boolean;
  createdAt: string;
  isFeatured?: boolean;
  rating?: number;
  reviewCount?: number;
}

const mockBookData: StoreProduct[] = [
  {
    id: 1,
    title: "Yüreğiyle Konuşanlar",
    description: "Yüreğin dili samimiyettir. Kâinatın sırlı kapılarını açabilecek tek anahtar: Samimiyet... Bir farkındalığa uyanışın rehberi.",
    imageUrl: "https://grafpanel.kisiselgelisim.tv/upload_files/online-shop/yuregiyle-konusanlar-2021-09-23-431.jpg",
    category: "Kişisel Gelişim",
    price: "45",
    currency: "TL",
    turkeyPurchaseLink: "https://www.dr.com.tr/kitap/yuregiyle-konusanlar/bulent-gardiyanoglu/egitim-basvuru/kisisel-gelisim/urunno=0001940245001",
    isActive: true,
    createdAt: "2021-09-23",
    isFeatured: true,
    rating: 4.8,
    reviewCount: 125
  },
  {
    id: 2,
    title: "21 Günde Düşünce Detoksu",
    description: "Zihninizi toksik düşüncelerden arındırarak sizi daha özgür, daha huzurlu ve daha dengeli bir hayata davet ediyor.",
    imageUrl: "https://grafpanel.kisiselgelisim.tv/upload_files/online-shop/21-gunde-dusunce-detoksu-2025-05-10-689.jpg",
    category: "Zihinsel Gelişim",
    price: "35",
    currency: "TL",
    turkeyPurchaseLink: "https://www.idefix.com/kitap/21-gunde-dusunce-detoksu",
    isActive: true,
    createdAt: "2023-05-10",
    isFeatured: true,
    rating: 4.6,
    reviewCount: 89
  },
  {
    id: 3,
    title: "İçsel Yolculuk: Ruhun Rehberi",
    description: "Kendinizi keşfetme yolculuğunda size eşlik edecek praktik öneriler ve derin içgörüler. Ruhsal gelişiminizi destekleyen bir rehber.",
    imageUrl: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=600&fit=crop",
    category: "Kişisel Gelişim ve Farkındalık",
    price: "42",
    currency: "TL",
    turkeyPurchaseLink: "#",
    isActive: true,
    createdAt: "2023-08-15",
    rating: 4.9,
    reviewCount: 156
  },
  {
    id: 4,
    title: "Kuantum Şifa Teknikleri",
    description: "Modern bilim ve antik bilgeliğin buluştuğu noktada, kuantum alanın şifa gücünü keşfedin. Enerji şifasının sırları.",
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=600&fit=crop",
    category: "Kuantum",
    price: "55",
    currency: "TL",
    turkeyPurchaseLink: "#",
    isActive: true,
    createdAt: "2023-10-20",
    isFeatured: true,
    rating: 4.7,
    reviewCount: 73
  },
  {
    id: 5,
    title: "Aile İçi İletişim Sanatı",
    description: "Aile ilişkilerinde derin bağlar kurmak, çatışmaları çözmek ve sevgi dolu bir ortam yaratmak için pratik yöntemler.",
    imageUrl: "https://images.unsplash.com/photo-1511895426328-dc8714191300?w=400&h=600&fit=crop",
    category: "Aile İlişkileri",
    price: "38",
    currency: "TL",
    turkeyPurchaseLink: "#",
    isActive: true,
    createdAt: "2023-12-05",
    rating: 4.5,
    reviewCount: 94
  },
  {
    id: 6,
    title: "Numeroloji ile Kişilik Analizi",
    description: "Sayıların gizli dilini çözerek kendinizi ve sevdiklerinizi daha iyi anlayın. Doğum tarihindeki sırları keşfedin.",
    imageUrl: "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=400&h=600&fit=crop",
    category: "Kişisel Gelişim ve Farkındalık",
    price: "40",
    currency: "TL",
    turkeyPurchaseLink: "#",
    isActive: true,
    createdAt: "2024-01-15",
    rating: 4.8,
    reviewCount: 112
  }
];

export default function Store() {
  const { selectedLanguage } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const { isAuthenticated } = useAuth();

  const categories = ['Tümü', 'Kişisel Gelişim', 'Kişisel Gelişim ve Farkındalık', 'Kuantum', 'Aile İlişkileri', 'Zihinsel Gelişim'];
  
  const filteredProducts = mockBookData.filter(product => {
    const matchesSearch = product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Tümü' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredProducts = filteredProducts.filter(product => product.isFeatured);
  const allProducts = filteredProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const ProductCard = ({ product, size = 'normal' }: { product: StoreProduct; size?: 'large' | 'normal' }) => {
    const isLarge = size === 'large';
    
    return (
      <div className={`group relative bg-zinc-900 rounded-lg overflow-hidden transition-all duration-300 hover:scale-105 hover:z-10 ${
        isLarge ? 'h-96' : 'h-80'
      }`}>
        <div className="absolute inset-0">
          <img
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
        </div>
        
        {/* Content */}
        <div className="relative h-full flex flex-col justify-end p-4">
          {/* Category Badge */}
          <div className="absolute top-4 left-4">
            <Badge className="bg-red-600 text-white text-xs">
              {product.category}
            </Badge>
          </div>

          {/* Purchase Button - Shows on Hover */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <a 
              href={product.turkeyPurchaseLink} 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center shadow-lg hover:bg-red-700 transition-colors"
            >
              <ShoppingCart className="w-8 h-8 text-white" />
            </a>
          </div>

          {/* Product Info */}
          <div className="space-y-2">
            {product.rating && (
              <div className="flex items-center space-x-4 text-sm text-gray-300">
                <div className="flex items-center space-x-1">
                  <Star className="w-4 h-4 text-yellow-500 fill-current" />
                  <span>{product.rating}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <MessageSquare className="w-4 h-4" />
                  <span>{product.reviewCount} Yorum</span>
                </div>
              </div>
            )}
            
            <h3 className={`font-bold text-white line-clamp-2 ${isLarge ? 'text-xl' : 'text-lg'}`}>
              {product.title}
            </h3>
            
            <p className="text-gray-300 text-sm line-clamp-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {product.description}
            </p>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-2xl font-bold text-white">₺{product.price}</span>
                <span className="text-sm text-gray-400">{product.currency}</span>
              </div>
              <a 
                href={product.turkeyPurchaseLink} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-red-400 hover:text-red-300 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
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
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={featuredProducts[0]?.imageUrl || mockBookData[0].imageUrl}
            alt="Hero Background"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/70" />
        </div>
        
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-red-500 to-red-700 bg-clip-text text-transparent">
            Kitap Mağazası
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Kişisel gelişim yolculuğunuzda size rehberlik edecek özenle seçilmiş kitaplar.
          </p>
          
          {/* Search Bar */}
          <div className="relative max-w-2xl mx-auto mb-8">
            <Input
              type="text"
              placeholder="Hangi konuda kitap arıyorsunuz?"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/50 border-gray-600 text-white placeholder-gray-400 h-14 text-lg px-6 pr-14"
            />
            <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400" />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
            <Button className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 text-lg font-semibold">
              <BookOpen className="w-5 h-5 mr-2" />
              Kitapları Keşfet
            </Button>
            <div className="flex items-center text-gray-300 text-sm">
              <Globe className="w-4 h-4 mr-2" />
              Türkiye ve Avrupa'ya Teslimat
            </div>
          </div>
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

        {/* Featured Books */}
        {featuredProducts.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl md:text-3xl font-bold flex items-center">
                <TrendingUp className="w-8 h-8 text-red-500 mr-3" />
                Öne Çıkan Kitaplar
              </h2>
              <Button variant="ghost" className="text-gray-400 hover:text-white">
                Tümünü Gör <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProducts.slice(0, 3).map((product) => (
                <ProductCard key={product.id} product={product} size="large" />
              ))}
            </div>
          </section>
        )}

        {/* All Books */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl md:text-3xl font-bold flex items-center">
              <BookOpen className="w-8 h-8 text-yellow-500 mr-3" />
              Tüm Kitaplar
            </h2>
            <span className="text-yellow-400 text-sm bg-yellow-400/10 px-3 py-1 rounded-full">
              {allProducts.length} Kitap Mevcut
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {allProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Purchase Options */}
        <section className="bg-gradient-to-r from-red-900/20 to-purple-900/20 rounded-2xl p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">
              Kitaplarınızı Güvenle Satın Alın
            </h2>
            <p className="text-gray-300 max-w-2xl mx-auto">
              Tüm kitaplarımız güvenilir yayınevleri aracılığıyla satışa sunulmaktadır. Türkiye ve Avrupa'ya hızlı teslimat imkanı.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="text-center">
              <Globe className="w-12 h-12 text-red-500 mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Güvenli Alışveriş</h3>
              <p className="text-sm text-gray-400">Güvenilir e-ticaret platformları üzerinden</p>
            </div>
            <div className="text-center">
              <MapPin className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Hızlı Teslimat</h3>
              <p className="text-sm text-gray-400">Türkiye ve Avrupa'ya özel teslimat seçenekleri</p>
            </div>
            <div className="text-center">
              <Award className="w-12 h-12 text-blue-500 mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Kaliteli İçerik</h3>
              <p className="text-sm text-gray-400">Uzman yazarlar tarafından özenle hazırlanmış</p>
            </div>
          </div>

          <div className="text-center">
            <p className="text-gray-400 mb-4">
              Kitap alışverişi için güvenilir partnerlerimizle çalışıyoruz
            </p>
            <div className="flex items-center justify-center space-x-6">
              <div className="text-sm text-gray-500">DR.com.tr</div>
              <div className="text-sm text-gray-500">•</div>
              <div className="text-sm text-gray-500">İdefix</div>
              <div className="text-sm text-gray-500">•</div>
              <div className="text-sm text-gray-500">Kitapyurdu</div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}