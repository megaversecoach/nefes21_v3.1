import { useState, useRef, useEffect } from 'react';
import { useParams } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX,
  Clock,
  User,
  Music,
  Headphones,
  RotateCcw,
  RotateCw,
  Plus,
  Share2,
  Heart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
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
  episodes?: MediaItem[];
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
  const [playbackRate, setPlaybackRate] = useState(1);
  
  const queryClient = useQueryClient();

  // Check if user is logged in
  const isLoggedIn = !!localStorage.getItem('authToken');

  // Fetch current podcast if ID provided
  const { data: currentPodcast, isLoading: isCurrentPodcastLoading } = useQuery({
    queryKey: ['media', podcastId],
    queryFn: async () => {
      // Try to fetch by ID first
      if (podcastId && !isNaN(Number(podcastId))) {
        const response = await fetch(`/api/media/${podcastId}`);
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            return result.data as MediaItem;
          }
        }
      }
      
      // If ID fetch fails or podcastId is not a number, try to find by album name
      const episodesResponse = await fetch(`/api/media/episodes?series=${encodeURIComponent(podcastId || '')}`);
      if (!episodesResponse.ok) {
        throw new Error('Podcast serisi bulunamadı');
      }
      const episodesResult = await episodesResponse.json();
      if (!episodesResult.success || !episodesResult.data.length) {
        throw new Error('Bu seride hiç episode bulunamadı');
      }
      
      // Return the first episode of the series
      return episodesResult.data[0] as MediaItem;
    },
    enabled: !!podcastId
  });

  // Fetch all episodes for playlist - get episodes of same series
  const { data: allEpisodes, isLoading: isAllEpisodesLoading } = useQuery({
    queryKey: ['series-episodes', currentPodcast?.title],
    queryFn: async () => {
      if (!currentPodcast?.title) return [];
      
      // Extract series name from current podcast title
      const seriesName = currentPodcast.title.split(' - ')[0]; // Gets "İlişki Sınavı Atölyesi" from "İlişki Sınavı Atölyesi - Episode 1"
      
      const response = await fetch(`/api/media/episodes?series=${encodeURIComponent(seriesName)}`);
      const result = await response.json();
      return result.success ? result.data : [];
    },
    enabled: !!currentPodcast?.title
  });

  // Fetch featured episodes for home view
  const { data: featuredResponse, isLoading: isFeaturedLoading } = useQuery({
    queryKey: ['featured-podcasts'],
    queryFn: () => fetch('/api/featured-podcasts').then(res => res.json()),
    enabled: !podcastId
  });

  // Fetch all podcast series for home view
  const { data: allSeriesResponse, isLoading: isAllSeriesLoading } = useQuery({
    queryKey: ['all-podcast-series'],
    queryFn: () => fetch('/api/podcast-series').then(res => res.json()),
    enabled: !podcastId
  });

  const featuredEpisodes = featuredResponse?.data || [];
  const allSeries = allSeriesResponse?.data || [];

  // Check if current podcast is favorited
  const { data: favoriteStatus } = useQuery({
    queryKey: ['favorite-status', 'podcast', currentPodcast?.id],
    queryFn: async () => {
      if (!currentPodcast?.id || !isLoggedIn) return { isFavorited: false };
      
      const response = await fetch(`/api/favorites/check/podcast/${currentPodcast.id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });
      
      if (!response.ok) return { isFavorited: false };
      const result = await response.json();
      return result.data;
    },
    enabled: !!currentPodcast?.id && isLoggedIn
  });

  // Add to favorites mutation
  const addToFavoritesMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/favorites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          contentType: 'podcast',
          contentId: currentPodcast?.id
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Favorilere eklenemedi');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-status', 'podcast', currentPodcast?.id] });
    }
  });

  // Remove from favorites mutation
  const removeFromFavoritesMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/favorites/podcast/${currentPodcast?.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Favorilerden çıkarılamadı');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-status', 'podcast', currentPodcast?.id] });
    }
  });

  const handleToggleFavorite = () => {
    if (!isLoggedIn) {
      alert('Favorilere eklemek için giriş yapmanız gerekiyor.');
      return;
    }
    
    if (favoriteStatus?.isFavorited) {
      removeFromFavoritesMutation.mutate();
    } else {
      addToFavoritesMutation.mutate();
    }
  };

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
      audioRef.current.playbackRate = playbackRate;
    }
  }, [volume, isMuted, playbackRate]);

  // Skip functions
  const skipBackward = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 15);
    }
  };

  const skipForward = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.min(duration, audioRef.current.currentTime + 15);
    }
  };

  // Playback rate toggle
  const togglePlaybackRate = () => {
    const rates = [1, 1.25, 1.5, 1.75];
    const currentIndex = rates.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % rates.length;
    setPlaybackRate(rates[nextIndex]);
  };

  // WhatsApp share function
  const shareToWhatsApp = () => {
    if (!currentPodcast) return;
    
    const currentUrl = window.location.href;
    const shareText = `🎧 ${currentPodcast.title}\n\n${currentPodcast.author?.fullName || 'Nefes21'} tarafından hazırlanan bu harika podcast'i dinliyorum!\n\n${currentUrl}\n\n#Nefes21 #KişiselGelişim #Podcast`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    
    window.open(whatsappUrl, '_blank');
  };

  // Add to playlist function
  const addToPlaylist = () => {
    if (!currentPodcast) return;
    
    if (!isLoggedIn) {
      alert('Listeye eklemek için giriş yapmanız gerekiyor.');
      return;
    }
    
    // Get existing playlist from localStorage or initialize empty array
    const existingPlaylist = JSON.parse(localStorage.getItem('podcast_playlist') || '[]');
    
    // Check if podcast is already in playlist
    const isAlreadyInPlaylist = existingPlaylist.some((item: MediaItem) => item.id === currentPodcast.id);
    
    if (isAlreadyInPlaylist) {
      alert('Bu podcast zaten çalma listenizde!');
      return;
    }
    
    // Add to playlist
    const updatedPlaylist = [...existingPlaylist, currentPodcast];
    localStorage.setItem('podcast_playlist', JSON.stringify(updatedPlaylist));
    
    alert('Podcast çalma listenize eklendi!');
  };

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
        <div className="flex">
          {/* Main Content */}
          <div className="flex-1">
            {/* Hero Section for Current Podcast */}
            <div className="relative bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900 text-white py-16">
              <div className="absolute inset-0 bg-black/40" />
              <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                  {/* Podcast Cover - Sol tarafta */}
                  <div className="flex justify-center lg:justify-start order-2 lg:order-1">
                    <div className="relative">
                      <img
                        src={currentPodcast.thumbnailUrl || '/placeholder-podcast.jpg'}
                        alt={currentPodcast.title}
                        className="w-80 h-80 object-cover rounded-xl shadow-2xl"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent rounded-xl" />
                    </div>
                  </div>

                  <div className="order-1 lg:order-2">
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
                          <span>
                            {Math.floor(currentPodcast.durationSeconds / 3600)}:
                            {String(Math.floor((currentPodcast.durationSeconds % 3600) / 60)).padStart(2, '0')}:
                            {String(currentPodcast.durationSeconds % 60).padStart(2, '0')}
                          </span>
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

                    {/* Player Controls */}
                    <div className="space-y-4">
                      {/* Skip and Speed Controls - Üst satır */}
                      <div className="flex items-center space-x-2">
                        <Button
                          onClick={skipBackward}
                          variant="outline"
                          size="lg"
                          className="text-gray-900 bg-white/90 border-white hover:bg-white hover:text-black"
                          title="15 saniye geri"
                        >
                          <RotateCcw className="w-5 h-5" />
                          <span className="text-sm ml-1">15</span>
                        </Button>

                        <Button
                          onClick={() => setIsPlaying(!isPlaying)}
                          size="lg"
                          className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-full"
                        >
                          {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                          <span className="ml-2">{isPlaying ? 'Duraklat' : 'Oynat'}</span>
                        </Button>

                        <Button
                          onClick={skipForward}
                          variant="outline"
                          size="lg"
                          className="text-gray-900 bg-white/90 border-white hover:bg-white hover:text-black"
                          title="15 saniye ileri"
                        >
                          <RotateCw className="w-5 h-5" />
                          <span className="text-sm ml-1">15</span>
                        </Button>

                        <Button
                          onClick={togglePlaybackRate}
                          variant="outline"
                          size="lg"
                          className="text-gray-900 bg-white/90 border-white hover:bg-white hover:text-black min-w-[70px]"
                          title="Oynatma hızı"
                        >
                          <span className="text-sm font-medium">{playbackRate}x</span>
                        </Button>
                      </div>
                      
                      {/* Playlist ve Share butonları - Alt satır */}
                      <div className="flex items-center space-x-4">
                        <Button 
                          onClick={addToPlaylist}
                          variant="outline" 
                          size="lg" 
                          className="text-gray-900 bg-white/90 border-white hover:bg-white hover:text-black"
                          title="Çalma listenize ekle"
                        >
                          <Plus className="w-5 h-5 mr-2" />
                          Listeye Ekle
                        </Button>
                        
                        <Button 
                          onClick={shareToWhatsApp}
                          variant="outline" 
                          size="lg" 
                          className="text-gray-900 bg-white/90 border-white hover:bg-white hover:text-black"
                          title="WhatsApp'ta Paylaş"
                        >
                          <Share2 className="w-5 h-5 mr-2" />
                          WhatsApp
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Audio Element */}
            <audio
              ref={audioRef}
              src={currentPodcast.fileUrl || (currentPodcast.episodes?.[0]?.fileUrl ? currentPodcast.episodes[0].fileUrl : '')}
              onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
              onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
              onEnded={() => setIsPlaying(false)}
              preload="metadata"
            />
          </div>

          {/* Right Sidebar - Playlist */}
          <div className="w-80 bg-gray-900 border-l border-gray-800">
            <div className="p-6">
              <h3 className="text-xl font-bold text-white mb-4">Çalma Listesi</h3>
              <div className="space-y-3">
                {allEpisodes && allEpisodes.length > 0 ? (
                  allEpisodes.slice(0, 10).map((episode: MediaItem) => (
                    <Card 
                      key={episode.id} 
                      className={`bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 transition-colors cursor-pointer ${
                        episode.id.toString() === podcastId ? 'ring-2 ring-red-500' : ''
                      }`}
                      onClick={() => window.location.href = `/media/${episode.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3">
                          <img
                            src={episode.thumbnailUrl || '/placeholder-podcast.jpg'}
                            alt={episode.title}
                            className="w-12 h-12 object-cover rounded"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-white font-medium text-sm mb-1 line-clamp-2">
                              {episode.title}
                            </h4>
                            <p className="text-gray-400 text-xs mb-2 line-clamp-1">
                              {episode.author?.fullName || 'Nefes21'}
                            </p>
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              {episode.durationSeconds && (
                                <div className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3" />
                                  <span>
                                    {Math.floor(episode.durationSeconds / 3600)}:
                                    {String(Math.floor((episode.durationSeconds % 3600) / 60)).padStart(2, '0')}:
                                    {String(episode.durationSeconds % 60).padStart(2, '0')}
                                  </span>
                                </div>
                              )}
                              {episode.id.toString() === podcastId && (
                                <Badge className="bg-red-600 text-white text-xs">
                                  Oynatılıyor
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Music className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400 text-sm">Henüz episode bulunamadı</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Home View - Optimized Layout */
        <div className="relative">
          {/* Compact Hero Section */}
          <div className="relative bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900 text-white py-12">
            <div className="absolute inset-0 bg-black/40" />
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
              <h1 className="text-4xl font-bold mb-4">Podcast Hub</h1>
              <p className="text-lg text-gray-300 mb-6 max-w-2xl mx-auto">
                Kişisel gelişim ve farkındalık yolculuğunuzda rehber olan podcast'larımızı keşfedin.
              </p>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Podcast Serileri - En üstte */}
            {allSeries && allSeries.length > 0 && (
              <div className="mb-12">
                <div className="mb-8">
                  <h2 className="text-3xl font-bold text-white mb-2">Podcast Serileri</h2>
                  <p className="text-gray-400">Kategori bazında düzenlenmiş podcast serilerimiz</p>
                </div>

                {/* Kategorilere göre gruplandırılmış seriler */}
                {(() => {
                  // Serileri kategorilere göre gruplandır
                  const categories: { [key: string]: any[] } = {};
                  allSeries.forEach((series: any) => {
                    const category = series.categoryName || 'Diğer';
                    if (!categories[category]) {
                      categories[category] = [];
                    }
                    categories[category].push(series);
                  });

                  return Object.entries(categories).map(([categoryName, seriesList]) => (
                    <div key={categoryName} className="mb-10">
                      <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
                        <div className="w-1 h-6 bg-red-600 mr-3 rounded-full"></div>
                        {categoryName}
                        <span className="ml-3 text-sm text-gray-400 font-normal">
                          ({seriesList.length} seri)
                        </span>
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                        {seriesList.map((series: any) => (
                          <Card 
                            key={`series-${series.id}`} 
                            className="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 transition-all duration-300 group cursor-pointer"
                            onClick={() => window.location.href = `/media/${encodeURIComponent(series.seriesName || series.albumName)}`}
                          >
                            <CardContent className="p-3">
                              <div className="relative mb-3">
                                <img
                                  src={series.seriesImage || series.thumbnailUrl || '/placeholder-podcast.jpg'}
                                  alt={series.seriesName}
                                  className="w-full h-32 object-cover rounded-lg"
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg flex items-center justify-center">
                                  <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white rounded-full">
                                    <Play className="w-4 h-4" />
                                  </Button>
                                </div>
                                {series.isPremium && (
                                  <Badge className="absolute top-2 right-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-xs">
                                    Premium
                                  </Badge>
                                )}
                              </div>
                              
                              <h3 className="text-white font-semibold text-sm mb-2 line-clamp-2">
                                {series.seriesName}
                              </h3>
                              
                              <div className="flex items-center justify-between text-xs text-gray-400">
                                <div className="flex items-center space-x-1">
                                  <Headphones className="w-3 h-3" />
                                  <span>{series.totalEpisodes || 1} bölüm</span>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  ));
                })()}
              </div>
            )}

            {/* Öne Çıkanlar - Alt kısımda, daha kompakt */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Öne Çıkanlar</h2>
              <p className="text-gray-400">En popüler ve öne çıkan podcast'larımız</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {featuredEpisodes && featuredEpisodes.length > 0 ? (
                featuredEpisodes.map((item: MediaItem) => (
                  <Card 
                    key={`featured-${item.id}`} 
                    className="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 transition-all duration-300 group cursor-pointer"
                    onClick={() => window.location.href = `/media/${item.id}`}
                  >
                    <CardContent className="p-3">
                      <div className="relative mb-3">
                        <img
                          src={item.thumbnailUrl || '/placeholder-podcast.jpg'}
                          alt={item.title}
                          className="w-full h-32 object-cover rounded-lg"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg flex items-center justify-center">
                          <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white rounded-full">
                            <Play className="w-4 h-4" />
                          </Button>
                        </div>
                        {item.subscriptionLevel > 0 && (
                          <Badge className="absolute top-2 right-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-xs">
                            Premium
                          </Badge>
                        )}
                      </div>
                      
                      <h3 className="text-white font-semibold text-sm mb-2 line-clamp-2">
                        {item.title}
                      </h3>
                      
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <div className="flex items-center space-x-1">
                          <User className="w-3 h-3" />
                          <span className="truncate">{item.author?.fullName || 'Nefes21'}</span>
                        </div>
                        {item.durationSeconds && (
                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>
                              {Math.floor(item.durationSeconds / 60)}dk
                            </span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="col-span-full text-center py-8">
                  <Music className="w-16 h-16 text-gray-600 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-400 mb-2">Henüz öne çıkan içerik yok</h3>
                  <p className="text-gray-500">Yakında harika içeriklerle burada olacağız!</p>
                </div>
              )}
            </div>


          </div>
        </div>
      )}

      {/* Fixed Bottom Player Controls - Show only when playing */}
      {currentPodcast && (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-sm border-t border-gray-800 p-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center space-x-4">
              {/* Current Track Info */}
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <img
                  src={currentPodcast.thumbnailUrl || '/placeholder-podcast.jpg'}
                  alt={currentPodcast.title}
                  className="w-12 h-12 object-cover rounded"
                />
                <div className="min-w-0">
                  <p className="text-white font-medium truncate">{currentPodcast.title}</p>
                  <p className="text-gray-400 text-sm truncate">{currentPodcast.author?.fullName || 'Nefes21'}</p>
                </div>
              </div>

              {/* Player Controls */}
              <div className="flex items-center space-x-2">
                <Button 
                  onClick={skipBackward}
                  size="sm" 
                  variant="ghost" 
                  className="text-white hover:bg-gray-800"
                  title="15 saniye geri"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="text-xs ml-1">15</span>
                </Button>
                
                <Button
                  onClick={() => setIsPlaying(!isPlaying)}
                  size="sm"
                  className="bg-red-600 hover:bg-red-700 text-white rounded-full w-10 h-10"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                
                <Button 
                  onClick={skipForward}
                  size="sm" 
                  variant="ghost" 
                  className="text-white hover:bg-gray-800"
                  title="15 saniye ileri"
                >
                  <RotateCw className="w-4 h-4" />
                  <span className="text-xs ml-1">15</span>
                </Button>

                {/* Playback Speed */}
                <Button
                  onClick={togglePlaybackRate}
                  size="sm"
                  variant="ghost"
                  className="text-white hover:bg-gray-800 min-w-[45px]"
                  title="Oynatma hızı"
                >
                  <span className="text-xs font-medium">{playbackRate}x</span>
                </Button>

                {/* Favorite Button */}
                {isLoggedIn && currentPodcast && (
                  <Button
                    onClick={handleToggleFavorite}
                    size="sm"
                    variant="ghost"
                    className={`hover:bg-gray-800 ${
                      favoriteStatus?.isFavorited 
                        ? 'text-red-500 hover:text-red-400' 
                        : 'text-white hover:text-red-300'
                    }`}
                    title={favoriteStatus?.isFavorited ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                    disabled={addToFavoritesMutation.isPending || removeFromFavoritesMutation.isPending}
                  >
                    <Heart 
                      className={`w-4 h-4 ${favoriteStatus?.isFavorited ? 'fill-current' : ''}`} 
                    />
                  </Button>
                )}
              </div>

              {/* Volume Control */}
              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => setIsMuted(!isMuted)}
                  size="sm"
                  variant="ghost"
                  className="text-white hover:bg-gray-800"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </Button>
                <div className="w-24">
                  <Slider
                    value={volume}
                    onValueChange={setVolume}
                    max={100}
                    step={1}
                    className="cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}