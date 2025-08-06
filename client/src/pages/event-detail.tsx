import { useState } from "react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Video,
  ChevronRight,
  Share2,
  Bookmark,
  ExternalLink,
  User,
  Star,
  MessageCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PageNavigation from "@/components/PageNavigation";

// Parse package info from longDescription
function parsePackageInfo(longDescription: string) {
  const packages = [];
  
  // TEMEL PAKET linkini ara
  const temelMatch = longDescription.match(/\*\*TEMEL PAKET\*\*[\s\S]*?🔗 Satın Al: (https?:\/\/[^\s\n]+)/);
  if (temelMatch) {
    packages.push({ id: 1, purchaseLink: temelMatch[1] });
  }
  
  // STANDART PAKET linkini ara
  const standartMatch = longDescription.match(/\*\*STANDART PAKET\*\*[\s\S]*?🔗 Satın Al: (https?:\/\/[^\s\n]+)/);
  if (standartMatch) {
    packages.push({ id: 2, purchaseLink: standartMatch[1] });
  }
  
  // PREMİUM PAKET linkini ara
  const premiumMatch = longDescription.match(/\*\*PREMİUM PAKET\*\*[\s\S]*?🔗 Satın Al: (https?:\/\/[^\s\n]+)/);
  if (premiumMatch) {
    packages.push({ id: 3, purchaseLink: premiumMatch[1] });
  }
  
  return packages;
}

interface EventDetail {
  id: number;
  title: string;
  description: string;
  longDescription: string;
  instructor: string;
  instructorId: number;
  instructorBio: string;
  instructorImage: string;
  date: string;
  time: string;
  duration: string;
  type: 'live' | 'recorded' | 'workshop';
  location: string;
  maxParticipants: number;
  currentParticipants: number;
  price: number;
  image: string;
  category: string;
  isLive: boolean;
  tags: string[];
  agenda: string[];
  requirements: string[];
  zoomLink?: string;
}

// Mock data
const mockEventDetail: EventDetail = {
  id: 1,
  title: "Canlı Meditasyon Seansı",
  description: "Uzman rehberliğinde interaktif meditasyon deneyimi. Sorularınızı canlı yayında sorabilir, birlikte nefes çalışmaları yapabiliriz.",
  longDescription: "Bu özel canlı meditasyon seansında, Dr. Ayşe Kaya eşliğinde derin bir farkındalık yolculuğuna çıkacaksınız. 60 dakikalık bu interaktif seansta, nefes teknikleri, beden farkındalığı ve zihin sakinleştirme pratikleri yapacağız. Seans boyunca sorularınızı sorabilir, deneyimlerinizi paylaşabilir ve grup enerjisinin gücünü hissedebilirsiniz. Hem yeni başlayanlar hem de deneyimli meditasyon yapanlar için uygun bir program hazırladık.",
  instructor: "Dr. Ayşe Kaya",
  instructorId: 13,
  instructorBio: "Psikoloji doktoru ve mindfulness uzmanı. 15 yıldır kişisel gelişim alanında çalışıyor ve binlerce kişiye meditasyon öğretti.",
  instructorImage: "/api/placeholder/100/100",
  date: "2025-08-29",
  time: "21:00",
  duration: "60 dakika",
  type: "live",
  location: "Zoom Canlı Yayın",
  maxParticipants: 100,
  currentParticipants: 67,
  price: 0,
  image: "/api/placeholder/800/400",
  category: "Meditasyon",
  isLive: false,
  tags: ["Canlı Yayın", "Interaktif", "Meditasyon", "Mindfulness"],
  agenda: [
    "Hoş geldin ve tanışma (5 dakika)",
    "Nefes farkındalığı çalışması (15 dakika)",
    "Rehberli beden tarama meditasyonu (20 dakika)",
    "Soru-cevap ve deneyim paylaşımı (10 dakika)",
    "Günlük yaşam için ipuçları (10 dakika)"
  ],
  requirements: [
    "Rahat bir oturma pozisyonu",
    "Sessiz bir ortam",
    "Zoom uygulaması",
    "İnternet bağlantısı"
  ],
  zoomLink: "https://zoom.us/j/example"
};

