import { useState, useEffect, useRef } from 'react';
import { useParams } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { 
  Play, 
  Pause, 
  Music, 
  Video, 
  Clock, 
  Headphones, 
  User, 
  Star,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Plus,
  Share2
} from 'lucide-react';
import PageNavigation from '@/components/PageNavigation';

interface MediaItem {
  id: number;
  uuid: string;
  title: string;
  description: string;
  mediaType: 'audio' | 'video';
  durationSeconds: number;
  fileUrl: string;
  thumbnailUrl?: string;
  subscriptionLevel: number;
  isActive: boolean;
  isFeatured: boolean;
  viewsCount: number;
  likesCount: number;
  createdAt: string;
  author: {
    id: number;
    fullName: string;
    email: string;
  };
}

export default function Media() {
  const { id: podcastId } = useParams();
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState([50]);
  const [isMuted, setIsMuted] = useState(false);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<number | null>(null);

  // Fetch current podcast if ID provided
  const { data: currentPodcast, isLoading: isCurrentPodcastLoading } = useQuery({
    queryKey: ['media', podcastId],
    queryFn: async () => {
      const response = await fetch(`/api/media/${podcastId}`);
      if (!response.ok) {
        throw new Error('Media bulunamadı');
      }
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message);
      }
      return result.data as MediaItem;
    },
    enabled: !!podcastId
  });

  // Fetch featured episodes for home view
  const { data: featuredResponse, isLoading: isFeaturedLoading } = useQuery({
    queryKey: ['featured-podcasts'],
    queryFn: () => fetch('/api/media/featured').then(res => res.json()),
    enabled: !podcastId
  });

  // Fetch all podcast episodes for playlist
  const { data: allEpisodesResponse, isLoading: isAllEpisodesLoading } = useQuery({
    queryKey: ['all-episodes'],
    queryFn: async () => {
      const response = await fetch('/api/media/episodes');
      const result = await response.json();
      return result.success ? result.data : [];
    },
  });

  const featuredEpisodes = featuredResponse?.data || [];
  const allEpisodes = allEpisodesResponse || [];

  // Audio control effects
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play();
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume[0] / 100;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  if (podcastId && isCurrentPodcastLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-white text-lg">Podcast yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (podcastId && !currentPodcast) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center">
          <Music className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <p className="text-red-400 text-lg">Podcast bulunamadı</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      <PageNavigation />
      
      {/* Podcast Player View - Show when specific podcast is loaded */}
      {podcastId && currentPodcast ? (
        <div className="relative flex">
          {/* Main Content */}
          <div className="flex-1">
            {/* Hero Section for Current Podcast */}
            <div className="relative bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900 text-white py-16">
              <div className="absolute inset-0 bg-black/40" />
              <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                <div>
                  <div className="flex items-center mb-4">
                    <Badge className="bg-yellow-600 text-white mr-4">
                      PODCAST
                    </Badge>
                    <span className="text-gray-300">
                      {currentPodcast.author?.fullName || 'Nefes21'}
                    </span>
                  </div>
                  
                  <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
                    {currentPodcast.title}
                  </h1>
                  
                  {currentPodcast.description && (
                    <p className="text-lg text-gray-300 mb-6 leading-relaxed">
                      {currentPodcast.description}
                    </p>
                  )}
                  
                  <div className="flex items-center space-x-6 text-sm text-gray-300 mb-8">
                    {currentPodcast.durationSeconds && (
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        <span>{Math.floor(currentPodcast.durationSeconds / 60)} dakika</span>
                      </div>
                    )}
                    <div className="flex items-center">
                      <Headphones className="w-4 h-4 mr-2" />
                      <span>{currentPodcast.viewsCount || 0} dinlenme</span>
                    </div>
                    {currentPodcast.subscriptionLevel > 0 && (
                      <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500">
                        Premium İçerik
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <Button 
                      size="lg"
                      className="bg-yellow-600 hover:bg-yellow-700 text-white px-8 py-3"
                      onClick={() => {
                        setCurrentlyPlaying(currentPodcast.id);
                        setIsPlaying(!isPlaying);
                      }}
                    >
                      {currentlyPlaying === currentPodcast.id && isPlaying ? (
                        <Pause className="w-5 h-5 mr-2" />
                      ) : (
                        <Play className="w-5 h-5 mr-2" />
                      )}
                      {currentlyPlaying === currentPodcast.id && isPlaying ? 'Duraklat' : 'Dinle'}
                    </Button>
                    
                    <Button variant="outline" size="lg" className="border-white text-white hover:bg-white hover:text-black">
                      <Plus className="w-5 h-5 mr-2" />
                      Listeye Ekle
                    </Button>
                    
                    <Button variant="outline" size="lg" className="border-white text-white hover:bg-white hover:text-black">
                      <Share2 className="w-5 h-5 mr-2" />
                      Paylaş
                    </Button>
                  </div>
                </div>
                
                <div className="flex justify-center lg:justify-end">
                  <div className="relative">
                    {currentPodcast.thumbnailUrl ? (
                      <img 
                        src={currentPodcast.thumbnailUrl} 
                        alt={currentPodcast.title}
                        className="w-80 h-80 object-cover rounded-lg shadow-2xl"
                      />
                    ) : (
                      <div className="w-80 h-80 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg shadow-2xl flex items-center justify-center">
                        <Headphones className="w-24 h-24 text-white" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/20 rounded-lg" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Button 
                        size="lg" 
                        className="rounded-full bg-white/90 text-black hover:bg-white w-16 h-16"
                        onClick={() => {
                          setCurrentlyPlaying(currentPodcast.id);
                          setIsPlaying(!isPlaying);
                        }}
                      >
                        {currentlyPlaying === currentPodcast.id && isPlaying ? (
                          <Pause className="w-8 h-8" />
                        ) : (
                          <Play className="w-8 h-8 ml-1" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Audio Player Component */}
          {currentlyPlaying === currentPodcast.id && (
            <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-700 p-4 z-50">
              <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center">
                      <Music className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-medium truncate">{currentPodcast.title}</h4>
                      <p className="text-gray-400 text-sm truncate">{currentPodcast.author?.fullName || 'Nefes21'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-center space-x-4">
                    <Button variant="ghost" size="sm" className="text-white hover:text-gray-300">
                      <SkipBack className="w-5 h-5" />
                    </Button>
                    <Button 
                      size="sm"
                      className="bg-yellow-600 hover:bg-yellow-700 text-white rounded-full w-10 h-10"
                      onClick={() => setIsPlaying(!isPlaying)}
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </Button>
                    <Button variant="ghost" size="sm" className="text-white hover:text-gray-300">
                      <SkipForward className="w-5 h-5" />
                    </Button>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-white hover:text-gray-300"
                      onClick={() => setIsMuted(!isMuted)}
                    >
                      {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                    </Button>
                    <Slider
                      value={volume}
                      onValueChange={setVolume}
                      max={100}
                      step={1}
                      className="w-24"
                    />
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                    <span>{Math.floor(currentTime / 60)}:{(currentTime % 60).toString().padStart(2, '0')}</span>
                    <span>{Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-1">
                    <div 
                      className="bg-yellow-600 h-1 rounded-full transition-all duration-200" 
                      style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Audio Element */}
          <audio
            ref={audioRef}
            src={`/api/media/stream/${currentPodcast.id}`}
            onTimeUpdate={() => {
              if (audioRef.current) {
                setCurrentTime(audioRef.current.currentTime);
              }
            }}
            onLoadedMetadata={() => {
              if (audioRef.current) {
                setDuration(audioRef.current.duration);
              }
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        </div>
      ) : (
        // Default Media Hub View
        <div>
          {/* Hero Section - Podcast Hub */}
          <div className="relative bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900 text-white py-8">
            <div className="absolute inset-0 bg-black/20" />
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="bg-gradient-to-r from-red-500 to-pink-500 rounded-full p-3">
                    <Headphones className="w-10 h-10 text-white" />
                  </div>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                  NEFES21 Podcast Hub
                </h1>
                <p className="text-lg md:text-xl text-gray-300 mb-5 max-w-3xl mx-auto">
                  Kişisel gelişim, farkındalık, sağlık ve doğal yaşam konularında binlerce içerik
                </p>
              </div>
            </div>
          </div>

          {/* Öne Çıkanlar */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="mb-16">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">Öne Çıkanlar</h2>
                  <p className="text-gray-400">Kişisel gelişim ve farkındalık alanında öncü içerikler</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isFeaturedLoading ? (
                  // Loading skeleton
                  Array.from({ length: 6 }).map((_, index) => (
                    <Card key={index} className="bg-gray-800/50 border-gray-700 animate-pulse">
                      <div className="aspect-video bg-gray-700 rounded-t-lg" />
                      <CardContent className="p-4">
                        <div className="h-4 bg-gray-700 rounded mb-2" />
                        <div className="h-3 bg-gray-700 rounded w-3/4" />
                      </CardContent>
                    </Card>
                  ))
                ) : featuredEpisodes.length > 0 ? (
                  featuredEpisodes.slice(0, 6).map((item: MediaItem) => (
                    <Card key={item.id} className="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 transition-all duration-300 group cursor-pointer">
                      <div className="relative">
                        <div className="aspect-video bg-gradient-to-br from-purple-500 to-pink-500 rounded-t-lg flex items-center justify-center">
                          {item.mediaType === 'audio' ? (
                            <Music className="w-12 h-12 text-white" />
                          ) : (
                            <Video className="w-12 h-12 text-white" />
                          )}
                        </div>
                        <div className="absolute top-3 left-3">
                          <Badge className="bg-gradient-to-r from-yellow-600 to-yellow-500 text-white">
                            <User className="w-3 h-3 mr-1" />
                            {item.author?.fullName || 'Nefes21'}
                          </Badge>
                        </div>
                      </div>
                      
                      <CardContent className="p-4">
                        <h3 className="font-bold text-white mb-2 line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                          {item.description}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-gray-400 text-sm">
                            <User className="w-4 h-4" />
                            <span className="truncate">{item.author?.fullName || 'Nefes21'}</span>
                          </div>
                          {item.durationSeconds && (
                            <div className="flex items-center space-x-1 text-gray-400 text-sm">
                              <Clock className="w-4 h-4" />
                              <span>{Math.floor(item.durationSeconds / 60)}dk</span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-full text-center py-12">
                    <Music className="w-24 h-24 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-400 mb-2">Henüz öne çıkan içerik yok</h3>
                    <p className="text-gray-500">Yakında harika içeriklerle burada olacağız!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}