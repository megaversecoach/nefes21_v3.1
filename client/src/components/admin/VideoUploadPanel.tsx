import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { 
  Upload, 
  Video, 
  Play, 
  Pause,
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
  Monitor,
  Film,
  CheckCircle,
  RefreshCw
} from 'lucide-react';

interface VideoFile {
  id: string;
  file: File;
  title: string;
  description: string;
  creator: string;
  duration: string;
  resolution: string;
  contentType: string; // İçerik türü
  targetAgeGroup: string; // Hedef yaş grubu
  thumbnailFile?: File;
  thumbnailUrl?: string;
  playerImageFile?: File;
  playerImageUrl?: string;
  subscriptionLevel: number; // 0=free, 1-5=paid levels
  isActive: boolean; // Aktif/Pasif durum
  progress: number;
  isUploading: boolean;
  previewUrl?: string;
}

interface VideoPlaylist {
  id: string;
  name: string;
  description: string;
  videos: VideoFile[];
}

// Video content type seçenekleri (alfabetik sırada)
const VIDEO_CONTENT_TYPES = [
  'Animasyon',
  'Atölye',
  'Belgesel',
  'Demo',
  'Eğitim',
  'Görüşme',
  'Hikaye',
  'Kısa Film',
  'Konferans',
  'Meditasyon',
  'Müzik Videosu',
  'Nefes Çalışması',
  'Podcast Video',
  'Sunum',
  'Terapi Seansı',
  'Vlog',
  'Webinar'
];

// Yaş grubu seçenekleri
const AGE_GROUPS = [
  'Genel',
  '12-18',
  '18+',
  '19-26',
  '27-35',
  '36-45',
  '45+'
];

// Otomatik süre hesaplama fonksiyonu (video için)
const calculateVideoDuration = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.onloadedmetadata = () => {
      const duration = video.duration;
      const minutes = Math.floor(duration / 60);
      const seconds = Math.floor(duration % 60);
      const formattedDuration = `${minutes}:${seconds.toString().padStart(2, '0')}`;
      URL.revokeObjectURL(video.src); // Memory cleanup
      resolve(formattedDuration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(video.src);
      resolve('--:--'); // Hata durumunda default
    };
  });
};