export default function EventDetail() {
  const params = useParams();
  // SEO uyumlu: slug varsa slug kullan, yoksa ID'yi slug olarak kabul et
  const eventSlugOrId = params.slug || params.id || '1';
  const [isRegistered, setIsRegistered] = useState(false);

  // Gerçek API'den etkinlik verisi çek
  const { data: eventData, isLoading, error } = useQuery({
    queryKey: ['/api/events', eventSlugOrId],
    queryFn: async () => {
      // Önce slug ile dene
      try {
        const response = await fetch(`/api/events/by-slug/${eventSlugOrId}`);
        if (response.ok) {
          const result = await response.json();
          return result.data;
        }
      } catch (e) {
        // Slug ile bulunamazsa ID ile dene
      }
      
      // ID ile dene
      const response = await fetch(`/api/events/${eventSlugOrId}`);
      if (!response.ok) {
        throw new Error('Event not found');
      }
      const result = await response.json();
      return result.data;
    }
  });

  const event = eventData ? {
    ...eventData,
    instructor: "Bülent Gardiyanoğlu",
    instructorBio: "Psikoloji doktoru ve mindfulness uzmanı. 15 yıldır kişisel gelişim alanında çalışıyor ve binlerce kişiye meditasyon öğretti.",
    instructorImage: "/uploads/media/general/1753560226562-247940357-bg.jpg",
    date: "2025-08-29",
    time: "21:00",
    duration: "120 dakika",
    isLive: false
  } : mockEventDetail;

  // Parse purchase links from longDescription
  const packageLinks = parsePackageInfo(event.longDescription || '');

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('tr-TR', { 
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEventDuration = (durationMinutes: number) => {
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    if (hours > 0) {
      return `${hours} saat ${minutes > 0 ? `${minutes} dakika` : ''}`;
    }
    return `${minutes} dakika`;
  };

  const handleRegister = () => {
    setIsRegistered(true);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'live': return 'bg-red-100 text-red-800';
      case 'workshop': return 'bg-blue-100 text-blue-800';
      case 'recorded': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'live': return <Video className="w-4 h-4" />;
      case 'workshop': return <Users className="w-4 h-4" />;
      case 'recorded': return <Clock className="w-4 h-4" />;
      default: return <Calendar className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PageNavigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-slate-600">Etkinlik bilgileri yükleniyor...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PageNavigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <h1 className="text-3xl font-bold text-slate-900 mb-4">Etkinlik Bulunamadı</h1>
              <p className="text-slate-600 mb-6">Aradığınız etkinlik mevcut değil veya kaldırılmış olabilir.</p>
              <Link to="/events">
                <Button>Etkinliklere Geri Dön</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm overflow-x-auto">
            <Link to="/" className="text-blue-600 hover:text-blue-700 whitespace-nowrap">Ana Sayfa</Link>
            <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 flex-shrink-0" />
            <Link to="/events" className="text-blue-600 hover:text-blue-700 whitespace-nowrap">Etkinlikler</Link>
            <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 flex-shrink-0" />
            <span className="text-slate-600 truncate">{event.title}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Hero Section */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden mb-4 sm:mb-8">
              <div className="relative">
                <img 
                  src={event.imageUrl || event.image || '/bulent-hero.jpg'} 
                  alt={event.title}
                  className="w-full h-48 sm:h-64 lg:h-80 object-cover"
                  style={{ objectPosition: 'center 15%' }}
                />
                {event.isLive && (
                  <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-2 rounded-full text-sm font-semibold flex items-center">
                    <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></div>
                    CANLI YAYIN
                  </div>
                )}

              </div>
              
              <div className="p-3 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 space-y-2 sm:space-y-0">
                  <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium w-fit">
                    {event.category}
                  </span>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-2 w-fit ${getTypeColor(event.type)}`}>
                    {getTypeIcon(event.type)}
                    <span>
                      {event.type === 'live' ? 'Canlı Yayın' : 
                       event.type === 'workshop' ? 'Workshop' : 'Kayıtlı'}
                    </span>
                  </div>
                </div>
                
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 mb-4">{event.title}</h1>
                <div className="text-lg text-slate-600 mb-6 space-y-4">
                  <p className="font-bold text-blue-700">
                    🌟 "Değişim, net bir niyetle başlar."
                  </p>
                  
                  <p>
                    Hayatınızdaki belirsizlikleri geride bırakmak, gerçekten ne istediğinizi netleştirmek ve evrensel destekle birlikte hedeflerinize kararlılıkla ilerlemek ister misiniz?
                  </p>
                  
                  <div className="space-y-3">
                    <p>Bu özel atölyede, sadece niyet etmeyi değil;</p>
                    <div className="pl-4 space-y-2">
                      <p>✅ Niyetin ardındaki enerjiyi nasıl yöneteceğinizi,</p>
                      <p>✅ Niyetlerinizi gerçeğe dönüştürmek için doğru stratejileri nasıl belirleyeceğinizi,</p>
                      <p>✅ İçsel direnci nasıl dönüştüreceğinizi ve</p>
                      <p>✅ Yaşamınızda kalıcı, pozitif değişimleri nasıl başlatacağınızı öğreneceksiniz.</p>
                    </div>
                  </div>
                  
                  <p className="font-semibold text-purple-700">
                    💡 Kişisel gelişim yolculuğunuzda güçlü, dönüştürücü ve farkındalık dolu bir başlangıç yapmaya hazır olun.
                  </p>
                  
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <p className="font-bold text-orange-800 mb-2">💰 Erken Ödeme İndirim fırsatını yakalayın!</p>
                    <p className="text-orange-700 mb-2">
                      Katılmak için geç kalmayın — şimdi kaydolun, 2025'e niyetinizle yön verin.
                    </p>
                    <p className="font-semibold text-orange-800">
                      👉 Atölyeye hemen kayıt ol ve kendi hayat senaryonu yeniden yaz!
                    </p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="flex items-center space-x-3">
                    <Calendar className="w-5 h-5 text-slate-400" />
                    <span className="text-slate-700">
                      29 Ağustos Cuma
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Clock className="w-5 h-5 text-slate-400" />
                    <span className="text-slate-700">
                      21:00 - 23:00
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <MapPin className="w-5 h-5 text-slate-400" />
                    <span className="text-slate-700">{event.location}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-green-500" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.465 3.516"/>
                    </svg>
                    <a 
                      href="https://wa.me/905488720090?text=Merhaba,%2029%20Ağustos%20Zoom%20etkinliği%20hakkında%20bilgi%20rica%20ediyorum"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-600 hover:text-green-700 font-medium transition-colors"
                    >
                      +90 548 872 00 90 WhatsApp
                    </a>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {event.tags.map((tag: string) => (
                    <span key={tag} className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Event Details */}
            <div className="bg-white rounded-lg shadow-md p-3 sm:p-6 mb-4 sm:mb-8">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4">Etkinlik Detayları</h2>
              <div className="text-slate-700 leading-relaxed mb-6 space-y-4">
                <p className="text-base leading-7">
                  Hayatında gerçekten değiştirmek istediğin bir şey var mı?
                </p>
                <p className="text-base leading-7">
                  Niyet, sadece dilemek değildir. Doğru niyet, net bir odak, güçlü bir his ve uyumlu eylemle hayatını dönüştürür.
                </p>
                <p className="text-base leading-7 font-semibold text-blue-700">
                  💫 "Niyet Etme Teknikleri Atölyesi" ile<br/>
                  • Niyetin gizli gücünü keşfedecek<br/>
                  • Hayallerini netleştirecek<br/>
                  • Onları gerçeğe dönüştürecek adımları atacaksın.
                </p>
                <p className="text-base leading-7">
                  Kendin için bu adımı at. Çünkü değişim, niyetle başlar.
                </p>
                <p className="text-base leading-7 font-semibold text-blue-700">
                  🌟 Katıl, niyetini belirle, dönüşümü başlat. 🌟
                </p>
                
                <div className="bg-blue-50 p-4 rounded-lg mt-6">
                  <h3 className="font-bold text-slate-900 mb-3">📍 Etkinlik Bilgileri:</h3>
                  <div className="space-y-2 text-sm">
                    <p><strong>Platform:</strong> Zoom Online</p>
                    <p><strong>Tarihi:</strong> 29 Ağustos 2025 Cuma</p>
                    <p><strong>Saat:</strong> 21:00-23:00 Türkiye Saati</p>
                    <p><strong>Süre:</strong> 2 Saat</p>
                    <p><strong>Konuşmacı:</strong> Bülent Gardiyanoğlu</p>
                    <p><strong>Özel Teklif:</strong> Erken Ödeme İndirimi</p>
                  </div>
                </div>
                
                <div className="bg-yellow-50 p-4 rounded-lg mt-6">
                  <h3 className="font-bold text-slate-900 mb-3">💭 Slogan Önerileri:</h3>
                  <div className="space-y-1 text-sm">
                    <p>• "Değişim, niyetle başlar."</p>
                    <p>• "Niyet et, harekete geç, dönüş."</p>
                    <p>• "Kalpten gelen niyet, geleceğini şekillendirir."</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Instructor */}
            <div className="bg-white rounded-lg shadow-md p-3 sm:p-6">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 sm:mb-6">Eğitmen</h2>
              <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
                <Link href={`/authors/${event.instructorId}`}>
                  <img 
                    src="/bulent-profile.jpg" 
                    alt={event.instructor}
                    className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover cursor-pointer hover:ring-4 hover:ring-blue-200 transition-all duration-200 shadow-lg"
                  />
                </Link>
                <div className="flex-1 text-center sm:text-left">
                  <Link href={`/authors/${event.instructorId}`}>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 hover:text-blue-600 cursor-pointer transition-colors">
                      {event.instructor}
                    </h3>
                  </Link>
                  <div className="text-slate-700 leading-relaxed space-y-4">
                    <h4 className="text-lg font-bold text-slate-900 mb-3">Bülent Gardiyanoğlu Kimdir?</h4>
                    
                    <p>
                      19 Mayıs doğumlu Kıbrıslı yazar ve eğitmen Bülent Gardiyanoğlu, ilk, orta ve lise eğitimini Kıbrıs'ta tamamlamış, 
                      ardından İstanbul Marmara Üniversitesi Güzel Sanatlar Fakültesi Endüstri Ürünleri Tasarımı Bölümü'nden, 
                      "İnternete Bağlanabilen Buzdolabı" adlı 1997 tarihli projesiyle dereceyle mezun olmuştur. Mezuniyetinin ardından 
                      özel sektörde çeşitli firmalarda üst düzey yöneticilik yapmış, daha sonra kendi teknoloji şirketini kurarak 
                      girişimcilik yolculuğuna adım atmıştır.
                    </p>
                    
                    <p>
                      İş hayatında karşılaştığı zorluklar ve yaşamının dönüm noktaları, onu içsel bir arayışa yöneltmiştir. Bu süreçte 
                      kendini daha yakından tanımak ve yaşadığı deneyimlerin ardındaki anlamı keşfetmek amacıyla yurtdışında birçok 
                      kişisel gelişim ve spiritüel eğitim almıştır. Aldığı bu eğitimleri hayatına entegre ettikçe gözle görülür 
                      değişimlerin farkına varmış, geliştirdiği teknik ve yöntemleri çevresiyle paylaşmaya başlamıştır.
                    </p>
                    
                    <p>
                      Bugüne kadar 200'ün üzerinde canlı yayına katılmış, binlerce bireysel seans gerçekleştirmiş ve yüzbinlerce 
                      kişiye ulaşan seminerler vermiştir. Türkiye, Kıbrıs, Almanya, Belçika, Avusturya, Hollanda, Fransa, İsviçre, 
                      Kudüs ve Fas başta olmak üzere birçok ülkede atölye çalışmaları ve uluslararası etkinliklerde yer almış; 
                      halen bu alandaki çalışmalarına aktif olarak devam etmektedir.
                    </p>
                    
                    <div className="bg-blue-50 p-4 rounded-lg mt-4">
                      <h5 className="font-bold text-slate-900 mb-3">Yayınlanan Kitapları:</h5>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                        <div>
                          <p>2012 – Evrenin İlahi Dili – Uyanış</p>
                          <p>2013 – 2 Tam Bir Tek</p>
                          <p>2014 – Kadın Olmayı Hatırlamak</p>
                          <p>2015 – Her Şey Hakikati Görmekle Başlar</p>
                          <p>2016 – Mucize Şifa</p>
                          <p>2017 – Her Güne Mesajınız Var</p>
                          <p>2018 – Gönül Gözü</p>
                        </div>
                        <div>
                          <p>2019 – Dört Sınav</p>
                          <p>2020 – Kendini Ertelemekten Vazgeç</p>
                          <p>2021 – Yüreği ile Konuşanlar</p>
                          <p>2023 – İlişkiler, Karma ve Hak Ediş</p>
                          <p>2024 – Soyağacını Şifalandırma Rehberi</p>
                          <p>2025 – 21 Günde Düşünce Detoksu</p>
                        </div>
                      </div>
                    </div>
                    
                    <p>
                      Bülent Gardiyanoğlu, kişisel gelişim, spiritüel farkındalık, enerji çalışmaları ve insan ilişkileri alanlarında 
                      rehberlik etmeye, bireylerin içsel dönüşüm yolculuklarına ışık tutmaya devam etmektedir.
                    </p>
                  </div>
                  <div className="flex items-center space-x-4 mt-4">
                    <div className="flex items-center space-x-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium">4.9</span>
                      <span className="text-sm text-slate-500">(245 değerlendirme)</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Users className="w-4 h-4 text-slate-400" />
                      <span className="text-sm text-slate-600">14,200+ öğrenci</span>
                    </div>
                  </div>
                  <Link href={`/authors/${event.instructorId}`}>
                    <Button variant="outline" size="sm" className="mt-3">
                      <User className="w-4 h-4 mr-2" />
                      Yazar Profilini Görüntüle
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-3 sm:p-6 sticky top-8">
              <div className="text-center mb-4 sm:mb-6">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-4">Etkinlik Paketleri</h3>
                <p className="text-slate-600 text-sm">
                  📍 Tarih: 29 Ağustos Cuma<br/>
                  🕘 Saat: 21:00 – 23:00 (Türkiye Saati)
                </p>
              </div>

              {/* Paket 1 - TEMEL PAKET */}
              <div className="border-2 border-green-300 rounded-lg p-3 sm:p-5 mb-4 sm:mb-6 bg-gradient-to-br from-green-50 to-emerald-50 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 space-y-2 sm:space-y-0">
                  <div className="flex items-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-lg border-2 border-green-300 flex items-center justify-center mr-3">
                      <span className="text-lg sm:text-xl">🥉</span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-base sm:text-lg">TEMEL PAKET</h4>
                  </div>
                  <div className="bg-green-500 text-white px-3 sm:px-4 py-1 sm:py-2 rounded-full text-xs sm:text-sm font-bold shadow-lg animate-pulse w-fit">
                    %77 İNDİRİM
                  </div>
                </div>
                <div className="text-center mb-4">
                  <div className="text-3xl font-bold text-green-600">899 TL</div>
                  <div className="text-sm text-slate-500 line-through">Normal Fiyat: 3.999 TL</div>
                  <div className="text-sm text-green-600 font-medium bg-green-100 px-2 py-1 rounded mt-1">
                    3.100 TL kazançlı çıktınız!
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Online canlı katılım</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Atölye kayıtları</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-green-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Niyet belirleme rehberi</span>
                  </div>
                </div>
                <div className="bg-yellow-100 border border-yellow-300 rounded-lg p-3 mb-4">
                  <p className="text-xs text-yellow-800 font-medium text-center">
                    ⚠️ Yalnızca canlı katılım. Kaçırılan yayın sonradan izlenemez.
                  </p>
                </div>
                <Button 
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 text-base rounded-lg shadow-lg"
                  onClick={() => {
                    window.open('https://www.paytr.com/link/ugOGd8c', '_blank');
                  }}
                >
                  TEMEL PAKETİ SEÇ
                </Button>
                <div className="text-center mt-3 text-sm text-slate-600 italic font-medium">
                  "Değişim, niyetle başlar."
                </div>
              </div>

              {/* Paket 2 - STANDART PAKET */}
              <div className="border-2 border-blue-300 rounded-lg p-3 sm:p-5 mb-4 sm:mb-6 bg-gradient-to-br from-blue-50 to-sky-50 shadow-lg relative">
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white px-2 sm:px-3 py-1 rounded-full text-xs font-bold">
                  EN ÇOK TERCİH EDİLEN
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 mt-2 space-y-2 sm:space-y-0">
                  <div className="flex items-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg border-2 border-blue-300 flex items-center justify-center mr-3">
                      <span className="text-lg sm:text-xl">🥈</span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-base sm:text-lg">STANDART PAKET</h4>
                  </div>
                  <div className="bg-blue-500 text-white px-3 sm:px-4 py-1 sm:py-2 rounded-full text-xs sm:text-sm font-bold shadow-lg animate-pulse w-fit">
                    %71 İNDİRİM
                  </div>
                </div>
                <div className="text-center mb-4">
                  <div className="text-3xl font-bold text-blue-600">1.699 TL</div>
                  <div className="text-sm text-slate-500 line-through">Normal Fiyat: 5.899 TL</div>
                  <div className="text-sm text-blue-600 font-medium bg-blue-100 px-2 py-1 rounded mt-1">
                    4.200 TL kazançlı çıktınız!
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center">
                    <span className="text-blue-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Online canlı katılım</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-blue-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Atölye kayıtları</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-blue-500 mr-2">✓</span>
                    <span className="text-sm font-medium">3 ay tekrar izleme hakkı</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-blue-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Niyet belirleme rehberi + bonus içerikler</span>
                  </div>
                </div>
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 text-base rounded-lg shadow-lg"
                  onClick={() => {
                    window.open('https://www.paytr.com/link/U7Qka7I', '_blank');
                  }}
                >
                  STANDART PAKETİ SEÇ
                </Button>
                <div className="text-center mt-3 text-sm text-slate-600 italic font-medium">
                  "Niyet et, harekete geç, dönüş."
                </div>
              </div>

              {/* Paket 3 - PREMİUM PAKET */}
              <div className="border-2 border-purple-300 rounded-lg p-3 sm:p-5 mb-4 sm:mb-6 bg-gradient-to-br from-purple-50 to-pink-50 shadow-lg relative">
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-2 sm:px-3 py-1 rounded-full text-xs font-bold">
                  🌟 EN DEĞERLİ PAKET 🌟
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 mt-2 space-y-2 sm:space-y-0">
                  <div className="flex items-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-lg border-2 border-purple-300 flex items-center justify-center mr-3">
                      <span className="text-lg sm:text-xl">🥇</span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-base sm:text-lg">PREMİUM PAKET</h4>
                  </div>
                  <div className="bg-purple-500 text-white px-3 sm:px-4 py-1 sm:py-2 rounded-full text-xs sm:text-sm font-bold shadow-lg animate-pulse w-fit">
                    %68 İNDİRİM
                  </div>
                </div>
                <div className="text-center mb-4">
                  <div className="text-3xl font-bold text-purple-600">2.499 TL</div>
                  <div className="text-sm text-slate-500 line-through">Normal Fiyat: 7.799 TL</div>
                  <div className="text-sm text-purple-600 font-medium bg-purple-100 px-2 py-1 rounded mt-1">
                    5.300 TL kazançlı çıktınız!
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center">
                    <span className="text-purple-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Online canlı katılım</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-purple-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Atölye kayıtları</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-purple-500 mr-2">✓</span>
                    <span className="text-sm font-medium">3 ay tekrar izleme hakkı</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-purple-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Katılım sertifikası</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-purple-500 mr-2">✓</span>
                    <span className="text-sm font-medium">Özel bonus: Kişisel niyet danışmanlığı</span>
                  </div>
                </div>
                <Button 
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-3 text-base rounded-lg shadow-lg"
                  onClick={() => {
                    window.open('https://www.paytr.com/link/KiDw9ie', '_blank');
                  }}
                >
                  PREMİUM PAKETİ SEÇ
                </Button>
                <div className="text-center mt-3 text-sm text-slate-600 italic font-medium">
                  "Kalpten gelen niyet, geleceğini şekillendirir."
                </div>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
                <div className="text-center">
                  <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-2">🎯 Son Fırsat!</h4>
                  <p className="text-xs sm:text-sm text-slate-700 mb-3">
                    Erken Ödeme İndirim fırsatını yakalayın. İndirim kampanyası <strong>29 Ağustos'a kadar</strong> geçerli.
                  </p>
                  <div className="text-xs text-slate-600">
                    ⏰ Hayallerini gerçeğe dönüştürme zamanı geldi!
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mb-4">
                <Button variant="outline" size="sm" className="flex-1">
                  <Share2 className="w-4 h-4 mr-2" />
                  Paylaş
                </Button>
                <Button variant="outline" size="sm" className="flex-1">
                  <Bookmark className="w-4 h-4 mr-2" />
                  Favorile
                </Button>
              </div>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4">
                <div className="flex items-center mb-2">
                  <span className="text-green-500 mr-2">✅</span>
                  <span className="text-sm font-medium text-green-800">Güvenli Ödeme</span>
                </div>
                <div className="flex items-center mb-2">
                  <span className="text-green-500 mr-2">✅</span>
                  <span className="text-sm font-medium text-green-800">Anında Erişim</span>
                </div>
                <div className="flex items-center">
                  <span className="text-green-500 mr-2">✅</span>
                  <span className="text-sm font-medium text-green-800">Online Zoom Canlı Yayın</span>
                </div>
              </div>

              {/* Live Status */}
              {event.isLive && (
                <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center space-x-2 text-red-700">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="font-semibold">Şu anda canlı!</span>
                  </div>
                  <p className="text-red-600 text-sm mt-1">
                    Etkinlik devam ediyor, hemen katılabilirsiniz.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}