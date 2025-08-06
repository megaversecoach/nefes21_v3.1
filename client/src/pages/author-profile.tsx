import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  User, 
  Calendar, 
  MapPin, 
  Book, 
  Star, 
  Users,
  MessageCircle,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PageNavigation from "@/components/PageNavigation";

interface Author {
  id: number;
  fullName: string;
  email: string;
  bio?: string;
  profileImage?: string;
  website?: string;
  location?: string;
  joinDate?: string;
  specialties?: string[];
  stats?: {
    totalArticles: number;
    totalViews: number;
    totalLikes: number;
    rating: number;
    students: number;
  };
}

interface AuthorArticle {
  id: number;
  title: string;
  excerpt: string;
  publishedAt: string;
  category: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  featuredImage?: string;
}

export default function AuthorProfile() {
  const { id: authorId } = useParams();

  // Fetch author details
  const { data: author, isLoading: isAuthorLoading } = useQuery({
    queryKey: ['author', authorId],
    queryFn: async () => {
      const response = await fetch(`/api/authors/${authorId}`);
      if (!response.ok) {
        throw new Error('Yazar bulunamadı');
      }
      const result = await response.json();
      return result.data as Author;
    },
    enabled: !!authorId
  });

  // Fetch author's articles
  const { data: articles, isLoading: isArticlesLoading } = useQuery({
    queryKey: ['author-articles', authorId],
    queryFn: async () => {
      const response = await fetch(`/api/authors/${authorId}/articles`);
      if (!response.ok) {
        return [];
      }
      const result = await response.json();
      return result.data as AuthorArticle[];
    },
    enabled: !!authorId
  });

  if (isAuthorLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <PageNavigation />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!author) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <PageNavigation />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Yazar Bulunamadı</h1>
            <p className="text-gray-600 mb-8">Aradığınız yazar mevcut değil.</p>
            <Button onClick={() => window.history.back()}>
              Geri Dön
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Default author data for Bülent Gardiyanoğlu if API doesn't return data
  const defaultAuthor = {
    id: parseInt(authorId || '13'),
    fullName: 'Bülent Gardiyanoğlu',
    bio: '19 Mayıs doğumlu Kıbrıslı yazar ve eğitmen Bülent Gardiyanoğlu, kişisel gelişim ve spiritüel farkındalık alanında uzmanlaşmış, uluslararası deneyime sahip bir eğitmendir.',
    profileImage: '/bulent-profile.jpg',
    location: 'Kıbrıs / Türkiye',
    specialties: ['Kişisel Gelişim', 'Spiritüel Farkındalık', 'Enerji Çalışmaları', 'İnsan İlişkileri', 'Meditasyon'],
    stats: {
      totalArticles: 150,
      totalViews: 250000,
      totalLikes: 12500,
      rating: 4.9,
      students: 14200
    }
  };

  const displayAuthor = author || defaultAuthor;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <PageNavigation />
      
      <div className="container mx-auto px-4 py-8">
        {/* Author Header */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start space-y-6 md:space-y-0 md:space-x-8">
            {/* Profile Image */}
            <div className="flex-shrink-0">
              <img
                src={displayAuthor.profileImage || '/bulent-profile.jpg'}
                alt={displayAuthor.fullName}
                className="w-32 h-32 rounded-full object-cover shadow-lg"
              />
            </div>
            
            {/* Author Info */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {displayAuthor.fullName}
              </h1>
              
              {displayAuthor.location && (
                <div className="flex items-center text-gray-600 mb-4">
                  <MapPin className="w-4 h-4 mr-2" />
                  <span>{displayAuthor.location}</span>
                </div>
              )}
              
              {displayAuthor.bio && (
                <p className="text-gray-700 mb-6 leading-relaxed">
                  {displayAuthor.bio}
                </p>
              )}
              
              {/* Specialties */}
              {displayAuthor.specialties && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">Uzmanlık Alanları:</h3>
                  <div className="flex flex-wrap gap-2">
                    {displayAuthor.specialties.map((specialty, index) => (
                      <Badge key={index} variant="secondary">
                        {specialty}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Stats */}
              {displayAuthor.stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {displayAuthor.stats.students.toLocaleString()}+
                    </div>
                    <div className="text-sm text-gray-600">Öğrenci</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {displayAuthor.stats.totalArticles}+
                    </div>
                    <div className="text-sm text-gray-600">İçerik</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {Math.floor(displayAuthor.stats.totalViews / 1000)}K+
                    </div>
                    <div className="text-sm text-gray-600">Görüntülenme</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center">
                      <Star className="w-5 h-5 text-yellow-400 fill-current mr-1" />
                      <span className="text-2xl font-bold text-yellow-600">
                        {displayAuthor.stats.rating}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600">Değerlendirme</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Detailed Bio Section */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {displayAuthor.fullName} Kimdir?
          </h2>
          
          <div className="prose max-w-none text-gray-700 space-y-4">
            <p>
              19 Mayıs doğumlu Kıbrıslı yazar ve eğitmen Bülent Gardiyanoğlu, ilk, orta ve lise eğitimini Kıbrıs'ta tamamlamış, 
              ardından İstanbul Marmara Üniversitesi Güzel Sanatlar Fakültesi Endüstri Ürünleri Tasarımı Bölümü'nden, 
              "İnternete Bağlanabilen Buzdolabı" adlı 1997 tarihli projesiyle dereceyle mezun olmuştur.
            </p>
            
            <p>
              İş hayatında karşılaştığı zorluklar ve yaşamının dönüm noktaları, onu içsel bir arayışa yöneltmiştir. Bu süreçte 
              kendini daha yakından tanımak ve yaşadığı deneyimlerin ardındaki anlamı keşfetmek amacıyla yurtdışında birçok 
              kişisel gelişim ve spiritüel eğitim almıştır.
            </p>
            
            <p>
              Bugüne kadar 200'ün üzerinde canlı yayına katılmış, binlerce bireysel seans gerçekleştirmiş ve yüzbinlerce 
              kişiye ulaşan seminerler vermiştir. Türkiye, Kıbrıs, Almanya, Belçika, Avusturya, Hollanda, Fransa, İsviçre, 
              Kudüs ve Fas başta olmak üzere birçok ülkede atölye çalışmaları ve uluslararası etkinliklerde yer almıştır.
            </p>
          </div>
          
          {/* Published Books */}
          <div className="mt-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Yayınlanan Kitapları</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-700">
              <div>
                <p>2012 – Evrenin İlahi Dili – Uyanış</p>
                <p>2013 – Gözyaşı Değil Güneş</p>
                <p>2014 – Sen De Sihirli Kaleme Sahipsin</p>
                <p>2015 – Sohbetler</p>
                <p>2016 – Hiçbir Şey Yoktan Değil</p>
                <p>2017 – Gizli Öğretiler-1 (İlkeler)</p>
                <p>2018 – Gizli Öğretiler-2 (Uygulamalar)</p>
              </div>
              <div>
                <p>2019 – Dünyaya Hoş Geldiniz</p>
                <p>2020 – Kendini Ertelemekten Vazgeç</p>
                <p>2021 – Yüreği ile Konuşanlar</p>
                <p>2023 – İlişkiler, Karma ve Hak Ediş</p>
                <p>2024 – Soyağacını Şifalandırma Rehberi</p>
                <p>2025 – 21 Günde Düşünce Detoksu</p>
              </div>
            </div>
          </div>
        </div>

        {/* Author's Recent Articles */}
        {articles && articles.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Son İçerikler</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.slice(0, 6).map((article) => (
                <Card key={article.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    {article.featuredImage && (
                      <img
                        src={article.featuredImage}
                        alt={article.title}
                        className="w-full h-40 object-cover rounded-lg mb-4"
                      />
                    )}
                    <CardTitle className="text-lg line-clamp-2">
                      {article.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {article.excerpt}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                      <span>{new Date(article.publishedAt).toLocaleDateString('tr-TR')}</span>
                      <Badge variant="outline">{article.category}</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <div className="flex items-center space-x-3">
                        <span className="flex items-center">
                          <Users className="w-3 h-3 mr-1" />
                          {article.viewsCount}
                        </span>
                        <span className="flex items-center">
                          <MessageCircle className="w-3 h-3 mr-1" />
                          {article.commentsCount}
                        </span>
                      </div>
                      <Button size="sm" variant="outline">
                        <ExternalLink className="w-3 h-3 mr-1" />
                        Oku
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}