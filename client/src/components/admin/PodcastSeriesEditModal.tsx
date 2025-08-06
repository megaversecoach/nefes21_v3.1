import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { 
  Upload, 
  Music, 
  Play, 
  Pause,
  Volume2,
  Trash2,
  FolderOpen,
  Link as LinkIcon,
  ImageIcon,
  X,
  Plus,
  List,
  Clock,
  User,
  Hash,
  CheckCircle,
  RefreshCw,
  ArrowRight,
  FilePlus,
  AlertTriangle,
  Edit3
} from 'lucide-react';
import { ObjectStorageMP3Selector } from '@/components/ObjectStorageMP3Selector';

// Episode listesi için yeni component
const ExistingEpisodesList = ({ albumName }: { albumName?: string }) => {
  const { data: episodes = [], isLoading, error, refetch } = useQuery({
    queryKey: ['/api/podcast-series', albumName, 'episodes'],
    queryFn: async () => {
      if (!albumName) return [];
      const response = await fetch(`/api/podcast-series/${encodeURIComponent(albumName)}/episodes`);
      const data = await response.json();
      return data.success ? data.data : [];
    },
    enabled: !!albumName
  });

  const [playingEpisode, setPlayingEpisode] = useState<string | null>(null);
  const [editingPriority, setEditingPriority] = useState<number | null>(null);
  const [priorityValue, setPriorityValue] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  // 🔢 PRIORITY UPDATE MUTATION
  const updatePriorityMutation = useMutation({
    mutationFn: async ({ id, priority }: { id: number; priority: number }) => {
      const response = await apiRequest('PUT', `/api/media/${id}/priority`, { priority });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Episode Sıralaması Güncellendi",
        description: "Episode sıralaması başarıyla değiştirildi",
      });
      setEditingPriority(null);
      setPriorityValue('');
      refetch(); // Listeyi yenile
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: "Episode sıralaması güncellenirken hata oluştu",
        variant: "destructive"
      });
    }
  });

  const handlePriorityEdit = (episodeId: number, currentPriority: number | null) => {
    setEditingPriority(episodeId);
    setPriorityValue(currentPriority?.toString() || '');
  };

  const handlePriorityUpdate = () => {
    if (editingPriority && priorityValue) {
      const priority = parseInt(priorityValue);
      if (!isNaN(priority)) {
        updatePriorityMutation.mutate({ id: editingPriority, priority });
      }
    }
  };

  const handlePriorityCancel = () => {
    setEditingPriority(null);
    setPriorityValue('');
  };

  const toggleEpisodePlay = (episodeId: string, fileUrl: string) => {
    if (playingEpisode === episodeId) {
      // Durdurun
      setPlayingEpisode(null);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    } else {
      // Oynatın
      setPlayingEpisode(episodeId);
      if (audioRef.current) {
        audioRef.current.src = fileUrl;
        audioRef.current.play().catch(console.error);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto mb-4"></div>
        <p className="text-gray-400 text-sm">Episode'lar yükleniyor...</p>
      </div>
    );
  }

  if (error || !episodes.length) {
    return (
      <div className="text-center py-8">
        <Music className="h-12 w-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400 text-sm">Henüz episode bulunamadı</p>
        <p className="text-gray-500 text-xs mt-2">Yeni episode eklemek için yukarıdaki yükleme alanını kullanın</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <audio ref={audioRef} />
      
      <div className="text-sm text-gray-400 mb-4">
        Toplam {episodes.length} episode • {Math.round(episodes.reduce((total: number, ep: any) => {
          const episodeData = ep.media_items || ep;
          return total + (episodeData.durationSeconds || 0);
        }, 0) / 60)} dakika
      </div>

      <div className="grid gap-4">
        {episodes.map((episode: any, index: number) => {
          // Episode data structure fix - handle media_items wrapper
          const episodeData = episode.media_items || episode;
          const episodeId = episodeData.id || episode.id;
          
          return (
            <div key={episodeId} className="bg-gray-700 rounded-lg p-4 border border-gray-600">
              <div className="flex items-start justify-between">
                {/* Episode Bilgileri - Sol */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center space-x-3">
                    <span className="bg-red-600 text-white text-xs px-2 py-1 rounded font-medium">
                      EP {episodeData.episodeNumber || index + 1}
                    </span>
                    
                    {/* 🔢 PRIORITY EDIT UI */}
                    {editingPriority === episodeId ? (
                      <div className="flex items-center space-x-2">
                        <Input
                          type="number"
                          value={priorityValue}
                          onChange={(e) => setPriorityValue(e.target.value)}
                          placeholder="Sıra"
                          className="w-16 h-6 text-xs"
                          autoFocus
                        />
                        <Button
                          size="sm"
                          onClick={handlePriorityUpdate}
                          disabled={updatePriorityMutation.isPending}
                          className="h-6 px-2 text-xs"
                        >
                          {updatePriorityMutation.isPending ? <RefreshCw className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handlePriorityCancel}
                          className="h-6 px-2 text-xs"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <h4 className="text-white font-medium text-sm">
                          {episodeData.title || 'Başlıksız Episode'}
                        </h4>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handlePriorityEdit(episodeId, episodeData.episodePriority)}
                          className="h-6 px-2 text-xs text-gray-400 hover:text-white"
                          title={`Mevcut sıra: ${episodeData.episodePriority || episodeData.episodeNumber || 'Otomatik'}`}
                        >
                          #{episodeData.episodePriority || episodeData.episodeNumber || '?'}
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <p className="text-gray-400 text-xs line-clamp-2">
                    {episodeData.description || 'Açıklama yok'}
                  </p>
                  
                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {Math.floor((episodeData.durationSeconds || 0) / 60)}:{((episodeData.durationSeconds || 0) % 60).toString().padStart(2, '0')}
                    </div>
                    <div className="flex items-center">
                      <Hash className="h-3 w-3 mr-1" />
                      {episodeData.fileSizeMb ? `${parseFloat(episodeData.fileSizeMb).toFixed(1)} MB` : 'N/A'}
                    </div>
                    <div className="flex items-center">
                      <span className={`px-1.5 py-0.5 rounded text-xs ${
                        (episodeData.subscriptionLevel || 0) === 0 
                          ? 'bg-green-900 text-green-300' 
                          : 'bg-yellow-900 text-yellow-300'
                      }`}>
                        {(episodeData.subscriptionLevel || 0) === 0 ? 'Ücretsiz' : `Seviye ${episodeData.subscriptionLevel || 1}`}
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Player Kontrolleri - Sağ */}
                <div className="flex items-center space-x-2 ml-4">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleEpisodePlay(episodeId, episodeData.fileUrl)}
                    className="bg-red-600 hover:bg-red-700 text-white rounded-full w-10 h-10 p-0"
                  >
                    {playingEpisode === episodeId ? 
                      <Pause className="h-4 w-4" /> : 
                      <Play className="h-4 w-4" />
                    }
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-gray-400 hover:text-white"
                    title="Episode'u düzenle"
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-400 hover:text-red-300"
                    title="Episode'u sil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface PodcastEpisode {
  id: number;
  uuid: string;
  title: string;
  description: string;
  fileUrl: string;
  durationSeconds?: number;
  fileSizeMb: string | number;
  episodeNumber?: number;
  aiSummary?: string;
  aiTranscript?: string;
  createdAt: string;
  thumbnailUrl?: string;
  playerBackgroundUrl?: string;
}

interface PodcastSeriesData {
  id: number;
  uuid: string;
  title: string;
  description: string;
  albumName: string;
  status: string;
  isFeatured: boolean;
  isActive: boolean;
  targetAgeGroup: string;
  subscriptionLevel: number;
  totalEpisodes: number;
  totalDurationSeconds: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  authorId: number;
  author: {
    id: number;
    fullName: string;
    email: string;
    profileImage: string;
  };
  primaryCategoryId?: number;
  secondaryCategoryIds: number[];
  episodes: PodcastEpisode[];
}

interface PodcastSeriesEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  seriesData: PodcastSeriesData | null;
}

// Content type seçenekleri (alfabetik sırada)
const CONTENT_TYPES = [
  'ASMR',
  'Atölye',
  'Eğitim',
  'Hikaye',
  'Meditasyon',
  'Müzik',
  'Nefes',
  'Podcast',
  'Röportaj',
  'Sesli Kitap',
  'Şiir',
  'Terapi'
];

// Yaş grubu seçenekleri
const AGE_GROUPS = [
  'genel',
  '12-18',
  '18+',
  '19-26',
  '27-35',
  '36-45',
  '45+'
];

// Zorluk seviyesi seçenekleri
const DIFFICULTY_LEVELS = [
  'Başlangıç',
  'Orta',
  'İleri',
  'Uzman'
];

// Otomatik süre hesaplama fonksiyonu
const calculateDuration = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.src = URL.createObjectURL(file);
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      const minutes = Math.floor(duration / 60);
      const seconds = Math.floor(duration % 60);
      const formattedDuration = `${minutes}:${seconds.toString().padStart(2, '0')}`;
      URL.revokeObjectURL(audio.src); // Memory cleanup
      resolve(formattedDuration);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(audio.src);
      resolve('--:--'); // Hata durumunda default
    };
  });
};

// Resim boyut validasyonu
const validateImageSize = (file: File, callback: (isValid: boolean, dimensions: { width: number; height: number }) => void) => {
  const img = new Image();
  const imageUrl = URL.createObjectURL(file);
  
  img.onload = () => {
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    const isValid = width === 500 && height === 375;
    callback(isValid, { width, height });
    URL.revokeObjectURL(imageUrl);
  };
  
  img.onerror = () => {
    callback(false, { width: 0, height: 0 });
    URL.revokeObjectURL(imageUrl);
  };
  
  img.src = imageUrl;
};

export default function PodcastSeriesEditModal({ isOpen, onClose, seriesData }: PodcastSeriesEditModalProps) {
  // Series-level state (Ortak Bilgiler)
  const [commonPodcastName, setCommonPodcastName] = useState('');
  const [commonPodcastDescription, setCommonPodcastDescription] = useState('');
  const [commonCreator, setCommonCreator] = useState('');
  const [commonContentTypes, setCommonContentTypes] = useState<string[]>(['Podcast']);
  const [commonTargetAgeGroup, setCommonTargetAgeGroup] = useState('genel');
  const [commonPrimaryCategory, setCommonPrimaryCategory] = useState<number | undefined>();
  const [commonSecondaryCategories, setCommonSecondaryCategories] = useState<number[]>([]);
  const [commonTags, setCommonTags] = useState<string[]>([]);
  const [commonDifficultyLevel, setCommonDifficultyLevel] = useState('Başlangıç');
  const [commonIsActive, setCommonIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  
  // Episode-level state
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>([]);
  
  // Series images state
  const [seriesImages, setSeriesImages] = useState<{
    thumbnailFile?: File;
    thumbnailUrl?: string;
    playerImageFile?: File;
    playerImageUrl?: string;
  }>({});

  // Playlist state
  const [selectedPlaylists, setSelectedPlaylists] = useState<string[]>([]);

  // Other state
  const [newTag, setNewTag] = useState('');
  const [isPlaying, setIsPlaying] = useState<{ [key: number]: boolean }>({});
  
  // New episode upload state
  const [newEpisodes, setNewEpisodes] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const playerImageInputRef = useRef<HTMLInputElement>(null);

  // Authors listesini çek
  const { data: authorsResponse, isLoading: authorsLoading, error: authorsError } = useQuery({
    queryKey: ['/api/users/authors'],
    enabled: isOpen
  });
  
  const authorsData = Array.isArray((authorsResponse as any)?.data) ? (authorsResponse as any).data : [];

  // Podcast kategorilerini çek
  const { data: podcastCategoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/podcast-categories'],
    enabled: isOpen
  });
  
  const podcastCategories = Array.isArray((podcastCategoriesData as any)?.data) ? (podcastCategoriesData as any).data : [];

  // Playlist'leri çek
  const { data: playlistsResponse, isLoading: playlistsLoading } = useQuery({
    queryKey: ['/api/playlists'],
    enabled: isOpen
  });
  
  const playlists = Array.isArray((playlistsResponse as any)?.data) ? (playlistsResponse as any).data : [];

  // Form verilerini seriesData'dan doldur
  useEffect(() => {
    if (seriesData && isOpen) {
      console.log('🔍 Setting form data from seriesData:', seriesData);
      console.log('🎵 SeriesData title:', seriesData.title);
      console.log('🎵 SeriesData description:', seriesData.description);
      
      // Form verilerini yükle - title boşsa episodes'dan al
      let podcastTitle = seriesData.title || '';
      let podcastDescription = seriesData.description || '';
      
      // Episodes'ları yükle ve ilk episode'dan title/description al
      if (seriesData.albumName) {
        fetch(`/api/podcast-series/${encodeURIComponent(seriesData.albumName)}/episodes`)
          .then(res => res.json())
          .then(data => {
            if (data.success && data.data && data.data.length > 0) {
              console.log('📝 Loaded episodes for series:', data.data);
              
              const firstEpisode = data.data[0];
              const firstEpisodeData = firstEpisode?.media_items || firstEpisode;
              if (firstEpisodeData) {
                // Title ve description'ı episode'dan AL - her zaman güncelle
                if (firstEpisodeData.title) {
                  podcastTitle = firstEpisodeData.title;
                  setCommonPodcastName(podcastTitle);
                  console.log('📝 Updated title from episode:', podcastTitle);
                }
                if (firstEpisodeData.description) {
                  podcastDescription = firstEpisodeData.description;
                  setCommonPodcastDescription(podcastDescription);
                  console.log('📝 Updated description from episode:', podcastDescription);
                }
                
                // Diğer episode bilgilerini de form'a yükle
                if (firstEpisodeData.targetAgeGroup) {
                  setCommonTargetAgeGroup(firstEpisodeData.targetAgeGroup);
                }
                if (firstEpisodeData.primaryCategoryId) {
                  setCommonPrimaryCategory(firstEpisodeData.primaryCategoryId);
                }
                if (firstEpisodeData.secondaryCategoryIds) {
                  setCommonSecondaryCategories(firstEpisodeData.secondaryCategoryIds);
                }
                if (firstEpisodeData.tags) {
                  setCommonContentTypes(firstEpisodeData.tags);
                }
                setCommonIsActive(firstEpisodeData.isActive !== false);
                setIsFeatured(firstEpisodeData.isFeatured || false);
              }
              
              // Episodes'ları state'e kaydet
              setEpisodes(data.data);
              
              // Playlist yükleme logic'i...
              const firstEpisodeId = firstEpisodeData.id || firstEpisode.id;
              const token = localStorage.getItem('authToken');
              console.log('🔑 Token mevcut mu:', !!token);
              fetch(`/api/media/${firstEpisodeId}/playlists`, {
                headers: {
                  'Authorization': `Bearer ${token}`
                }
              })
                .then(res => {
                  if (res.ok) {
                    return res.json();
                  } else {
                    console.warn('🔑 Playlist auth failed - continuing without playlist data');
                    return { success: false };
                  }
                })
                .then(playlistData => {
                  if (playlistData.success && playlistData.data) {
                    const playlistIds = playlistData.data.map((item: any) => item.playlistId.toString());
                    setSelectedPlaylists(playlistIds);
                    console.log('📝 Loaded existing playlist selections:', playlistIds);
                  }
                })
                .catch(error => {
                  console.warn('❌ Error loading playlist selections (continuing):', error);
                });
            }
          })
          .catch(error => {
            console.warn('⚠️ Episode loading failed, continuing with modal setup:', error?.message || 'Unknown error');
          });
      }
      
      setCommonPodcastName(podcastTitle);
      setCommonPodcastDescription(podcastDescription);
      setCommonCreator(seriesData.author?.fullName || '');
      setCommonContentTypes(seriesData.tags || ['Podcast']);
      setCommonTargetAgeGroup(seriesData.targetAgeGroup || 'genel');
      setCommonIsActive(seriesData.isActive || true);
      setIsFeatured(seriesData.isFeatured || false);
      
      setCommonPrimaryCategory(seriesData.primaryCategoryId);
      setCommonSecondaryCategories(seriesData.secondaryCategoryIds || []);
      setCommonTags(seriesData.tags || []);
      setCommonDifficultyLevel('Başlangıç');
      
      // Series images'ları set et (doğru şekilde)
      console.log('🖼️ SeriesData full object:', seriesData);
      console.log('🖼️ SeriesData.coverImageUrl:', seriesData.coverImageUrl);
      console.log('🖼️ SeriesData.playerBackgroundUrl:', seriesData.playerBackgroundUrl);
      
      // SeriesData'dan direkt alınacak resim URL'leri
      let thumbnailUrl = '';
      let playerImageUrl = '';
      
      // coverImageUrl kontrolü (thumbnail)
      if (seriesData.coverImageUrl && seriesData.coverImageUrl !== 'null' && seriesData.coverImageUrl.trim() !== '') {
        thumbnailUrl = seriesData.coverImageUrl.startsWith('http') 
          ? seriesData.coverImageUrl 
          : `${window.location.origin}${seriesData.coverImageUrl}`;
      }
      
      // playerBackgroundUrl kontrolü
      if (seriesData.playerBackgroundUrl && seriesData.playerBackgroundUrl !== 'null' && seriesData.playerBackgroundUrl.trim() !== '') {
        playerImageUrl = seriesData.playerBackgroundUrl.startsWith('http')
          ? seriesData.playerBackgroundUrl
          : `${window.location.origin}${seriesData.playerBackgroundUrl}`;
      }
      
      console.log('🖼️ Final image URLs set:', { 
        thumbnailUrl, 
        playerImageUrl,
        originalCover: seriesData.coverImageUrl,
        originalPlayerBg: seriesData.playerBackgroundUrl
      });
      
      setSeriesImages({
        thumbnailUrl,
        playerImageUrl
      });
      
      console.log('✅ Form data set successfully');
    }
  }, [seriesData, isOpen]);

  // Tag yönetimi fonksiyonları  
  const handleTagToggle = (tag: string) => {
    setCommonContentTypes(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag);
      } else {
        return [...prev, tag];
      }
    });
  };

  const handleRemoveContentType = (tagToRemove: string) => {
    setCommonContentTypes(prev => prev.filter(tag => tag !== tagToRemove));
  };

  // Serbest etiket ekleme
  const addCustomTag = () => {
    if (newTag.trim() && !commonTags.includes(newTag.trim())) {
      setCommonTags(prev => [...prev, newTag.trim()]);
      setNewTag('');
    }
  };

  const removeCustomTag = (tagToRemove: string) => {
    setCommonTags(prev => prev.filter(tag => tag !== tagToRemove));
  };

  // İkincil kategori toggle
  const handleSecondaryCategoryToggle = (categoryId: number) => {
    setCommonSecondaryCategories(prev => {
      if (prev.includes(categoryId)) {
        return prev.filter(id => id !== categoryId);
      } else {
        return [...prev, categoryId];
      }
    });
  };

  // Playlist toggle
  const togglePlaylistSelection = (playlistId: string) => {
    setSelectedPlaylists(prev => {
      if (prev.includes(playlistId)) {
        return prev.filter(id => id !== playlistId);
      } else {
        return [...prev, playlistId];
      }
    });
  };

  // Episode update fonksiyonu
  const updateEpisode = (episodeId: number, field: string, value: any) => {
    setEpisodes(prev => prev.map(episode => 
      episode.id === episodeId 
        ? { ...episode, [field]: value }
        : episode
    ));
  };

  // Audio player toggle - Fixed async implementation
  const togglePlay = async (episodeId: number, fileUrl: string) => {
    console.log('Play/pause:', fileUrl);
    
    if (!fileUrl) {
      console.warn('No audio URL provided for episode:', episodeId);
      return;
    }

    // Stop any currently playing audio first
    const currentAudio = (window as any).currentAudio;
    if (currentAudio && !currentAudio.paused) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      // Reset all playing states
      setIsPlaying({});
    }

    // Check if this episode is currently playing
    const isCurrentlyPlaying = isPlaying[episodeId];
    
    if (isCurrentlyPlaying) {
      // Stop the current audio
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }
      setIsPlaying(prev => ({
        ...prev,
        [episodeId]: false
      }));
      return;
    }

    try {
      // Create new audio element
      const audio = new Audio(fileUrl);
      
      // Set up event listeners before attempting to play
      audio.oncanplaythrough = async () => {
        try {
          await audio.play();
          console.log('✅ Audio started playing successfully');
          
          // Only set playing state after successful play
          setIsPlaying(prev => ({
            ...prev,
            [episodeId]: true
          }));
        } catch (playError) {
          console.error('Audio play failed after canplaythrough:', playError);
          setIsPlaying(prev => ({
            ...prev,
            [episodeId]: false
          }));
        }
      };
      
      // Handle audio end
      audio.onended = () => {
        console.log('🎵 Audio ended');
        setIsPlaying(prev => ({
          ...prev,
          [episodeId]: false
        }));
      };
      
      // Handle audio errors
      audio.onerror = (err) => {
        console.error('Audio loading error:', err);
        setIsPlaying(prev => ({
          ...prev,
          [episodeId]: false
        }));
      };
      
      // Store global reference
      (window as any).currentAudio = audio;
      
      // Start loading audio (don't auto-play yet)
      audio.load();
      
    } catch (error) {
      console.error('Audio creation failed:', error);
      setIsPlaying(prev => ({
        ...prev,
        [episodeId]: false
      }));
    }
  };

  // Resim upload fonksiyonları - Object Storage'a yükleme
  const handleImageUpload = async (type: 'thumbnail' | 'playerImage', file: File) => {
    console.log(`🖼️ Starting ${type} image upload:`, file.name);
    
    if (!seriesData?.albumName) {
      toast({
        title: 'Hata',
        description: 'Album adı bulunamadı. Resim yüklenemez.',
        variant: 'destructive',
      });
      return;
    }
    
    try {
      // Resim boyutunu kontrol et
      validateImageSize(file, async (isValid, dimensions) => {
        console.log(`🖼️ Image dimensions: ${dimensions.width}x${dimensions.height}, valid: ${isValid}`);
        
        // Önce local preview için URL oluştur
        const previewUrl = URL.createObjectURL(file);
        
        setSeriesImages(prev => ({
          ...prev,
          [`${type}File`]: file,
          [`${type}Url`]: previewUrl
        }));
        
        // Object Storage upload URL al
        const uploadResponse = await fetch('/api/podcast-image-upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            albumName: seriesData.albumName,
            imageType: type,
            fileName: file.name,
            contentType: file.type
          })
        });
        
        if (!uploadResponse.ok) {
          throw new Error(`Upload URL alma hatası: ${uploadResponse.status}`);
        }
        
        const { uploadUrl } = await uploadResponse.json();
        console.log(`🔗 Got upload URL for ${type}:`, uploadUrl);
        
        // Object Storage'a yükle
        const objectUploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': file.type,
          },
          body: file,
        });
        
        if (!objectUploadResponse.ok) {
          throw new Error(`Object Storage upload hatası: ${objectUploadResponse.status}`);
        }
        
        console.log(`✅ ${type} successfully uploaded to Object Storage`);
        
        // Success toast
        if (isValid) {
          toast({
            title: 'Mükemmel!',
            description: `${type === 'thumbnail' ? 'Thumbnail' : 'Player background'} resmi Object Storage'a yüklendi! (${dimensions.width}x${dimensions.height}px)`,
          });
        } else {
          toast({
            title: 'Resim Yüklendi',
            description: `${type === 'thumbnail' ? 'Thumbnail' : 'Player background'} resmi yüklendi. Boyut: ${dimensions.width}x${dimensions.height}px (Önerilen: 500x375px)`,
            variant: 'default',
          });
        }
      });
      
    } catch (error) {
      console.error(`❌ ${type} upload error:`, error);
      toast({
        title: 'Yükleme Hatası',
        description: `${type === 'thumbnail' ? 'Thumbnail' : 'Player background'} resmi yüklenemedi: ${error}`,
        variant: 'destructive',
      });
      
      // Error durumunda preview'i temizle
      setSeriesImages(prev => ({
        ...prev,
        [`${type}File`]: undefined,
        [`${type}Url`]: undefined
      }));
    }
  };

  const removeSeriesImage = (type: 'thumbnail' | 'playerImage') => {
    setSeriesImages(prev => ({
      ...prev,
      [`${type}File`]: undefined,
      [`${type}Url`]: undefined
    }));
  };

  // Yeni episode yükleme dropzone
  const onNewEpisodeDrop = useCallback((acceptedFiles: File[]) => {
    console.log('🎯 NEW EPISODE DROP - Files received:', acceptedFiles.length);
    
    const audioFiles = acceptedFiles.filter(file => file.type.startsWith('audio/'));
    
    if (audioFiles.length === 0) {
      toast({
        title: 'Dosya Hatası',
        description: 'En az bir MP3 dosyası seçmelisiniz',
        variant: 'destructive',
      });
      return;
    }
    
    // Audio dosyalarını işle
    audioFiles.forEach(async (file) => {
      const duration = await calculateDuration(file);
      const newEpisode = {
        id: Date.now() + Math.random(),
        file,
        title: file.name.replace(/\.[^/.]+$/, ''), // Dosya uzantısını kaldır
        description: '',
        duration,
        fileSize: file.size,
        subscriptionLevel: 0,
        isActive: true
      };
      
      setNewEpisodes(prev => [...prev, newEpisode]);
    });
    
    toast({
      title: 'Dosyalar Eklendi',
      description: `${audioFiles.length} yeni episode eklendi`,
    });
  }, [toast]);

  const { getRootProps: getNewEpisodeRootProps, getInputProps: getNewEpisodeInputProps, isDragActive: isNewEpisodeDragActive } = useDropzone({
    onDrop: onNewEpisodeDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg']
    },
    multiple: true,
    maxSize: 5 * 1024 * 1024 * 1024, // 5GB
  });

  // Yeni episode silme
  const removeNewEpisode = (id: number) => {
    setNewEpisodes(prev => prev.filter(ep => ep.id !== id));
  };

  // Yeni episode güncelleme  
  const updateNewEpisode = (id: number, field: string, value: any) => {
    setNewEpisodes(prev => prev.map(ep => 
      ep.id === id ? { ...ep, [field]: value } : ep
    ));
  };

  // Episode silme mutation
  const deleteEpisodeMutation = useMutation({
    mutationFn: async (episodeId: number) => {
      return apiRequest('DELETE', `/api/media/episode/${episodeId}`);
    },
    onSuccess: (data, episodeId) => {
      toast({
        title: 'Başarılı',
        description: 'Episode silindi'
      });
      queryClient.invalidateQueries({ queryKey: ['/api/media/list'] });
      // Local state'den de sil
      setEpisodes(prev => prev.filter(ep => ep.id !== episodeId));
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: 'Episode silinirken hata oluştu',
        variant: 'destructive'
      });
    }
  });

  const deleteEpisode = (episodeId: number) => {
    if (confirm('Bu episode\'u silmek istediğinizden emin misiniz?')) {
      deleteEpisodeMutation.mutate(episodeId);
    }
  };

  // Bireysel episode güncelleme fonksiyonu
  const updateIndividualEpisode = async (episodeId: number, field: string, value: any) => {
    console.log(`🎵 Individual episode update: Episode ${episodeId}, Field: ${field}, Value:`, value);
    
    try {
      const updateData = {
        [field]: value,
        updatedAt: new Date().toISOString()
      };

      const response = await fetch(`/api/media/${episodeId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify(updateData)
      });

      const result = await response.json();
      
      if (result.success) {
        console.log(`✅ Episode ${episodeId} ${field} updated successfully:`, value);
        
        toast({
          title: 'Episode Güncellendi',
          description: `Episode ${field} başarıyla kaydedildi`,
          duration: 2000
        });
      } else {
        console.error(`❌ Episode ${episodeId} ${field} update failed:`, result);
        toast({
          title: 'Kayıt Hatası',
          description: `Episode ${field} kaydedilemedi`,
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error(`❌ Episode ${episodeId} ${field} update error:`, error);
      toast({
        title: 'Bağlantı Hatası',
        description: `Episode güncellenirken hata oluştu`,
        variant: 'destructive'
      });
    }
  };

  // Enhanced update mutation with file upload support
  const updateMutation = useMutation({
    mutationFn: async (updateData: any) => {
      // Episodes state'den ilk episode ID'sini al
      if (!episodes || episodes.length === 0) {
        throw new Error('Bu seriye ait episode bulunamadı. Lütfen sayfa yenileyin.');
      }
      
      const firstEpisodeId = episodes[0].media_items.id;
      const hasNewEpisodes = newEpisodes.length > 0;
      const hasNewImages = seriesImages.thumbnailFile || seriesImages.playerImageFile;
      
      console.log('🔄 Enhanced update - preparing data:', {
        hasNewEpisodes,
        newEpisodeCount: newEpisodes.length,
        hasNewImages,
        regularUpdate: Object.keys(updateData).length
      });

      if (hasNewEpisodes || hasNewImages) {
        // Use FormData for file uploads
        const formData = new FormData();
        
        // Add regular update data as JSON
        formData.append('updates', JSON.stringify(updateData));
        
        // Add new episode files
        newEpisodes.forEach((episode, index) => {
          formData.append('newEpisodes', episode.file);
          // Episode metadata will be handled by backend based on filename
        });
        
        // Add series images
        if (seriesImages.thumbnailFile) {
          formData.append('seriesThumbnail', seriesImages.thumbnailFile);
        }
        if (seriesImages.playerImageFile) {
          formData.append('seriesPlayerImage', seriesImages.playerImageFile);
        }
        
        console.log('📁 Uploading with FormData - files:', {
          newEpisodes: newEpisodes.length,
          hasThumbnail: !!seriesImages.thumbnailFile,
          hasPlayerImage: !!seriesImages.playerImageFile
        });
        
        // Use fetch for FormData upload
        const response = await fetch(`/api/media/${firstEpisodeId}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
          },
          body: formData
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }
        
        return response.json();
      } else {
        // Regular JSON update
        console.log('📝 Regular JSON update');
        const token = localStorage.getItem('authToken');
        console.log('🔑 Token length:', token ? token.length : 'null');
        console.log('🔑 Token preview:', token ? token.substring(0, 20) + '...' : 'null');
        
        const response = await fetch(`/api/media/${firstEpisodeId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }
        
        return response.json();
      }
    },
    onSuccess: (data) => {
      console.log('✅ Update successful:', data);
      
      const newEpisodeCount = data.data?.newEpisodes?.length || 0;
      const message = newEpisodeCount > 0 
        ? `Podcast serisi güncellendi ve ${newEpisodeCount} yeni episode eklendi`
        : 'Podcast serisi güncellendi';
      
      toast({
        title: 'Başarılı',
        description: message
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/media/list'] });
      
      // Clear new episodes after successful upload
      setNewEpisodes([]);
      setSeriesImages({
        thumbnailFile: undefined,
        thumbnailUrl: undefined,
        playerImageFile: undefined,
        playerImageUrl: undefined
      });
      
      onClose();
    },
    onError: (error: any) => {
      console.error('❌ Enhanced update error:', error);
      toast({
        title: 'Hata',
        description: `Güncelleme sırasında hata: ${error.message}`,
        variant: 'destructive'
      });
    }
  });

  const handleSubmit = () => {
    const updateData = {
      title: commonPodcastName,
      description: commonPodcastDescription,
      albumName: seriesData?.albumName, // Backend'den gelen original album name
      creator: commonCreator,
      tags: commonContentTypes,
      targetAgeGroup: commonTargetAgeGroup,
      isActive: commonIsActive,
      isFeatured,
      primaryCategoryId: commonPrimaryCategory,
      secondaryCategoryIds: commonSecondaryCategories,
      customTags: commonTags,
      difficultyLevel: commonDifficultyLevel,
      selectedPlaylists,
      episodes: episodes, // Mevcut episode güncellemeleri
      newEpisodes: newEpisodes, // Yeni eklenen episode'lar
      seriesImages: {
        thumbnailFile: seriesImages.thumbnailFile,
        playerImageFile: seriesImages.playerImageFile
      }
    };

    console.log('🔄 Updating podcast series with data:', updateData);
    console.log('📝 New episodes to upload:', newEpisodes.length);
    updateMutation.mutate(updateData);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-white text-xl">Podcast Serisini Düzenle</DialogTitle>
          <DialogDescription className="text-gray-400">
            {seriesData?.title} serisinin bilgilerini düzenleyin
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Seri Resimleri - ÜST KISIM - TAM GENİŞLİK */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white text-sm flex items-center">
                <ImageIcon className="mr-2 h-4 w-4" />
                Seri Resimleri
              </CardTitle>
              <p className="text-xs text-gray-400 mt-1">Podcast serisi için görsel malzemeler</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Thumbnail Upload - SOL */}
                <div className="space-y-4">
                  <div className="text-center">
                    <Label className="text-white text-sm font-medium block mb-4">📸 Küçük Resim (Thumbnail)</Label>
                    
                    {/* Büyük Thumbnail Gösterimi */}
                    <div className="mb-4">
                      {seriesImages.thumbnailUrl ? (
                        <div className="relative inline-block">
                          <img 
                            src={seriesImages.thumbnailUrl} 
                            alt="Thumbnail" 
                            className="w-48 h-36 object-cover rounded-lg border-2 border-gray-600 shadow-lg"
                            onError={(e) => {
                              console.error('❌ Thumbnail image failed to load:', seriesImages.thumbnailUrl);
                              e.currentTarget.style.display = 'none';
                            }}
                            onLoad={() => console.log('✅ Thumbnail loaded successfully:', seriesImages.thumbnailUrl)}
                          />
                          <Button
                            size="sm"
                            variant="destructive"
                            className="absolute -top-2 -right-2 w-8 h-8 p-0 rounded-full"
                            onClick={() => removeSeriesImage('thumbnail')}
                            title="Thumbnail'i kaldır"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="w-48 h-36 bg-gray-700 rounded-lg border-2 border-dashed border-gray-500 flex flex-col items-center justify-center mx-auto">
                          <ImageIcon className="h-12 w-12 text-gray-400 mb-2" />
                          <span className="text-xs text-gray-400">Thumbnail Yok</span>
                          <span className="text-xs text-gray-500">500x375px önerilen</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Upload Button */}
                    <div className="space-y-2">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload('thumbnail', file);
                        }}
                        className="bg-gray-700 border-gray-600 text-white text-xs"
                      />
                      <p className="text-xs text-gray-400">PNG/JPG, max 5MB • Önerilen: 500x375px</p>
                    </div>
                  </div>
                </div>

                {/* Player Background Upload - SAĞ */}
                <div className="space-y-4">
                  <div className="text-center">
                    <Label className="text-white text-sm font-medium block mb-4">🎵 Player Arkaplan Resmi</Label>
                    
                    {/* Büyük Player Background Gösterimi */}
                    <div className="mb-4">
                      {seriesImages.playerImageUrl ? (
                        <div className="relative inline-block">
                          <img 
                            src={seriesImages.playerImageUrl} 
                            alt="Player Background" 
                            className="w-48 h-36 object-cover rounded-lg border-2 border-gray-600 shadow-lg"
                            onError={(e) => {
                              console.error('❌ Player background image failed to load:', seriesImages.playerImageUrl);
                              e.currentTarget.style.display = 'none';
                            }}
                            onLoad={() => console.log('✅ Player background loaded successfully:', seriesImages.playerImageUrl)}
                          />
                          <Button
                            size="sm"
                            variant="destructive"
                            className="absolute -top-2 -right-2 w-8 h-8 p-0 rounded-full"
                            onClick={() => removeSeriesImage('playerImage')}
                            title="Player arkaplan resmini kaldır"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="w-48 h-36 bg-gray-700 rounded-lg border-2 border-dashed border-gray-500 flex flex-col items-center justify-center mx-auto">
                          <ImageIcon className="h-12 w-12 text-gray-400 mb-2" />
                          <span className="text-xs text-gray-400">Player Resmi Yok</span>
                          <span className="text-xs text-gray-500">500x375px önerilen</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Upload Button */}
                    <div className="space-y-2">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload('playerImage', file);
                        }}
                        className="bg-gray-700 border-gray-600 text-white text-xs"
                      />
                      <p className="text-xs text-gray-400">PNG/JPG, max 5MB • Önerilen: 500x375px</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Playlist Seçimi - ALTTA AYRI CARD */}
          {playlists.length > 0 && (
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <List className="mr-2 h-4 w-4" />
                  Playlist Seçimi
                </CardTitle>
                <p className="text-xs text-gray-400 mt-1">Bu podcast hangi playlist'lerde yer alsın?</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Öne Çıkan Switch */}
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={isFeatured}
                    onCheckedChange={setIsFeatured}
                    className="data-[state=checked]:bg-yellow-600"
                  />
                  <Label className="text-white text-xs">Öne Çıkan Podcast</Label>
                </div>

                {/* Çoklu Playlist Seçimi */}
                <div>
                  <Label className="text-white mb-2 block text-xs">Playlist Seçimi (Çoklu seçim)</Label>
                  <div className="grid grid-cols-1 gap-2 max-h-32 overflow-y-auto bg-gray-700 rounded-lg p-2">
                    {playlists.map((playlist: any) => (
                      <div key={playlist.id} className="flex items-center space-x-2 p-2 bg-gray-800 rounded">
                        <input
                          type="checkbox"
                          id={`playlist-${playlist.id}`}
                          checked={selectedPlaylists.includes(playlist.id.toString())}
                          onChange={() => togglePlaylistSelection(playlist.id.toString())}
                          className="w-3 h-3 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500"
                        />
                        <label 
                          htmlFor={`playlist-${playlist.id}`} 
                          className="text-white text-xs cursor-pointer flex-1"
                        >
                          {playlist.name}
                          {playlist.description && (
                            <span className="text-xs text-gray-400 block">{playlist.description}</span>
                          )}
                        </label>
                      </div>
                    ))}
                  </div>
                  {selectedPlaylists.length > 0 && (
                    <p className="text-xs text-green-400 mt-2">
                      {selectedPlaylists.length} playlist seçildi
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Ortak Metadata */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white text-sm flex items-center">
                <List className="mr-2 h-4 w-4" />
                Podcast Bilgileri
              </CardTitle>
              <p className="text-xs text-gray-400 mt-1">Podcast serisi için temel bilgileri düzenleyin</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Ortak Metadata Alanları */}
              <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
                <h4 className="text-blue-300 text-sm font-medium mb-4">📋 Temel Bilgiler</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="common-creator" className="text-white text-xs">İçerik Üreticisi</Label>
                    <Select value={commonCreator} onValueChange={setCommonCreator}>
                      <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-sm">
                        <SelectValue placeholder="Yazar seçin" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-700 border-gray-600">
                        {user && (
                          <SelectItem value={user.fullName || user.email} className="text-white hover:bg-gray-600">
                            <span className="flex items-center">
                              <User className="h-3 w-3 mr-2 text-green-400" />
                              {user.fullName || user.email} (Mevcut kullanıcı)
                            </span>
                          </SelectItem>
                        )}
                        {authorsData.filter((author: any) => author.id !== user?.id).map((author: any) => (
                          <SelectItem key={author.id} value={author.fullName || author.email} className="text-white hover:bg-gray-600">
                            <span className="flex items-center">
                              <User className="h-3 w-3 mr-2 text-blue-400" />
                              {author.fullName || author.email}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="common-podcast-name" className="text-white text-xs">Podcast Adı</Label>
                    <Input
                      id="common-podcast-name"
                      value={commonPodcastName}
                      onChange={(e) => setCommonPodcastName(e.target.value)}
                      placeholder="Podcast'in genel adını girin"
                      className="bg-gray-700 border-gray-600 text-white text-sm"
                    />
                  </div>
                  
                  <div className="col-span-full">
                    <Label htmlFor="common-podcast-description" className="text-white text-xs">
                      Podcast Açıklaması (max 2000 karakter)
                    </Label>
                    <Textarea
                      id="common-podcast-description"
                      value={commonPodcastDescription}
                      onChange={(e) => {
                        if (e.target.value.length <= 2000) {
                          setCommonPodcastDescription(e.target.value);
                        }
                      }}
                      placeholder="Podcast'in detaylı açıklamasını yazın (maksimum 2000 karakter)..."
                      className="bg-gray-700 border-gray-600 text-white text-sm resize-y min-h-[100px]"
                      rows={4}
                    />
                    <div className="mt-1 text-right">
                      <span className={`text-xs ${
                        commonPodcastDescription.length > 2000 
                          ? 'text-red-400' 
                          : 'text-gray-400'
                      }`}>
                        {commonPodcastDescription.length} / 2000 karakter
                      </span>
                    </div>
                  </div>
                  
                  <div className="col-span-full">
                    <Label className="text-white text-xs">İçerik Türleri (Çoklu Seçim)</Label>
                    <div className="mt-2 space-y-3">
                      {/* Seçilen Tag'ler */}
                      {commonContentTypes.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {commonContentTypes.map((tag) => (
                            <div
                              key={tag}
                              className="bg-red-600 text-white px-2 py-1 rounded-full text-xs flex items-center space-x-1"
                            >
                              <span>{tag}</span>
                              <button
                                onClick={() => handleRemoveContentType(tag)}
                                className="text-red-200 hover:text-white"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Tüm Tag Seçenekleri - Compact Grid */}
                      <div className="grid grid-cols-3 gap-2">
                        {CONTENT_TYPES.map((contentType) => (
                          <button
                            key={contentType}
                            onClick={() => handleTagToggle(contentType)}
                            className={`p-2 text-xs rounded-lg border transition-all ${
                              commonContentTypes.includes(contentType)
                                ? 'bg-red-600 border-red-500 text-white'
                                : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                            }`}
                          >
                            {contentType}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="common-age-group" className="text-white text-xs">Hedef Yaş Grubu</Label>
                    <Select value={commonTargetAgeGroup} onValueChange={setCommonTargetAgeGroup}>
                      <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-sm">
                        <SelectValue placeholder="Yaş grubu seçin" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-700 border-gray-600">
                        {AGE_GROUPS.map((ageGroup) => (
                          <SelectItem key={ageGroup} value={ageGroup} className="text-white hover:bg-gray-600">
                            {ageGroup}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="common-subscription" className="text-white text-xs">Abonelik Seviyesi</Label>
                    <Select value="0" disabled>
                      <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-sm">
                        <SelectValue placeholder="Seviye seçin" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-700 border-gray-600">
                        <SelectItem value="0" className="text-white hover:bg-gray-600">0 - Ücretsiz</SelectItem>
                        <SelectItem value="1" className="text-white hover:bg-gray-600">1 - Temel</SelectItem>
                        <SelectItem value="2" className="text-white hover:bg-gray-600">2 - Standart</SelectItem>
                        <SelectItem value="3" className="text-white hover:bg-gray-600">3 - Premium</SelectItem>
                        <SelectItem value="4" className="text-white hover:bg-gray-600">4 - Pro</SelectItem>
                        <SelectItem value="5" className="text-white hover:bg-gray-600">5 - Elite</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Ana Kategori Seçimi */}
                  <div>
                    <Label className="text-white text-xs">Ana Kategori</Label>
                    <Select value={commonPrimaryCategory?.toString() || ''} onValueChange={(value) => setCommonPrimaryCategory(value ? parseInt(value) : undefined)}>
                      <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-sm">
                        <SelectValue placeholder="Ana kategori seçin" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-700 border-gray-600 z-50" side="bottom" align="start">
                        {categoriesLoading ? (
                          <SelectItem value="loading" className="text-gray-400" disabled>Kategoriler yükleniyor...</SelectItem>
                        ) : podcastCategories.length === 0 ? (
                          <SelectItem value="none" className="text-gray-400" disabled>Kategori bulunamadı</SelectItem>
                        ) : (
                          podcastCategories.map((category: any) => (
                            <SelectItem key={category.id} value={category.id.toString()} className="text-white hover:bg-gray-600">
                              {category.name}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* İkincil Kategoriler (Çoklu Seçim) */}
                  <div className="col-span-full">
                    <Label className="text-white text-xs">İkincil Kategoriler (Çoklu Seçim)</Label>
                    <div className="mt-2 space-y-3">
                      {/* Seçilen Kategoriler */}
                      {commonSecondaryCategories.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {commonSecondaryCategories.map((categoryId) => {
                            const category = podcastCategories.find((cat: any) => cat.id === categoryId);
                            return category ? (
                              <div
                                key={categoryId}
                                className="bg-blue-600 text-white px-2 py-1 rounded-full text-xs flex items-center space-x-1"
                              >
                                <span>{category.name}</span>
                                <button
                                  onClick={() => handleSecondaryCategoryToggle(categoryId)}
                                  className="text-blue-200 hover:text-white"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ) : null;
                          })}
                        </div>
                      )}

                      {/* Kategori Seçenekleri */}
                      {categoriesLoading ? (
                        <p className="text-gray-400 text-xs">Kategoriler yükleniyor...</p>
                      ) : podcastCategories.length === 0 ? (
                        <p className="text-gray-400 text-xs">Kategori bulunamadı</p>
                      ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {podcastCategories.map((category: any) => (
                            <button
                              key={category.id}
                              onClick={() => handleSecondaryCategoryToggle(category.id)}
                              className={`p-2 text-xs rounded-lg border transition-all ${
                                commonSecondaryCategories.includes(category.id)
                                  ? 'bg-blue-600 border-blue-500 text-white'
                                  : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                              }`}
                            >
                              {category.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                  
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={commonIsActive}
                        onCheckedChange={setCommonIsActive}
                        className="data-[state=checked]:bg-red-600"
                      />
                      <Label className="text-white text-xs">Tüm dosyalar aktif</Label>
                    </div>
                    
                    <Button
                      onClick={() => {
                        // Tüm episode'lara ortak bilgileri uygula
                        setEpisodes(prev => prev.map(episode => ({
                          ...episode,
                          title: commonPodcastName || episode.title,
                          description: commonPodcastDescription || episode.description,
                          creator: commonCreator || (episode as any).creator,
                          contentTypes: [...commonContentTypes],
                          targetAgeGroup: commonTargetAgeGroup,
                          subscriptionLevel: 0, // "Tüm Dosyalara Uygula" butonunda da default 0 (Ücretsiz)
                          primaryCategory: commonPrimaryCategory || (episode as any).primaryCategory,
                          secondaryCategories: [...commonSecondaryCategories],
                          tags: commonTags.length > 0 ? [...commonTags] : ((episode as any).tags || []),
                          difficultyLevel: commonDifficultyLevel || (episode as any).difficultyLevel,
                          isActive: commonIsActive
                        })));
                        
                        toast({
                          title: 'Ortak Bilgiler Uygulandı',
                          description: `${episodes.length} MP3 dosyasına ortak metadata uygulandı`
                        });
                      }}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      🔄 Tüm Dosyalara Uygula
                    </Button>
                  </div>
              </div>
            </CardContent>
          </Card>

          {/* Mevcut Episode'ların Düzenlenmesi */}
          {episodes && episodes.length > 0 && (
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <Music className="mr-2 h-4 w-4" />
                  Mevcut Episode'ları Düzenle ({episodes.length})
                </CardTitle>
                <p className="text-xs text-gray-400 mt-1">Her episode'un bireysel ayarlarını değiştirin</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {episodes.map((episode, index) => {
                  // Safe data access with wrapper support
                  const episodeData = episode.media_items || episode;
                  const episodeId = episodeData.id || episode.id;
                  
                  return (
                    <div key={episodeId} className="bg-gray-700 rounded-lg p-4">
                      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                        {/* Sol: Episode Player */}
                        <div className="space-y-4">
                          <div className="bg-gray-600 rounded-lg p-3 text-center">
                            <div className="flex justify-center mb-2">
                              <div className="bg-red-600 rounded-full w-12 h-12 flex items-center justify-center">
                                <Music className="h-5 w-5 text-white" />
                              </div>
                            </div>
                            <h4 className="font-medium text-white text-xs truncate mb-1">
                              {episodeData.title || 'Başlıksız Episode'}
                            </h4>
                            <div className="flex justify-between items-center text-xs text-gray-400">
                              <div className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {episodeData.durationSeconds ? 
                                  `${Math.floor(episodeData.durationSeconds / 60)}:${(episodeData.durationSeconds % 60).toString().padStart(2, '0')}` 
                                  : '0:00'
                                }
                              </div>
                              <div className="flex items-center">
                                <Hash className="h-3 w-3 mr-1" />
                                {episodeData.fileSizeMb ? `${parseFloat(episodeData.fileSizeMb).toFixed(1)} MB` : 'N/A'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Orta: Episode Bilgileri */}
                        <div className="xl:col-span-2 space-y-4">
                          <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-3 mb-4">
                            <p className="text-blue-300 text-xs">
                              <strong>Episode #{index + 1}</strong> - Episode #{episodeData.episodeNumber || index + 1}
                            </p>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <Label className="text-white text-xs">Episode Başlığı</Label>
                                <Input
                                  value={episodeData.title || ''}
                                  onBlur={async (e) => {
                                    // Database'e bireysel episode kayıt
                                    await updateIndividualEpisode(episodeId, 'title', e.target.value);
                                }}
                                onChange={(e) => {
                                  setEpisodes(prev => prev.map(ep => {
                                    const epData = ep.media_items || ep;
                                    const epId = epData.id || ep.id;
                                    return epId === episodeId 
                                      ? { ...ep, media_items: { ...epData, title: e.target.value } }
                                      : ep;
                                  }));
                                }}
                                placeholder="Episode başlığı"
                                className="bg-gray-600 border-gray-500 text-white text-xs mt-1"
                              />
                            </div>

                            <div>
                              <Label className="text-white text-xs">Abonelik Seviyesi</Label>
                              <Select 
                                value={(episodeData.subscriptionLevel || 0).toString()} 
                                onValueChange={async (value) => {
                                  // Database'e bireysel episode kayıt
                                  await updateIndividualEpisode(episodeId, 'subscriptionLevel', parseInt(value));
                                  setEpisodes(prev => prev.map(ep => {
                                    const epData = ep.media_items || ep;
                                    const epId = epData.id || ep.id;
                                    return epId === episodeId 
                                      ? { ...ep, media_items: { ...epData, subscriptionLevel: parseInt(value) } }
                                      : ep;
                                  }));
                                }}
                              >
                                <SelectTrigger className="bg-gray-600 border-gray-500 text-white text-xs mt-1">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-700 border-gray-600">
                                  <SelectItem value="0" className="text-white hover:bg-gray-600">
                                    <div className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                      <span>0 - Ücretsiz</span>
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="1" className="text-white hover:bg-gray-600">
                                    <div className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                      <span>1 - Temel</span>
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="2" className="text-white hover:bg-gray-600">
                                    <div className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                                      <span>2 - Standart</span>
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="3" className="text-white hover:bg-gray-600">
                                    <div className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                      <span>3 - Premium</span>
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="4" className="text-white hover:bg-gray-600">
                                    <div className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                      <span>4 - Pro</span>
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="5" className="text-white hover:bg-gray-600">
                                    <div className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                      <span>5 - Elite</span>
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div>
                            <Label className="text-white text-xs">Episode Açıklaması</Label>
                            <Textarea
                              value={episodeData.description || ''}
                              onBlur={async (e) => {
                                // Database'e bireysel episode kayıt
                                await updateIndividualEpisode(episodeId, 'description', e.target.value);
                              }}
                              onChange={(e) => {
                                setEpisodes(prev => prev.map(ep => {
                                  const epData = ep.media_items || ep;
                                  const epId = epData.id || ep.id;
                                  return epId === episodeId 
                                    ? { ...ep, media_items: { ...epData, description: e.target.value } }
                                    : ep;
                                }));
                              }}
                              placeholder="Episode açıklaması"
                              className="bg-gray-600 border-gray-500 text-white text-xs mt-1"
                              rows={2}
                            />
                          </div>

                          <div>
                            <Label className="text-white text-xs">Object Storage MP3 Dosyası</Label>
                            <ObjectStorageMP3Selector 
                              currentFileUrl={episodeData.fileUrl}
                              onFileSelect={async (selectedFile) => {
                                // Database'e bireysel episode MP3 dosyasını kayıt
                                await updateIndividualEpisode(episodeId, 'fileUrl', selectedFile.streamingUrl);
                                setEpisodes(prev => prev.map(ep => {
                                  const epData = ep.media_items || ep;
                                  const epId = epData.id || ep.id;
                                  return epId === episodeId 
                                    ? { ...ep, media_items: { ...epData, fileUrl: selectedFile.streamingUrl } }
                                    : ep;
                                }));
                              }}
                            />
                          </div>

                          <div>
                            <Label className="text-white text-xs">Durum</Label>
                            <div className="flex items-center space-x-2 h-9 mt-1">
                              <Switch
                                checked={episodeData.isActive}
                                onCheckedChange={async (checked) => {
                                  // Database'e bireysel episode kayıt
                                  await updateIndividualEpisode(episodeId, 'isActive', checked);
                                  setEpisodes(prev => prev.map(ep => {
                                    const epData = ep.media_items || ep;
                                    const epId = epData.id || ep.id;
                                    return epId === episodeId 
                                      ? { ...ep, media_items: { ...epData, isActive: checked } }
                                      : ep;
                                  }));
                                }}
                              />
                              <span className={`text-xs ${episodeData.isActive ? 'text-green-400' : 'text-gray-400'}`}>
                                {episodeData.isActive ? 'Aktif' : 'Pasif'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Sağ: Episode İstatistikleri ve Kontroller */}
                      <div className="space-y-4">
                        <div className="bg-gray-600 rounded-lg p-3">
                          <h4 className="text-white text-xs font-medium mb-2">Episode Bilgileri</h4>
                          <div className="space-y-1 text-xs text-gray-300">
                            <div>ID: {episodeId}</div>
                            <div>Episode: #{episodeData.episodeNumber || index + 1}</div>
                            <div>Durum: {episodeData.status || 'published'}</div>
                            <div>Tür: {episodeData.mediaType || 'audio'}</div>
                          </div>
                        </div>

                        <div className="bg-gray-600 rounded-lg p-3">
                          <h4 className="text-white text-xs font-medium mb-2">Dosya Bilgileri</h4>
                          <div className="space-y-1 text-xs text-gray-300">
                            <div>Boyut: {episodeData.fileSizeMb ? `${parseFloat(episodeData.fileSizeMb).toFixed(1)} MB` : 'N/A'}</div>
                            <div>Format: Audio</div>
                            <div>Süre: {episodeData.durationSeconds ? 
                                `${Math.floor(episodeData.durationSeconds / 60)}:${(episodeData.durationSeconds % 60).toString().padStart(2, '0')}` 
                                : 'Bilinmiyor'
                              }
                            </div>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteEpisode(episodeId)}
                          className="w-full"
                          disabled={deleteEpisodeMutation.isPending}
                        >
                          {deleteEpisodeMutation.isPending ? (
                            <>
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2"></div>
                              Siliniyor...
                            </>
                          ) : (
                            <>
                              <Trash2 className="h-3 w-3 mr-2" />
                              Episode'u Sil
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Yeni Episode Ekleme */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white text-sm flex items-center">
                <FilePlus className="mr-2 h-4 w-4" />
                Yeni Episode Ekle
              </CardTitle>
              <p className="text-xs text-gray-400 mt-1">Bu seriye yeni MP3 dosyaları ekleyin</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Dropzone Alanı */}
              <div
                {...getNewEpisodeRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isNewEpisodeDragActive
                    ? 'border-red-400 bg-red-900/20'
                    : 'border-gray-600 hover:border-gray-500 bg-gray-700/50'
                }`}
              >
                <input {...getNewEpisodeInputProps()} />
                <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <div className="text-white mb-2">
                  {isNewEpisodeDragActive
                    ? 'Dosyaları buraya bırakın...'
                    : 'Yeni MP3 dosyalarını sürükle-bırak veya tıklayın'}
                </div>
                <p className="text-xs text-gray-400">
                  MP3, WAV, FLAC formatları desteklenir • Maksimum 5GB
                </p>
              </div>

              {/* Yeni Eklenen Episode'lar */}
              {newEpisodes.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-white text-sm font-medium flex items-center">
                    <Plus className="mr-2 h-4 w-4" />
                    Yeni Eklenecek Episode'lar ({newEpisodes.length})
                  </h4>
                  
                  {newEpisodes.map((episode) => (
                    <div key={episode.id} className="bg-gray-700 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <Label className="text-white text-xs">Başlık</Label>
                            <Input
                              value={episode.title}
                              onChange={(e) => updateNewEpisode(episode.id, 'title', e.target.value)}
                              placeholder="Episode başlığı"
                              className="bg-gray-600 border-gray-500 text-white text-xs mt-1"
                            />
                          </div>
                          
                          <div>
                            <Label className="text-white text-xs">Açıklama</Label>
                            <Textarea
                              value={episode.description}
                              onChange={(e) => updateNewEpisode(episode.id, 'description', e.target.value)}
                              placeholder="Episode açıklaması"
                              className="bg-gray-600 border-gray-500 text-white text-xs mt-1 resize-none"
                              rows={2}
                            />
                          </div>
                          
                          <div>
                            <Label className="text-white text-xs">Abonelik Seviyesi</Label>
                            <Select 
                              value={episode.subscriptionLevel.toString()}
                              onValueChange={(value) => updateNewEpisode(episode.id, 'subscriptionLevel', parseInt(value))}
                            >
                              <SelectTrigger className="bg-gray-600 border-gray-500 text-white text-xs mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-gray-700 border-gray-600">
                                <SelectItem value="0" className="text-white">0 - Ücretsiz</SelectItem>
                                <SelectItem value="1" className="text-white">1 - Temel</SelectItem>
                                <SelectItem value="2" className="text-white">2 - Standart</SelectItem>
                                <SelectItem value="3" className="text-white">3 - Premium</SelectItem>
                                <SelectItem value="4" className="text-white">4 - Pro</SelectItem>
                                <SelectItem value="5" className="text-white">5 - Elite</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => removeNewEpisode(episode.id)}
                          className="ml-4"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                        <span>Dosya: {episode.file.name}</span>
                        <div className="flex items-center space-x-4">
                          <span>Süre: {episode.duration}</span>
                          <span>Boyut: {(episode.file.size / 1024 / 1024).toFixed(1)} MB</span>
                          <div className="flex items-center space-x-2">
                            <Switch
                              checked={episode.isActive}
                              onCheckedChange={(checked) => updateNewEpisode(episode.id, 'isActive', checked)}
                              className="data-[state=checked]:bg-green-600"
                            />
                            <span>Aktif</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>



          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-700">
            <Button
              onClick={onClose}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              İptal
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={updateMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {updateMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Güncelleniyor...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Güncelle
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}