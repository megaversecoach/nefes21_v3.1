import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Video,
  Search,
  Play,
  Heart,
  Plus,
  Grid3X3,
  List,
  Share2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import PageNavigation from "@/components/PageNavigation";
import { useLanguage } from "@/contexts/LanguageContext";
import seminerImagePath from "@assets/seminer01_1754389799012.jpg";

interface Event {
  id: number;
  uuid: string;
  title: string;
  slug: string;
  description: string;
  longDescription?: string;
  instructorId?: number;
  categoryId?: number;
  eventType: 'live' | 'recorded' | 'workshop';
  price: number;
  maxParticipants?: number;
  currentParticipants: number;
  eventDate: string;
  durationMinutes?: number;
  timezone: string;
  location?: string;
  zoomLink?: string;
  imageUrl?: string;
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
  isFeatured: boolean;
  agenda?: string[];
  requirements?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export default function Events() {
  const { language } = useLanguage();
  const { isLoggedIn } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Gerçek etkinlikleri veritabanından çek
  const { data: eventsResponse, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => fetch('/api/events').then(res => res.json())
  });

  const events: Event[] = eventsResponse?.data || [];

  // Featured ve normal etkinlikleri ayır
  const featuredEvents = events.filter(event => event.isFeatured);
  const regularEvents = events.filter(event => !event.isFeatured);

  const filteredEvents = [...featuredEvents, ...regularEvents].filter(event =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case 'live': return 'bg-red-500 text-white';
      case 'workshop': return 'bg-blue-500 text-white';
      case 'recorded': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getEventTypeText = (type: string) => {
    switch (type) {
      case 'live': return 'Canlı Yayın';
      case 'workshop': return 'Workshop';
      case 'recorded': return 'Kayıt';
      default: return type;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-gray-600 dark:text-gray-300">Etkinlikler yükleniyor...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-gray-900 dark:to-gray-800">
      {/* Hero Section - Mobil uyumlu */}
      <section className="relative bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-700 text-white py-12 md:py-20">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url('${seminerImagePath}')`
          }}
        ></div>
        {/* Dark Overlay for Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/80"></div>
        <div className="relative container mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-4 md:mb-6 text-white drop-shadow-lg">Canlı ve Video Etkinlikler Sayfamıza Hoşgeldiniz</h1>
          <p className="text-lg md:text-xl lg:text-2xl mb-6 md:mb-8 max-w-3xl mx-auto leading-relaxed px-4 text-white drop-shadow-md">
            Canlı yayınlarımıza katılın, workshop'lara dahil olun ve kişisel gelişim yolculuğunuzda adım atın
          </p>

          {/* CTA Buttons - Mobil için responsive */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 w-full sm:w-auto shadow-lg">
              <Video className="mr-2 h-5 w-5" />
              Canlı Etkinliklere Katıl
            </Button>
            <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white hover:text-purple-600 px-6 py-3 w-full sm:w-auto shadow-lg backdrop-blur-sm bg-black/20">
              <Calendar className="mr-2 h-5 w-5" />
              Tüm Etkinlikler
            </Button>
          </div>
        </div>
      </section>
      {/* Search and Filters - Mobil uyumlu */}
      <section className="py-6 md:py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between mb-6 md:mb-8">
            <div className="relative w-full lg:w-96">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                placeholder="Etkinlik ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-full"
              />
            </div>
            <div className="flex gap-2 w-full lg:w-auto">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="flex-1 lg:flex-none"
              >
                <Grid3X3 className="h-4 w-4 mr-2" />
                Grid
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="flex-1 lg:flex-none"
              >
                <List className="h-4 w-4 mr-2" />
                Liste
              </Button>
            </div>
          </div>

          {/* Events Grid - Mobil responsive */}
          {filteredEvents.length === 0 ? (
            <div className="text-center py-12">
              <h3 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">
                Henüz etkinlik bulunamadı
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Yakında harika etkinlikler eklenecek!
              </p>
            </div>
          ) : (
            <div className={`grid gap-6 ${
              viewMode === "grid" 
                ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                : "grid-cols-1"
            }`}>
              {filteredEvents.map((event) => (
                <Link href={`/events/${event.slug}`} key={event.id}>
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group cursor-pointer">
                    {/* Event Image */}
                    <div className="relative h-48 md:h-56 overflow-hidden">
                      <img
                        src={event.image_url || event.imageUrl || '/api/placeholder/400/300'}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-4 left-4">
                        <Badge className={`${getEventTypeColor(event.eventType)} text-xs`}>
                          {getEventTypeText(event.eventType)}
                        </Badge>
                      </div>
                      {event.isFeatured && (
                        <div className="absolute top-4 right-4">
                          <Badge className="bg-yellow-500 text-white text-xs">
                            Öne Çıkan
                          </Badge>
                        </div>
                      )}
                    </div>

                    {/* Event Content */}
                    <div className="p-4 md:p-6">
                      <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-2">
                        {event.title}
                      </h3>
                      <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 mb-4 line-clamp-2">
                        {event.description}
                      </p>

                      {/* Event Details */}
                      <div className="space-y-2 mb-4 text-sm">
                        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                          <Calendar className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate">{formatDate(event.eventDate)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span>{formatTime(event.eventDate)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                          <MapPin className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate">{event.location || 'Online'}</span>
                        </div>
                        {event.maxParticipants && (
                          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                            <Users className="h-4 w-4 flex-shrink-0" />
                            <span>{event.currentParticipants}/{event.maxParticipants} katılımcı</span>
                          </div>
                        )}
                      </div>

                      {/* Price and CTA */}
                      <div className="flex items-center justify-between">
                        <div className="text-xl md:text-2xl font-bold text-purple-600 dark:text-purple-400">
                          {event.price > 0 ? `${event.price} ₺` : ''}
                        </div>
                        <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white">
                          Detaylar
                        </Button>
                      </div>

                      {/* Tags */}
                      {event.tags && event.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-4">
                          {event.tags.slice(0, 3).map((tag, index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
      <PageNavigation />
    </div>
  );
}