import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, User, Clock, Eye, Heart, ArrowLeft } from 'lucide-react';

export function BlogTopicPage() {
  const [location] = useLocation();
  const topicSlug = location.split('/blog-topic/')[1];
  
  // URL'den topic slug'ını decode et
  const topicTitle = decodeURIComponent(topicSlug || '').replace(/-/g, ' ');

  // Blog yazılarını çek
  const { data: blogsResponse, isLoading } = useQuery({
    queryKey: ['/api/content'],
    enabled: !!topicTitle
  });
  
  // API response'dan data'yı çıkar - Type safety ile
  const blogs = Array.isArray((blogsResponse as any)?.data) ? (blogsResponse as any).data : [];

  // Topic bazında filtreleme - gelişmiş anahtar kelime eşleştirmesi
  const getTopicKeywords = (title: string) => {
    const keywordMap: { [key: string]: string[] } = {
      'Hayatını Şekillendiren Sessiz Güç': ['düşünce', 'zihin', 'barış', 'sessiz', 'güç', 'hayat', 'şekil', 'control', 'mental'],
      'Kalbine Sığmayan Duygularla': ['duygu', 'kalp', 'şefkat', 'kucaklaş', 'emotion', 'heart', 'feel'],
      'Zihinsel Karmaşayı Hafifletmenin': ['karmaşa', 'zihin', 'hafiflet', 'mental', 'confusion', 'mind'],
      'İçindeki Ses': ['ses', 'diyalog', 'şefkat', 'voice', 'inner', 'konuş', 'iletişim'],
      'Duygusal Kalıpları Şifalandırmak': ['kalıp', 'şifa', 'duygu', 'pattern', 'healing', 'emotional'],
      'Nefesle Kalbine Yolculuk': ['nefes', 'kalp', 'yolculuk', 'şimdi', 'breath', 'journey', 'meditation'],
      'Zamanı Bırakmak': ['zaman', 'geçmiş', 'bırak', 'time', 'past', 'release', 'let go'],
      'Doğanın Kalbinde': ['doğa', 'kalp', 'dinle', 'nature', 'heart', 'listen', 'natural'],
      'Ruhunu Saran Tınılar': ['ruh', 'meditasyon', 'müzik', 'sound', 'music', 'spiritual', 'meditation'],
      'Yeni Bir Güne Uyanırken': ['uyan', 'ruh', 'buluş', 'güne', 'yeni', 'morning', 'wake', 'new day'],
      'Enerji Merkezlerin': ['enerji', 'merkez', 'denge', 'energy', 'center', 'balance', 'chakra'],
      'Gecenin Şifasında': ['gece', 'şifa', 'ritüel', 'night', 'healing', 'ritual', 'sleep'],
      'Her Adımda İç Sesinle': ['adım', 'ses', 'buluş', 'step', 'voice', 'inner', 'walk'],
      'Derin Nefeslerle': ['nefes', 'duygu', 'serbest', 'breath', 'deep', 'emotion', 'release'],
      'Sessizlikle Dolu Bir Gün': ['sessizlik', 'ruh', 'alan', 'silence', 'quiet', 'space', 'day'],
      'Hayır Diyebilmek': ['hayır', 'kalp', 'sadık', 'no', 'boundary', 'heart', 'authentic'],
      'Başkasını Anlamadan Önce': ['anlama', 'empati', 'başka', 'understand', 'empathy', 'other', 'relationship', 'communication', 'iletişim', 'ilişki'],
      'İçindekileri Kelimelere': ['kelime', 'duygu', 'dürüstlük', 'word', 'express', 'honest', 'communication'],
      'Kendini Başkasında Görmek': ['aynala', 'bağ', 'kendini', 'mirror', 'reflection', 'connection', 'self'],
      'Aynı Döngüleri': ['döngü', 'kalıp', 'dönüştür', 'cycle', 'pattern', 'transform', 'repeat'],
      'Ben Kimim, Neden Buradayım': ['kimim', 'neden', 'sorgula', 'identity', 'purpose', 'question', 'who am i'],
      'Evrensel Dengeyle Uyumlanmak': ['evrensel', 'denge', 'uyum', 'universal', 'balance', 'harmony', 'cosmic'],
      'Hayat Yolculuğunda': ['hayat', 'yolculuk', 'kalp', 'life', 'journey', 'path', 'heart'],
      'Dış Dünyadan İçsel Gerçekliğe': ['dış dünya', 'içsel', 'bilinci', 'external', 'internal', 'consciousness', 'reality'],
      'Hedeflerinin Arkasındaki': ['hedef', 'duygu', 'motiv', 'goal', 'emotion', 'motivation', 'behind'],
      'Yapay Zeka ile Kişisel Gelişim': ['yapay zeka', 'kişisel gelişim', 'ai', 'artificial', 'development', 'technology'],
      'Dijital Dünyada Kalbine': ['dijital', 'kalp', 'mindfulness', 'digital', 'heart', 'technology', 'mindful'],
      'Kendini Tanımak mı, Etiketlemek mi': ['tanımak', 'etiket', 'test', 'know', 'label', 'personality', 'self'],
      'Zihin Haritaları': ['zihin', 'harita', 'dönüşüm', 'mind', 'map', 'transformation', 'mental'],
      'Ruhsal Enerji Kaynaklarını': ['ruhsal', 'enerji', 'canlandır', 'spiritual', 'energy', 'revive', 'source']
    };

    return keywordMap[title] || title.toLowerCase().split(' ').slice(0, 3);
  };

  const filteredBlogs = blogs.filter((blog: any) => {
    const keywords = getTopicKeywords(topicTitle);
    const blogText = `${blog.title} ${blog.content} ${blog.excerpt || ''}`.toLowerCase();
    
    // Debug için
    console.log(`🔍 Filtering for topic: "${topicTitle}"`);
    console.log(`📝 Checking blog: "${blog.title}"`);
    console.log(`🔑 Keywords: [${keywords.join(', ')}]`);
    
    // Önce exact match dene
    const exactMatch = keywords.some(keyword => 
      blogText.includes(keyword.toLowerCase())
    );
    
    if (exactMatch) {
      console.log(`✅ Exact match found for: "${blog.title}"`);
      return true;
    }
    
    // Sonra partial match - kelimeleri parçalara böl
    const partialMatch = keywords.some(keyword => {
      const keywordParts = keyword.toLowerCase().split(' ');
      return keywordParts.some(part => 
        part.length > 2 && blogText.includes(part)
      );
    });
    
    if (partialMatch) {
      console.log(`🎯 Partial match found for: "${blog.title}"`);
      return true;
    }
    
    // Son olarak title ile topic title arasında similarity kontrol et
    const titleWords = blog.title.toLowerCase().split(' ');
    const topicWords = topicTitle.toLowerCase().split(' ');
    
    const commonWords = titleWords.filter((word: string) => 
      word.length > 2 && topicWords.some((topicWord: string) => 
        topicWord.includes(word) || word.includes(topicWord)
      )
    );
    
    if (commonWords.length > 0) {
      console.log(`🎲 Similarity match found for: "${blog.title}" (common words: ${commonWords.join(', ')})`);
      return true;
    }
    
    console.log(`❌ No match for: "${blog.title}"`);
    return false;
  });

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/blogs">
            <Button variant="ghost" className="mb-4 text-gray-400 hover:text-white">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Blog Ana Sayfasına Dön
            </Button>
          </Link>
          
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
            <h1 className="text-4xl font-bold text-red-400 mb-4">
              🔹 {topicTitle}
            </h1>
            <p className="text-gray-300 mb-4">
              Bu konuyla ilgili {filteredBlogs.length} yazı bulundu
            </p>
            <div className="text-sm text-gray-400">
              Bu sayfada "{topicTitle}" konusuyla ilişkili tüm blog yazılarını bulabilirsiniz.
            </div>
          </div>
        </div>

        {/* Loading State */}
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
              <h3 className="text-lg font-semibold text-white mb-2">Bu konuda henüz yazı bulunamadı</h3>
              <p className="text-gray-400 mb-6">
                "{topicTitle}" konusuyla ilgili henüz blog yazısı bulunmuyor.
              </p>
              <Link href="/blogs">
                <Button className="bg-red-600 hover:bg-red-700">
                  Tüm Blog Yazılarını Görüntüle
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          /* Blog Articles Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredBlogs.map((blog: any) => (
              <Link key={blog.id} href={`/blog/${blog.slug}`} target="_blank">
                <Card className="bg-gray-900 border-gray-700 group hover:border-gray-600 transition-all duration-300 overflow-hidden cursor-pointer">
                  <div className="relative">
                    {blog.coverImage ? (
                      <img 
                        src={blog.coverImage.startsWith('http') ? blog.coverImage : `${window.location.origin}/${blog.coverImage.replace(/^\/+/, '')}`}
                        alt={blog.title}
                        className="aspect-video w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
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
                        Kişisel Gelişim
                      </Badge>
                      <Badge variant="outline" className="border-red-600 text-red-400 text-xs">
                        {topicTitle}
                      </Badge>
                    </div>
                    <h3 className="text-xl font-semibold mb-3 text-white group-hover:text-red-400 transition-colors">
                      {blog.title}
                    </h3>
                    <p className="text-gray-400 mb-4 line-clamp-2">
                      {blog.excerpt || blog.content?.substring(0, 150) + '...'}
                    </p>
                    <div className="flex items-center justify-between text-sm text-gray-400">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          {blog.authorEmail?.includes('bgardiyanoglu') ? 'Bülent Gardiyanoğlu' : 'KGTV'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {blog.readingTime || '3'} dk
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Eye className="h-4 w-4" />
                          {Math.floor(Math.random() * 1000) + 100}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="h-4 w-4" />
                          {Math.floor(Math.random() * 50) + 5}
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
  );
}