export default function VideoUploadPanel() {
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [playlists, setPlaylists] = useState<VideoPlaylist[]>([]);
  const [currentPlaylist, setCurrentPlaylist] = useState<string>('');
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDescription, setPlaylistDescription] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [uploadResults, setUploadResults] = useState<any[]>([]);
  
  // Ortak metadata alanları (tüm MP4'ler için)
  const [commonCreator, setCommonCreator] = useState('');
  const [commonContentType, setCommonContentType] = useState('Eğitim');
  const [commonTargetAgeGroup, setCommonTargetAgeGroup] = useState('Genel');
  const [commonSubscriptionLevel, setCommonSubscriptionLevel] = useState(0);
  const [commonIsActive, setCommonIsActive] = useState(true);

  // Kullanıcı bilgileri ve yazarlar listesi
  const { user } = useAuth();
  const { data: authors = [] } = useQuery({
    queryKey: ['/api/users/authors'],
    select: (data: any) => data?.data || []
  });

  // Mevcut kullanıcının bilgilerini varsayılan olarak ayarla
  useEffect(() => {
    if (user?.fullName && !commonCreator) {
      setCommonCreator(user.fullName);
    }
  }, [user, commonCreator]);
  
  const [uploadMethod, setUploadMethod] = useState<'file' | 'folder' | 'url'>('file');
  const [urlInput, setUrlInput] = useState('');
  const [isPlaying, setIsPlaying] = useState<{ [key: string]: boolean }>({});
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement }>({});
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Klasör yükleme işleme
  const processFolderUpload = useCallback((files: File[]) => {
    const videoFiles = files.filter(file => file.type.startsWith('video/'));
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    // Video dosyaları için thumbnail ve player image otomatik eşleştirme
    const newVideos = videoFiles.map((file, index) => {
      const baseName = file.name.replace(/\.[^/.]+$/, '').toLowerCase();
      
      // Thumbnail arama (thumbnail, thumb, cover gibi kelimeleri içeren)
      const thumbnailFile = imageFiles.find(img => {
        const imgName = img.name.toLowerCase();
        return imgName.includes(baseName) || 
               imgName.includes('thumbnail') || 
               imgName.includes('thumb') || 
               imgName.includes('cover');
      });
      
      // Player image arama (background, bg, player gibi kelimeleri içeren)
      const playerImageFile = imageFiles.find(img => {
        const imgName = img.name.toLowerCase();
        return (imgName.includes(baseName) && (imgName.includes('bg') || imgName.includes('background'))) ||
               imgName.includes('player') ||
               imgName.includes('background');
      });

      return {
        id: `${Date.now()}-${index}`,
        file,
        title: file.name.replace(/\.[^/.]+$/, ''),
        description: '',
        creator: commonCreator || '',
        duration: '',
        resolution: '',
        contentType: commonContentType,
        targetAgeGroup: commonTargetAgeGroup,
        thumbnailFile,
        thumbnailUrl: thumbnailFile ? URL.createObjectURL(thumbnailFile) : undefined,
        playerImageFile,
        playerImageUrl: playerImageFile ? URL.createObjectURL(playerImageFile) : undefined,
        subscriptionLevel: commonSubscriptionLevel,
        isActive: commonIsActive,
        progress: 0,
        isUploading: false,
        previewUrl: URL.createObjectURL(file)
      };
    });
    
    setVideos(prev => [...prev, ...newVideos]);
    
    // Video metadata yükleme - otomatik süre hesaplama
    newVideos.forEach(async (video) => {
      const duration = await calculateVideoDuration(video.file);
      const videoElement = document.createElement('video');
      videoElement.src = video.previewUrl!;
      videoElement.onloadedmetadata = () => {
        const resolution = `${videoElement.videoWidth}x${videoElement.videoHeight}`;
        
        setVideos(prev => 
          prev.map(v => 
            v.id === video.id 
              ? { 
                  ...v, 
                  duration,
                  resolution
                }
              : v
          )
        );
      };
    });

    toast({
      title: 'Başarılı',
      description: `${videoFiles.length} video dosyası yüklendi. ${imageFiles.length} görsel dosyası otomatik eşleştirildi.`,
    });
  }, [toast]);

  // Dosya kabul etme konfigürasyonu
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newVideos = acceptedFiles
      .filter(file => file.type.startsWith('video/'))
      .map((file, index) => ({
        id: `${Date.now()}-${index}`,
        file,
        title: file.name.replace(/\.[^/.]+$/, ''),
        description: '',
        creator: commonCreator || '',
        duration: '',
        resolution: '',
        contentType: commonContentType,
        targetAgeGroup: commonTargetAgeGroup,
        subscriptionLevel: commonSubscriptionLevel,
        isActive: commonIsActive,
        progress: 0,
        isUploading: false,
        previewUrl: URL.createObjectURL(file)
      }));
    
    setVideos(prev => [...prev, ...newVideos]);
    
    // Video dosyalarının metadata'sını al - otomatik süre hesaplama
    newVideos.forEach(async (video) => {
      const duration = await calculateVideoDuration(video.file);
      const videoElement = document.createElement('video');
      videoElement.src = video.previewUrl!;
      videoElement.onloadedmetadata = () => {
        const resolution = `${videoElement.videoWidth}x${videoElement.videoHeight}`;
        
        setVideos(prev => 
          prev.map(v => 
            v.id === video.id 
              ? { 
                  ...v, 
                  duration,
                  resolution
                }
              : v
          )
        );
      };
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm', '.mkv']
    },
    multiple: true
  });

  // Video yükleme mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return await apiRequest('POST', '/api/videos/upload', formData);
    },
    onSuccess: (response) => {
      console.log('Video upload response:', response);
      setUploadResults(response.data || []);
      setShowSuccessModal(true);
      setVideos([]);
      queryClient.invalidateQueries({ queryKey: ['videos'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Yükleme başarısız',
        variant: 'destructive',
      });
    }
  });

  // Playlist oluşturma
  const createPlaylist = () => {
    if (!playlistName.trim()) {
      toast({
        title: 'Uyarı',
        description: 'Playlist adı gerekli',
        variant: 'destructive',
      });
      return;
    }

    const newPlaylist: VideoPlaylist = {
      id: Date.now().toString(),
      name: playlistName,
      description: playlistDescription,
      videos: []
    };

    setPlaylists(prev => [...prev, newPlaylist]);
    setCurrentPlaylist(newPlaylist.id);
    setPlaylistName('');
    setPlaylistDescription('');
    
    toast({
      title: 'Başarılı',
      description: 'Video playlist oluşturuldu',
    });
  };

  // Video bilgilerini güncelleme
  const updateVideo = (id: string, field: keyof VideoFile, value: any) => {
    setVideos(prev => 
      prev.map(v => v.id === id ? { ...v, [field]: value } : v)
    );
  };

  // Resim yükleme
  const handleImageUpload = (videoId: string, type: 'thumbnail' | 'playerImage', file: File) => {
    const imageUrl = URL.createObjectURL(file);
    updateVideo(videoId, type === 'thumbnail' ? 'thumbnailFile' : 'playerImageFile', file);
    updateVideo(videoId, type === 'thumbnail' ? 'thumbnailUrl' : 'playerImageUrl', imageUrl);
  };

  // Video silme
  const removeVideo = (id: string) => {
    setVideos(prev => prev.filter(v => v.id !== id));
  };

  // Video çalma/durdurma
  const togglePlay = (id: string, file: File) => {
    const videoRef = videoRefs.current[id];
    
    if (videoRef) {
      if (isPlaying[id]) {
        videoRef.pause();
      } else {
        videoRef.play();
      }
    }
    
    setIsPlaying(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Thumbnail oluşturma
  const generateThumbnail = (videoId: string, file: File) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.currentTime = 3; // 3. saniyeden thumbnail
    
    video.onloadedmetadata = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      video.onseeked = () => {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0);
          canvas.toBlob((blob) => {
            if (blob) {
              const thumbnailFile = new File([blob], `${file.name}_thumbnail.jpg`, { type: 'image/jpeg' });
              handleImageUpload(videoId, 'thumbnail', thumbnailFile);
              toast({
                title: 'Başarılı',
                description: 'Otomatik thumbnail oluşturuldu',
              });
            }
          }, 'image/jpeg', 0.8);
        }
      };
    };
  };

  // Form gönderme
  const handleSubmit = async () => {
    if (videos.length === 0) {
      toast({
        title: 'Uyarı',
        description: 'En az bir video dosyası ekleyin',
        variant: 'destructive',
      });
      return;
    }

    const formData = new FormData();
    
    videos.forEach((video, index) => {
      formData.append(`videos[${index}][file]`, video.file);
      formData.append(`videos[${index}][title]`, video.title);
      formData.append(`videos[${index}][description]`, video.description);
      formData.append(`videos[${index}][creator]`, video.creator);
      formData.append(`videos[${index}][duration]`, video.duration);
      formData.append(`videos[${index}][resolution]`, video.resolution);
      formData.append(`videos[${index}][contentType]`, video.contentType);
      formData.append(`videos[${index}][targetAgeGroup]`, video.targetAgeGroup);
      formData.append(`videos[${index}][subscriptionLevel]`, video.subscriptionLevel.toString());
      formData.append(`videos[${index}][isActive]`, video.isActive.toString());
      
      if (video.thumbnailFile) {
        formData.append(`videos[${index}][thumbnail]`, video.thumbnailFile);
      }
      if (video.playerImageFile) {
        formData.append(`videos[${index}][playerImage]`, video.playerImageFile);
      }
    });

    if (currentPlaylist) {
      const playlist = playlists.find(p => p.id === currentPlaylist);
      if (playlist) {
        formData.append('playlistName', playlist.name);
        formData.append('playlistDescription', playlist.description);
      }
    }

    uploadMutation.mutate(formData);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Video className="mr-2 h-5 w-5" />
            Video Yükleme ve Yönetimi
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Yükleme Methodları */}
          <Tabs value={uploadMethod} onValueChange={(v) => setUploadMethod(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-gray-800">
              <TabsTrigger value="file" className="text-white data-[state=active]:bg-red-600">
                Dosya Yükle
              </TabsTrigger>
              <TabsTrigger value="folder" className="text-white data-[state=active]:bg-red-600">
                Klasör Yükle
              </TabsTrigger>
              <TabsTrigger value="url" className="text-white data-[state=active]:bg-red-600">
                URL'den Yükle
              </TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="space-y-4">
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive 
                    ? 'border-red-500 bg-red-500/10' 
                    : 'border-gray-600 hover:border-red-500 hover:bg-red-500/5'
                }`}
              >
                <input {...getInputProps()} />
                <Video className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-lg text-white mb-2">
                  {isDragActive ? 'Video dosyalarını buraya bırakın...' : 'Video dosyalarını sürükleyip bırakın'}
                </p>
                <p className="text-sm text-gray-400 mb-4">
                  veya dosya seçmek için tıklayın
                </p>
                <p className="text-xs text-gray-500">
                  Desteklenen formatlar: MP4, AVI, MOV, WMV, FLV, WebM, MKV
                </p>
              </div>
            </TabsContent>

            <TabsContent value="folder" className="space-y-4">
              <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center">
                <FolderOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-lg text-white mb-4">Video Klasörü Seçin</p>
                <Button
                  onClick={() => folderInputRef.current?.click()}
                  className="bg-red-600 hover:bg-red-700"
                >
                  <FolderOpen className="mr-2 h-4 w-4" />
                  Klasör Seç
                </Button>
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  {...({ webkitdirectory: 'true' } as any)}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    processFolderUpload(files);
                  }}
                  className="hidden"
                  accept="video/*,image/*"
                />
              </div>
            </TabsContent>

            <TabsContent value="url" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="video-url-input" className="text-white">Video URL'si</Label>
                  <Input
                    id="video-url-input"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/video.mp4"
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>
                <Button
                  onClick={() => {
                    toast({
                      title: 'Bilgi',
                      description: 'URL yükleme özelliği yakında aktif olacak',
                    });
                  }}
                  className="bg-red-600 hover:bg-red-700"
                >
                  <LinkIcon className="mr-2 h-4 w-4" />
                  URL'den Yükle
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          {/* Playlist Oluşturma ve Ortak Metadata */}
          {videos.length > 0 && (
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <List className="mr-2 h-4 w-4" />
                  Playlist Oluştur ve Ortak Bilgiler
                </CardTitle>
                <p className="text-xs text-gray-400 mt-1">Tüm MP4 dosyaları için ortak bilgileri tek seferde girin</p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Ortak Metadata Alanları */}
                <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
                  <h4 className="text-blue-300 text-sm font-medium mb-4">📋 Tüm MP4'ler için Ortak Bilgiler</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <Label htmlFor="video-common-creator" className="text-white text-xs">İçerik Üreticisi</Label>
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
                          {authors.filter((author: any) => author.id !== user?.id).map((author: any) => (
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
                      <Label htmlFor="video-common-content-type" className="text-white text-xs">İçerik Türü</Label>
                      <Select value={commonContentType} onValueChange={setCommonContentType}>
                        <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-sm">
                          <SelectValue placeholder="Tür seçin" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                          {VIDEO_CONTENT_TYPES.map((type) => (
                            <SelectItem key={type} value={type} className="text-white hover:bg-gray-600">
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="video-common-age-group" className="text-white text-xs">Hedef Yaş Grubu</Label>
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
                      <Label htmlFor="video-common-subscription" className="text-white text-xs">Abonelik Seviyesi</Label>
                      <Select value={commonSubscriptionLevel.toString()} onValueChange={(value) => setCommonSubscriptionLevel(parseInt(value))}>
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
                        // Tüm video'lara ortak bilgileri uygula
                        setVideos(prev => prev.map(video => ({
                          ...video,
                          creator: commonCreator || video.creator,
                          contentType: commonContentType,
                          targetAgeGroup: commonTargetAgeGroup,
                          subscriptionLevel: commonSubscriptionLevel,
                          isActive: commonIsActive
                        })));
                        
                        toast({
                          title: 'Ortak Bilgiler Uygulandı',
                          description: `${videos.length} MP4 dosyasına ortak metadata uygulandı`
                        });
                      }}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      🔄 Tüm Dosyalara Uygula
                    </Button>
                  </div>
                </div>

                {/* Playlist Bilgileri */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="video-playlist-name" className="text-white">Playlist Adı</Label>
                    <Input
                      id="video-playlist-name"
                      value={playlistName}
                      onChange={(e) => setPlaylistName(e.target.value)}
                      placeholder="Yeni Video Playlist"
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="video-playlist-desc" className="text-white">Açıklama</Label>
                    <Input
                      id="video-playlist-desc"
                      value={playlistDescription}
                      onChange={(e) => setPlaylistDescription(e.target.value)}
                      placeholder="Playlist açıklaması"
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                  </div>
                </div>
                
                <Button
                  onClick={createPlaylist}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Video Playlist Oluştur
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Yüklenen Video Dosyaları */}
          {videos.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <Video className="mr-2 h-5 w-5" />
                Yüklenen Video Dosyaları ({videos.length})
              </h3>

              <div className="grid gap-6">
                {videos.map((video) => (
                  <Card key={video.id} className="bg-gray-800 border-gray-600">
                    <CardContent className="p-4">
                      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                        {/* Sol: Video Önizleme */}
                        <div className="space-y-4">
                          <div className="relative">
                            <video
                              ref={(el) => { if (el) videoRefs.current[video.id] = el; }}
                              src={video.previewUrl}
                              className="w-full h-32 object-cover rounded-lg bg-black"
                              onPlay={() => setIsPlaying(prev => ({ ...prev, [video.id]: true }))}
                              onPause={() => setIsPlaying(prev => ({ ...prev, [video.id]: false }))}
                              onEnded={() => setIsPlaying(prev => ({ ...prev, [video.id]: false }))}
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => togglePlay(video.id, video.file)}
                                className="bg-black/50 text-white hover:bg-black/70 rounded-full w-12 h-12"
                              >
                                {isPlaying[video.id] ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                              </Button>
                            </div>
                          </div>
                          
                          <div className="flex justify-between items-center">
                            <h4 className="font-medium text-white text-sm truncate">{video.file.name}</h4>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeVideo(video.id)}
                              className="text-red-400 hover:bg-red-900/20"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>

                          <div className="space-y-2 text-xs text-gray-400">
                            {video.duration && (
                              <div className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {video.duration}
                              </div>
                            )}
                            {video.resolution && (
                              <div className="flex items-center">
                                <Monitor className="h-3 w-3 mr-1" />
                                {video.resolution}
                              </div>
                            )}
                            <div className="flex items-center">
                              <Hash className="h-3 w-3 mr-1" />
                              {(video.file.size / 1024 / 1024).toFixed(1)} MB
                            </div>
                          </div>
                        </div>

                        {/* Orta: Video Bilgileri */}
                        <div className="xl:col-span-2 space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor={`video-title-${video.id}`} className="text-white text-xs">Video Başlığı</Label>
                              <Input
                                id={`video-title-${video.id}`}
                                value={video.title}
                                onChange={(e) => updateVideo(video.id, 'title', e.target.value)}
                                className="bg-gray-700 border-gray-600 text-white text-sm"
                              />
                            </div>





                            <div>
                              <Label htmlFor={`video-active-${video.id}`} className="text-white text-xs">Durum</Label>
                              <div className="flex items-center space-x-2 h-9">
                                <Switch
                                  id={`video-active-${video.id}`}
                                  checked={video.isActive}
                                  onCheckedChange={(checked) => updateVideo(video.id, 'isActive', checked)}
                                />
                                <span className={`text-xs ${video.isActive ? 'text-green-400' : 'text-gray-400'}`}>
                                  {video.isActive ? 'Aktif' : 'Pasif'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div>
                            <Label htmlFor={`video-description-${video.id}`} className="text-white text-xs">Video Açıklaması</Label>
                            <Textarea
                              id={`video-description-${video.id}`}
                              value={video.description}
                              onChange={(e) => updateVideo(video.id, 'description', e.target.value)}
                              placeholder="Video hakkında detaylı açıklama..."
                              className="bg-gray-700 border-gray-600 text-white text-sm resize-none"
                              rows={4}
                            />
                          </div>

                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => generateThumbnail(video.id, video.file)}
                              className="border-blue-600 text-blue-400 hover:bg-blue-900/20"
                            >
                              <Film className="mr-2 h-3 w-3" />
                              Auto Thumbnail
                            </Button>
                          </div>
                        </div>

                        {/* Sağ: Resim Yönetimi */}
                        <div className="space-y-4">
                          {/* Thumbnail */}
                          <div>
                            <Label className="text-white text-xs mb-2 block">Küçük Resim (Thumbnail)</Label>
                            <div className="relative">
                              {video.thumbnailUrl ? (
                                <div className="relative group">
                                  <img
                                    src={video.thumbnailUrl}
                                    alt="Thumbnail"
                                    className="w-full h-20 object-cover rounded-lg"
                                  />
                                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => updateVideo(video.id, 'thumbnailFile', undefined)}
                                      className="text-red-400"
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div
                                  className="w-full h-20 border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center cursor-pointer hover:border-red-500 transition-colors"
                                  onClick={() => {
                                    const input = document.createElement('input');
                                    input.type = 'file';
                                    input.accept = 'image/*';
                                    input.onchange = (e) => {
                                      const file = (e.target as HTMLInputElement).files?.[0];
                                      if (file) handleImageUpload(video.id, 'thumbnail', file);
                                    };
                                    input.click();
                                  }}
                                >
                                  <div className="text-center">
                                    <ImageIcon className="mx-auto h-4 w-4 text-gray-400 mb-1" />
                                    <p className="text-xs text-gray-400">Thumbnail</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Player Background */}
                          <div>
                            <Label className="text-white text-xs mb-2 block">Player Arka Plan</Label>
                            <div className="relative">
                              {video.playerImageUrl ? (
                                <div className="relative group">
                                  <img
                                    src={video.playerImageUrl}
                                    alt="Player Background"
                                    className="w-full h-20 object-cover rounded-lg"
                                  />
                                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => updateVideo(video.id, 'playerImageFile', undefined)}
                                      className="text-red-400"
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div
                                  className="w-full h-20 border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center cursor-pointer hover:border-red-500 transition-colors"
                                  onClick={() => {
                                    const input = document.createElement('input');
                                    input.type = 'file';
                                    input.accept = 'image/*';
                                    input.onchange = (e) => {
                                      const file = (e.target as HTMLInputElement).files?.[0];
                                      if (file) handleImageUpload(video.id, 'playerImage', file);
                                    };
                                    input.click();
                                  }}
                                >
                                  <div className="text-center">
                                    <ImageIcon className="mx-auto h-4 w-4 text-gray-400 mb-1" />
                                    <p className="text-xs text-gray-400">Player BG</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Yükleme Butonu */}
              <div className="flex justify-end space-x-4">
                <Button
                  variant="outline"
                  onClick={() => setVideos([])}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  Temizle
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={uploadMutation.isPending}
                  className="bg-red-600 hover:bg-red-700 min-w-[120px]"
                >
                  {uploadMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Yükleniyor...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Video Yükle ({videos.length})
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Başarı Modal */}
      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="bg-gray-800 border-gray-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-400">
              <CheckCircle className="h-5 w-5" />
              Yükleme Başarılı!
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              {uploadResults.length > 0 ? (
                <>
                  <strong>{uploadResults.length}</strong> video dosyası başarıyla yüklendi ve Object Storage'a kaydedildi.
                </>
              ) : (
                'Video(lar) başarıyla yüklendi ve sisteme kaydedildi.'
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 mt-6">
            <Button
              onClick={() => {
                setShowSuccessModal(false);
                // Yeni içerik yükleme için mevcut formu temizle
                setVideos([]);
                setUploadResults([]);
              }}
              className="bg-blue-600 hover:bg-blue-700 flex items-center justify-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Yeni İçerik Yükle
            </Button>

            <Button
              onClick={() => {
                setShowSuccessModal(false);
                // Video listesi sayfasına geçiş
                if (window.location.hash.includes('video-upload')) {
                  window.location.hash = '#video-list';
                }
              }}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-700 flex items-center justify-center gap-2"
            >
              <Film className="h-4 w-4" />
              Video Listesi
            </Button>
          </div>

          {/* Yüklenen dosya detayları */}
          {uploadResults.length > 0 && (
            <div className="mt-4 p-3 bg-gray-700 rounded-lg">
              <h4 className="text-sm font-medium text-gray-200 mb-2">Yüklenen Dosyalar:</h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {uploadResults.map((result: any, index: number) => (
                  <div key={index} className="text-xs text-gray-300 flex items-center gap-2">
                    <Video className="h-3 w-3" />
                    <span className="truncate">{result.title || `Dosya ${index + 1}`}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}