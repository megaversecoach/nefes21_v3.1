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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  ArrowRight
} from 'lucide-react';
import { FolderPreview } from '@/components/media/FolderPreview';

interface PodcastFile {
  id: string;
  file: File;
  title: string;
  description: string;
  creator: string;
  duration: string;
  contentTypes: string[]; // Çoklu içerik türleri
  targetAgeGroup: string; // Hedef yaş grubu
  subscriptionLevel: number; // 0=free, 1-5=paid levels
  isActive: boolean; // Aktif/Pasif durum
  primaryCategory?: number; // Ana kategori ID
  secondaryCategories: number[]; // İkincil kategoriler
  tags: string[]; // Serbest etiketler
  seriesName?: string; // Dizi adı
  episodeNumber?: number; // Bölüm numarası
  seasonNumber?: number; // Sezon numarası
  difficultyLevel?: string; // Zorluk seviyesi
  progress: number;
  isUploading: boolean;
}

interface SeriesImages {
  thumbnailFile?: File;
  thumbnailUrl?: string;
  playerImageFile?: File;
  playerImageUrl?: string;
}

interface Playlist {
  id: string;
  name: string;
  description: string;
  podcasts: PodcastFile[];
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

export default function PodcastUploadPanel() {
  const [podcasts, setPodcasts] = useState<PodcastFile[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [currentPlaylist, setCurrentPlaylist] = useState<string>('');
  const [selectedPlaylists, setSelectedPlaylists] = useState<string[]>([]);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDescription, setPlaylistDescription] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [uploadResults, setUploadResults] = useState<any[]>([]);
  
  // Ortak metadata alanları (tüm MP3'ler için)
  const [commonCreator, setCommonCreator] = useState('');
  const [commonPodcastName, setCommonPodcastName] = useState('');
  const [commonPodcastDescription, setCommonPodcastDescription] = useState('');
  const [commonContentTypes, setCommonContentTypes] = useState<string[]>(['Podcast']);
  const [commonTargetAgeGroup, setCommonTargetAgeGroup] = useState('genel');
  const [commonSubscriptionLevel, setCommonSubscriptionLevel] = useState(0);
  const [commonIsActive, setCommonIsActive] = useState(true);
  
  // Kategori ve etiketleme alanları
  const [commonPrimaryCategory, setCommonPrimaryCategory] = useState<number | undefined>();
  const [commonSecondaryCategories, setCommonSecondaryCategories] = useState<number[]>([]);
  const [commonTags, setCommonTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [commonSeriesName, setCommonSeriesName] = useState('');
  const [commonDifficultyLevel, setCommonDifficultyLevel] = useState('Başlangıç');
  // showFolderPreview ve folderFiles state'leri kaldırıldı - Doğrudan yükleme
  
  // Debug useEffect'leri kaldırıldı
  const [urlInput, setUrlInput] = useState('');
  const [uploadMethod, setUploadMethod] = useState<'file' | 'folder' | 'url'>('file');

  // Kullanıcı bilgileri ve yazarlar listesi
  const { user } = useAuth();
  const { data: authors = [] } = useQuery({
    queryKey: ['/api/users/authors'],
    select: (data: any) => data?.data || []
  });

  // Podcast kategorilerini getir
  const { data: podcastCategories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/podcast-categories'],
    select: (data: any) => {
      console.log('🔍 Categories API response:', data);
      console.log('🔍 Categories data:', data?.data);
      console.log('🔍 Categories count:', data?.data?.length);
      return data?.data || [];
    }
  });

  // Database'den playlist'leri getir
  const { data: dbPlaylists = [], isLoading: playlistsLoading, refetch: refetchPlaylists } = useQuery({
    queryKey: ['/api/playlists'],
    select: (data: any) => data?.data || []
  });

  // Mevcut kullanıcının bilgilerini varsayılan olarak ayarla
  useEffect(() => {
    if (user?.fullName && !commonCreator) {
      setCommonCreator(user.fullName);
    }
  }, [user, commonCreator]);

  // Database playlist'leri local state ile senkronize et
  useEffect(() => {
    if (dbPlaylists.length > 0) {
      const mappedPlaylists = dbPlaylists.map((playlist: any) => ({
        id: playlist.id.toString(),
        name: playlist.name,
        description: playlist.description || '',
        podcasts: [] // Local podcasts state'i ile senkronizasyon
      }));
      setPlaylists(mappedPlaylists);
    }
  }, [dbPlaylists]);
  
  const [isPlaying, setIsPlaying] = useState<{ [key: string]: boolean }>({});
  const [seriesImages, setSeriesImages] = useState<SeriesImages>({});
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  // Serbest etiket ekleme
  const handleAddTag = () => {
    if (newTag.trim() && !commonTags.includes(newTag.trim())) {
      setCommonTags(prev => [...prev, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setCommonTags(prev => prev.filter(tag => tag !== tagToRemove));
  };

  const handleRemoveContentType = (typeToRemove: string) => {
    setCommonContentTypes(prev => prev.filter(type => type !== typeToRemove));
  };

  // Çoklu playlist seçim fonksiyonu
  const togglePlaylistSelection = (playlistId: string) => {
    setSelectedPlaylists(prev => {
      if (prev.includes(playlistId)) {
        return prev.filter(id => id !== playlistId);
      } else {
        return [...prev, playlistId];
      }
    });
  };

  // Kategori seçim fonksiyonları
  const handleSecondaryCategoryToggle = (categoryId: number) => {
    setCommonSecondaryCategories(prev => {
      if (prev.includes(categoryId)) {
        return prev.filter(id => id !== categoryId);
      } else {
        return [...prev, categoryId];
      }
    });
  };



  // Klasör yükleme işleme
  const processFolderUpload = useCallback((files: File[]) => {
    console.log('🚀 processFolderUpload called with', files.length, 'files');
    console.log('🚀 Current podcasts state before processing:', podcasts.length);
    console.log('🚀 Current common metadata:', { commonCreator, commonContentTypes, commonTargetAgeGroup, commonSubscriptionLevel, commonIsActive });
    
    const audioFiles = files.filter(file => file.type.startsWith('audio/'));
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    console.log('🎵 Audio files:', audioFiles.length, '🖼️ Image files:', imageFiles.length);
    
    // Resim atama mantığı: 2 resim varsa yazısızı thumbnail, yazılısı player background
    let thumbnailFile: File | undefined;
    let playerImageFile: File | undefined;
    
    if (imageFiles.length === 2) {
      // 2 resim varsa: yazısızı thumbnail, yazılısı player background
      const sortedImages = imageFiles.sort((a, b) => {
        const aBaseName = a.name.replace(/\.(jpg|jpeg|png|gif|webp)$/i, '');
        const bBaseName = b.name.replace(/\.(jpg|jpeg|png|gif|webp)$/i, '');
        
        const aHasText = /[a-zA-ZğüşıöçĞÜŞİÖÇ]/.test(aBaseName);
        const bHasText = /[a-zA-ZğüşıöçĞÜŞİÖÇ]/.test(bBaseName);
        
        if (!aHasText && bHasText) return -1; // a yazısız, önce gelsin (thumbnail)
        if (aHasText && !bHasText) return 1;  // b yazısız, önce gelsin (thumbnail)
        return 0; // ikisi de aynı durumda
      });
      
      thumbnailFile = sortedImages[0];      // Yazısız olan thumbnail
      playerImageFile = sortedImages[1];    // Yazılı olan player background
    } else {
      // Normal anahtar kelime tespiti
      thumbnailFile = imageFiles.find(img => {
        const imgName = img.name.toLowerCase();
        return imgName.includes('thumbnail') || 
               imgName.includes('thumb') || 
               imgName.includes('cover') ||
               imgName.includes('small');
      });
      
      playerImageFile = imageFiles.find(img => {
        const imgName = img.name.toLowerCase();
        return imgName.includes('background') ||
               imgName.includes('player') ||
               imgName.includes('large') ||
               imgName.includes('big');
      });
      
      // Anahtar kelime bulunamazsa sırayla ata
      if (!thumbnailFile && !playerImageFile && imageFiles.length > 0) {
        thumbnailFile = imageFiles[0];
        if (imageFiles.length > 1) {
          playerImageFile = imageFiles[1];
        }
      }
    }

    // Seri resimlerini ayarla
    setSeriesImages({
      thumbnailFile,
      thumbnailUrl: thumbnailFile ? URL.createObjectURL(thumbnailFile) : undefined,
      playerImageFile,
      playerImageUrl: playerImageFile ? URL.createObjectURL(playerImageFile) : undefined,
    });

    // Ses dosyaları için basit podcast oluşturma (ortak metadata ile)
    const newPodcasts = audioFiles.map((file, index) => ({
      id: `${Date.now()}-${index}`,
      file,
      title: file.name.replace(/\.[^/.]+$/, ''),
      description: '',
      creator: commonCreator || '',
      duration: '',
      contentTypes: [...commonContentTypes],
      targetAgeGroup: commonTargetAgeGroup,
      subscriptionLevel: 0, // Her zaman default 0 (Ücretsiz)
      isActive: commonIsActive,
      progress: 0,
      isUploading: false,
      primaryCategory: commonPrimaryCategory,
      secondaryCategories: [...commonSecondaryCategories],
      tags: [...commonTags]
    }));
    
    console.log('📝 Adding podcasts to state, newPodcasts:', newPodcasts.length);
    console.log('📝 New podcasts data:', newPodcasts.map(p => ({ id: p.id, title: p.title, creator: p.creator })));
    setPodcasts(prev => {
      const updated = [...prev, ...newPodcasts];
      console.log('📝 Updated podcasts state from', prev.length, 'to', updated.length);
      console.log('📝 Updated podcasts list:', updated.map(p => ({ id: p.id, title: p.title, creator: p.creator })));
      return updated;
    });
    
    // Ses dosyalarının süresini otomatik hesapla
    newPodcasts.forEach(async (podcast) => {
      const duration = await calculateDuration(podcast.file);
      setPodcasts(prev => 
        prev.map(p => 
          p.id === podcast.id 
            ? { ...p, duration }
            : p
        )
      );
    });

    // Toast mesajı - resim atama bilgisiyle
    let imageAssignmentInfo = '';
    if (imageFiles.length === 2) {
      const thumbnailName = thumbnailFile?.name || 'Bilinmeyen';
      const playerName = playerImageFile?.name || 'Bilinmeyen';
      imageAssignmentInfo = ` Yazısız resim (${thumbnailName}) thumbnail'e, yazılı resim (${playerName}) player background'a atandı.`;
    } else if (imageFiles.length > 0) {
      imageAssignmentInfo = ` ${imageFiles.length} görsel anahtar kelimelerle otomatik atandı.`;
    }
    
    toast({
      title: '✅ Klasör Yükleme Başarılı',
      description: `${audioFiles.length} MP3 dosyası yüklendi.${imageAssignmentInfo} Aşağıya kaydırarak podcast listesini görün ve playlist oluşturun.`,
    });
  }, [toast, commonCreator, commonContentTypes, commonTargetAgeGroup, commonSubscriptionLevel, commonIsActive]);

  // Dosya kabul etme konfigürasyonu - UNLIMITED UPLOAD
  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    console.log('🎯 DROPZONE - Files received:', acceptedFiles.length);
    console.log('❌ DROPZONE - Rejected files:', rejectedFiles.length);
    
    // Sadece file type validation yap, size check yapma
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(({ file, errors }) => {
        console.error('❌ Rejected file:', file.name, 'Errors:', errors);
        // Sadece type error'ları göster, size error'ları ignore et
        errors.forEach((error: any) => {
          if (error.code === 'file-invalid-type') {
            toast({
              title: 'Dosya Tipi Hatası',
              description: `${file.name} desteklenmeyen format`,
              variant: 'destructive',
            });
          }
        });
      });
    }
    
    // Dosya boyut analizi - ama limit uygulamadan
    const totalSize = acceptedFiles.reduce((sum, file) => sum + file.size, 0);
    const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);
    console.log('📊 UNLIMITED UPLOAD - Total files size:', totalSizeMB, 'MB');
    console.log('📊 Files breakdown:');
    acceptedFiles.forEach((file, index) => {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      console.log(`📄 [${index + 1}] ${file.name} - ${sizeMB}MB (${file.type})`);
    });
    
    // Klasör yükleme mantığını kullan - audio ve image dosyalarını ayır
    processFolderUpload(acceptedFiles);
  }, [processFolderUpload, toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg'],
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    multiple: true,
    // Remove all size and count limits to bypass browser restrictions
    maxSize: undefined,
    maxFiles: undefined,
    noClick: false,
    noKeyboard: false,
    validator: undefined // Disable all validation
  });

  // Podcast yükleme mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return await apiRequest('POST', '/api/podcasts/upload', formData);
    },
    onSuccess: (response) => {
      console.log('Upload response:', response);
      setUploadResults(response.data || []);
      setShowSuccessModal(true);
      setPodcasts([]);
      setSeriesImages({});
      queryClient.invalidateQueries({ queryKey: ['podcasts'] });
    },
    onError: (error: any) => {
      console.error('❌ UPLOAD MUTATION ERROR:', {
        error,
        message: error.message,
        response: error.response,
        status: error.status,
        stack: error.stack
      });
      
      let errorMessage = 'Yükleme başarısız';
      
      if (error.message?.includes('413')) {
        errorMessage = 'Dosya boyutu çok büyük (maksimum 5GB)';
      } else if (error.message?.includes('timeout')) {
        errorMessage = 'Upload zaman aşımına uğradı. Daha küçük dosyalar deneyin.';
      } else if (error.message?.includes('network')) {
        errorMessage = 'Ağ bağlantısı sorunu. İnterneti kontrol edin.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: 'Upload Hatası',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  });

  // Database'de playlist oluşturma mutation
  const createPlaylistMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      console.log('🎵 Creating playlist with data:', data);
      try {
        const response = await apiRequest('POST', '/api/playlists', data);
        console.log('🎵 Playlist creation response:', response);
        return response;
      } catch (error) {
        console.error('🎵 Playlist creation error:', error);
        throw error;
      }
    },
    onSuccess: (response) => {
      console.log('🎵 Playlist creation success:', response);
      const newPlaylist = response.data;
      // Local state'e de ekle
      setPlaylists(prev => [...prev, {
        id: newPlaylist.id.toString(),
        name: newPlaylist.name,
        description: newPlaylist.description || '',
        podcasts: []
      }]);
      setCurrentPlaylist(newPlaylist.id.toString());
      setPlaylistName('');
      setPlaylistDescription('');
      
      // Cache'i güncelle
      queryClient.invalidateQueries({ queryKey: ['/api/playlists'] });
      
      toast({
        title: 'Başarılı',
        description: 'Playlist database\'de oluşturuldu',
      });
    },
    onError: (error: any) => {
      console.error('🎵 Playlist creation failed:', error);
      console.error('🎵 Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      
      let errorMessage = 'Bilinmeyen hata';
      if (error.message) {
        if (error.message.includes('401')) {
          errorMessage = 'Yetki hatası - lütfen tekrar giriş yapın';
        } else if (error.message.includes('403')) {
          errorMessage = 'Erişim reddedildi';
        } else if (error.message.includes('500')) {
          errorMessage = 'Sunucu hatası';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: 'Hata',
        description: 'Playlist oluşturulamadı: ' + errorMessage,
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

    createPlaylistMutation.mutate({
      name: playlistName,
      description: playlistDescription
    });
  };

  // Podcast bilgilerini güncelleme
  const updatePodcast = (id: string, field: keyof PodcastFile, value: any) => {
    setPodcasts(prev => 
      prev.map(p => p.id === id ? { ...p, [field]: value } : p)
    );
  };

  // Seri resim yükleme (500x350 kontrol ile)
  const handleSeriesImageUpload = (type: 'thumbnail' | 'playerImage', file: File) => {
    // Resim boyutunu kontrol et
    const img = new Image();
    const imageUrl = URL.createObjectURL(file);
    
    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      
      // 500x375 kontrol
      if (width !== 500 || height !== 375) {
        toast({
          title: 'Resim Boyutu Uyarısı',
          description: `Resim boyutu ${width}x${height}px. Önerilen boyut 500x375px'dir. Yine de kullanmak istiyor musunuz?`,
          variant: 'destructive',
        });
      }
      
      setSeriesImages(prev => ({
        ...prev,
        [type === 'thumbnail' ? 'thumbnailFile' : 'playerImageFile']: file,
        [type === 'thumbnail' ? 'thumbnailUrl' : 'playerImageUrl']: imageUrl
      }));
      
      if (width === 500 && height === 375) {
        toast({
          title: 'Mükemmel!',
          description: `${type === 'thumbnail' ? 'Thumbnail' : 'Player background'} resmi 500x375px boyutunda. İdeal boyut!`,
        });
      }
    };
    
    img.src = imageUrl;
  };

  // Podcast silme
  const removePodcast = (id: string) => {
    setPodcasts(prev => prev.filter(p => p.id !== id));
  };

  // Ses çalma/durdurma
  const togglePlay = (id: string, file: File) => {
    const audioRef = audioRefs.current[id];
    
    if (audioRef) {
      if (isPlaying[id]) {
        audioRef.pause();
      } else {
        audioRef.play();
      }
    } else {
      const audio = new Audio();
      audio.src = URL.createObjectURL(file);
      audioRefs.current[id] = audio;
      
      audio.onended = () => {
        setIsPlaying(prev => ({ ...prev, [id]: false }));
      };
      
      audio.play();
    }
    
    setIsPlaying(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Form gönderme
  const handleSubmit = async () => {
    console.log('🚀 handleSubmit started');
    console.log('📊 Podcasts count:', podcasts.length);
    console.log('📊 Series images:', { 
      hasThumbnail: !!seriesImages.thumbnailFile, 
      hasPlayerImage: !!seriesImages.playerImageFile 
    });
    
    if (podcasts.length === 0) {
      toast({
        title: 'Uyarı',
        description: 'En az bir podcast dosyası ekleyin',
        variant: 'destructive',
      });
      return;
    }

    // CRITICAL FIX: Common kategori değerlerini podcast objelerine aktar
    const updatedPodcasts = podcasts.map(podcast => ({
      ...podcast,
      primaryCategory: commonPrimaryCategory || podcast.primaryCategory,
      secondaryCategories: commonSecondaryCategories.length > 0 ? [...commonSecondaryCategories] : podcast.secondaryCategories
    }));

    console.log('🔧 KATEGORI AKTARIM KONTROLU:', {
      commonPrimaryCategory,
      commonSecondaryCategories,
      updatedPodcasts: updatedPodcasts.map(p => ({
        title: p.title,
        primaryCategory: p.primaryCategory,
        secondaryCategories: p.secondaryCategories
      }))
    });

    console.log('📋 Creating FormData...');
    const formData = new FormData();
    
    updatedPodcasts.forEach((podcast, index) => {
      formData.append('podcasts', podcast.file);
      formData.append(`podcasts[${index}][title]`, podcast.title);
      formData.append(`podcasts[${index}][description]`, podcast.description);
      formData.append(`podcasts[${index}][creator]`, podcast.creator);
      formData.append(`podcasts[${index}][duration]`, podcast.duration);
      formData.append(`podcasts[${index}][contentTypes]`, JSON.stringify(podcast.contentTypes));
      formData.append(`podcasts[${index}][targetAgeGroup]`, podcast.targetAgeGroup);
      formData.append(`podcasts[${index}][subscriptionLevel]`, podcast.subscriptionLevel.toString());
      formData.append(`podcasts[${index}][isActive]`, podcast.isActive.toString());
      
      // Kategori bilgilerini ekle
      if (podcast.primaryCategory) {
        formData.append(`podcasts[${index}][primaryCategory]`, podcast.primaryCategory.toString());
      }
      if (podcast.secondaryCategories && podcast.secondaryCategories.length > 0) {
        formData.append(`podcasts[${index}][secondaryCategories]`, JSON.stringify(podcast.secondaryCategories));
      }
      
      // Etiketleri ekle
      if (podcast.tags && podcast.tags.length > 0) {
        formData.append(`podcasts[${index}][tags]`, JSON.stringify(podcast.tags));
      }
      
      // Seri bilgilerini ekle
      if (podcast.seriesName) {
        formData.append(`podcasts[${index}][seriesName]`, podcast.seriesName);
      }
      if (podcast.episodeNumber) {
        formData.append(`podcasts[${index}][episodeNumber]`, podcast.episodeNumber.toString());
      }
      if (podcast.seasonNumber) {
        formData.append(`podcasts[${index}][seasonNumber]`, podcast.seasonNumber.toString());
      }
      if (podcast.difficultyLevel) {
        formData.append(`podcasts[${index}][difficultyLevel]`, podcast.difficultyLevel);
      }
    });

    // Seri resimlerini ekle
    if (seriesImages.thumbnailFile) {
      formData.append('seriesThumbnail', seriesImages.thumbnailFile);
    }
    if (seriesImages.playerImageFile) {
      formData.append('seriesPlayerImage', seriesImages.playerImageFile);
    }

    // Çoklu playlist desteği ile album/seri oluştur
    if (selectedPlaylists.length > 0) {
      // Seçili playlist'leri backend'e gönder
      formData.append('selectedPlaylists', JSON.stringify(selectedPlaylists));
      
      // İlk playlist'in bilgilerini album adı için kullan
      const firstPlaylist = playlists.find(p => p.id === selectedPlaylists[0]);
      if (firstPlaylist) {
        formData.append('playlistName', firstPlaylist.name);
        formData.append('playlistDescription', firstPlaylist.description);
        formData.append('albumName', firstPlaylist.name);
      }
    } else if (currentPlaylist) {
      // Eski sistem uyumluluğu için
      const playlist = playlists.find(p => p.id === currentPlaylist);
      if (playlist) {
        formData.append('playlistName', playlist.name);
        formData.append('playlistDescription', playlist.description);
        formData.append('albumName', playlist.name);
      }
    } else {
      // Playlist yok ise her podcast için ayrı album oluştur
      formData.append('createSeparateSeries', 'true');
    }

    console.log('🚀 FormData prepared, starting upload mutation...');
    console.log('📊 Total form entries:', Array.from(formData.entries()).length);
    console.log('📋 Form fields:', Array.from(formData.keys()));
    
    // Debug: Kategori verilerini kontrol et (güncellenmiş podcast array'inden)
    updatedPodcasts.forEach((podcast, index) => {
      console.log(`🎯 PODCAST ${index + 1} FINAL CATEGORIES:`, {
        title: podcast.title,
        primaryCategory: podcast.primaryCategory,
        secondaryCategories: podcast.secondaryCategories,
        tags: podcast.tags,
        difficultyLevel: podcast.difficultyLevel
      });
    });
    
    uploadMutation.mutate(formData);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Music className="mr-2 h-5 w-5" />
            Podcast Yükleme ve Yönetimi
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
                <Music className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-lg text-white mb-2">
                  {isDragActive ? 'Dosyaları buraya bırakın...' : 'TOPLU YÜKLEME - GELİŞTİRİLDİ'}
                </p>
                <p className="text-sm text-gray-400 mb-2">
                  📈 Artık 200+ dosya yükleyebilirsiniz (önceden 100)
                </p>
                <p className="text-xs text-gray-500 mb-2">
                  MP3 + PNG/JPG resimleri otomatik eşleştirilir
                </p>
                <p className="text-xs text-gray-400">
                  Desteklenen: MP3, WAV, FLAC, M4A + PNG, JPG, WEBP (5GB'a kadar)
                </p>
              </div>
            </TabsContent>

            <TabsContent value="folder" className="space-y-4">
              <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center">
                <FolderOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-lg text-white mb-4">Podcast Klasörü Seçin</p>
                <p className="text-sm text-gray-400 mb-4">
                  MP3 dosyaları + thumbnail/background resimleri otomatik eşleştirilir
                </p>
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
                    console.log('📁 Folder selected, files:', files.length);
                    
                    // Browser cache temizleme - büyük dosyalar için performans
                    try {
                      if ('caches' in window) {
                        caches.keys().then(names => {
                          names.forEach(name => caches.delete(name));
                        });
                      }
                      console.log('🧹 Browser cache cleared for better upload performance');
                    } catch (error) {
                      console.warn('⚠️ Cache clear failed:', error);
                    }
                    
                    // Dosya boyutlarını detaylı logla
                    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
                    const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);
                    
                    console.log('📊 FILE SIZE ANALYSIS:');
                    console.log('📊 Total size:', totalSizeMB, 'MB');
                    console.log('📊 Individual files:');
                    files.forEach((file, index) => {
                      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
                      console.log(`📄 [${index + 1}] ${file.name} - ${sizeMB}MB (${file.type})`);
                    });
                    
                    // 5GB = 5120MB kontrol (artırıldı)
                    if (totalSize > 5 * 1024 * 1024 * 1024) {
                      console.error('❌ TOTAL SIZE EXCEEDED 5GB:', totalSizeMB, 'MB');
                      toast({
                        title: 'Dosya Boyutu Hatası',
                        description: `Toplam dosya boyutu çok büyük: ${totalSizeMB}MB (maksimum 5GB)`,
                        variant: 'destructive'
                      });
                      return;
                    }
                    
                    if (files.length === 0) {
                      console.log('❌ No files selected');
                      toast({
                        title: 'Uyarı',
                        description: 'Hiç dosya seçilmedi',
                        variant: 'destructive'
                      });
                      return;
                    }
                    
                    // Doğrudan klasör yükleme işlemini başlat
                    console.log('🚀 Starting direct folder upload processing...');
                    processFolderUpload(files);
                  }}
                  className="hidden"
                  accept="audio/*,image/*"
                />
              </div>
            </TabsContent>

            <TabsContent value="url" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="podcast-url-input" className="text-white">Podcast URL'si</Label>
                  <Input
                    id="podcast-url-input"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/podcast.mp3"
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

          {/* Seri Resim Yönetimi */}
          {podcasts.length > 0 && (
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <ImageIcon className="mr-2 h-4 w-4" />
                  Albüm Resimleri (Tüm MP3 dosyaları için)
                </CardTitle>
                <p className="text-xs text-gray-400 mt-1">Her MP3'ün ayrı tanımı olacak, resimleri albüm seviyesinde paylaşacak</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Küçük Resim */}
                  <div>
                    <Label className="text-white text-xs mb-2 block">Albüm Thumbnail (500x375px)</Label>
                    <div className="relative">
                      {seriesImages.thumbnailUrl ? (
                        <div className="relative group">
                          <img
                            src={seriesImages.thumbnailUrl}
                            alt="Album Thumbnail"
                            className="w-full object-cover rounded-lg"
                            style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSeriesImages(prev => ({ ...prev, thumbnailFile: undefined, thumbnailUrl: undefined }))}
                              className="text-red-400"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="w-full border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center cursor-pointer hover:border-red-500 transition-colors"
                          style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'image/*';
                            input.onchange = (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0];
                              if (file) handleSeriesImageUpload('thumbnail', file);
                            };
                            input.click();
                          }}
                        >
                          <div className="text-center">
                            <ImageIcon className="mx-auto h-6 w-6 text-gray-400 mb-2" />
                            <p className="text-xs text-gray-400">Albüm Thumbnail</p>
                            <p className="text-xs text-gray-500">500x375px</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Büyük Resim */}
                  <div>
                    <Label className="text-white text-xs mb-2 block">Büyük Resim - Player Background (500x375px)</Label>
                    <div className="relative">
                      {seriesImages.playerImageUrl ? (
                        <div className="relative group">
                          <img
                            src={seriesImages.playerImageUrl}
                            alt="Album Player Background"
                            className="w-full object-cover rounded-lg"
                            style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSeriesImages(prev => ({ ...prev, playerImageFile: undefined, playerImageUrl: undefined }))}
                              className="text-red-400"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="w-full border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center cursor-pointer hover:border-red-500 transition-colors"
                          style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'image/*';
                            input.onchange = (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0];
                              if (file) handleSeriesImageUpload('playerImage', file);
                            };
                            input.click();
                          }}
                        >
                          <div className="text-center">
                            <ImageIcon className="mx-auto h-6 w-6 text-gray-400 mb-2" />
                            <p className="text-xs text-gray-400">Player Background</p>
                            <p className="text-xs text-gray-500">500x375px</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Playlist Bilgileri - Resim upload'undan sonra */}
          {podcasts.length > 0 && (
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <List className="mr-2 h-4 w-4" />
                  Playlist Bilgileri
                </CardTitle>
                <p className="text-xs text-gray-400 mt-1">Playlist adı ve açıklamasını belirleyin</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Çoklu Playlist Seçimi */}
                {playlists.length > 0 && (
                  <div className="mb-4">
                    <Label className="text-white mb-3 block">Playlist Seçimi (Çoklu seçim yapabilirsiniz)</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 bg-gray-700 rounded-lg p-3">
                      {playlists.map((playlist) => (
                        <div key={playlist.id} className="flex items-center space-x-2 p-2 bg-gray-800 rounded">
                          <input
                            type="checkbox"
                            id={`playlist-${playlist.id}`}
                            checked={selectedPlaylists.includes(playlist.id)}
                            onChange={() => togglePlaylistSelection(playlist.id)}
                            className="w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500"
                          />
                          <label 
                            htmlFor={`playlist-${playlist.id}`} 
                            className="text-white text-sm cursor-pointer flex-1"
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
                )}
                
                {/* Eski Tekli Seçim Sistemi - Gizli */}
                <div className="hidden">
                  <Select value={currentPlaylist} onValueChange={setCurrentPlaylist}>
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                      <SelectValue placeholder="Bir playlist seçin veya yeni oluşturun" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-700 border-gray-600">
                      <SelectItem value="new-playlist" className="text-white hover:bg-gray-600">
                        <span className="flex items-center">
                          <Plus className="h-3 w-3 mr-2 text-green-400" />
                          Yeni Playlist Oluştur
                        </span>
                      </SelectItem>
                      {playlists.map((playlist) => (
                        <SelectItem key={playlist.id} value={playlist.id} className="text-white hover:bg-gray-600">
                          <span className="flex items-center">
                            <List className="h-3 w-3 mr-2 text-blue-400" />
                            {playlist.name}
                            {playlist.description && (
                              <span className="text-xs text-gray-400 ml-2 truncate">
                                - {playlist.description.substring(0, 50)}...
                              </span>
                            )}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Yeni Playlist Oluşturma - sadece playlist seçilmediğinde göster */}
                {(!currentPlaylist || currentPlaylist === '') && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="playlist-name" className="text-white">Yeni Playlist Adı</Label>
                        <Input
                          id="playlist-name"
                          value={playlistName}
                          onChange={(e) => setPlaylistName(e.target.value)}
                          placeholder="Yeni Podcast Playlist"
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                      </div>
                      <div>
                        <Label htmlFor="playlist-desc" className="text-white">
                          Açıklama 
                          <span className="text-xs text-gray-400 ml-2">
                            ({playlistDescription.length}/2000 karakter)
                          </span>
                        </Label>
                        <Textarea
                          id="playlist-desc"
                          value={playlistDescription}
                          onChange={(e) => {
                            if (e.target.value.length <= 2000) {
                              setPlaylistDescription(e.target.value);
                            }
                          }}
                          placeholder="Playlist açıklaması... (2000 karakter sınırı)"
                          className="bg-gray-700 border-gray-600 text-white resize-y min-h-[80px]"
                          rows={4}
                          maxLength={2000}
                        />
                      </div>
                    </div>
                    
                    <Button
                      onClick={createPlaylist}
                      disabled={createPlaylistMutation.isPending}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {createPlaylistMutation.isPending ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Oluşturuluyor...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Playlist Oluştur
                        </>
                      )}
                    </Button>
                  </>
                )}

                {/* Seçilen Playlist Bilgisi */}
                {currentPlaylist && currentPlaylist !== '' && (
                  <div className="bg-green-900/20 border border-green-700 rounded-lg p-4">
                    <h4 className="text-green-300 text-sm font-medium mb-2 flex items-center">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Seçilen Playlist
                    </h4>
                    {(() => {
                      const selectedPlaylist = playlists.find(p => p.id === currentPlaylist);
                      return selectedPlaylist ? (
                        <div className="text-sm text-gray-300">
                          <div className="font-medium">{selectedPlaylist.name}</div>
                          {selectedPlaylist.description && (
                            <div className="text-xs text-gray-400 mt-1">
                              {selectedPlaylist.description}
                            </div>
                          )}
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Ortak Metadata */}
          {podcasts.length > 0 && (
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <List className="mr-2 h-4 w-4" />
                  Podcast Bilgileri
                </CardTitle>
                <p className="text-xs text-gray-400 mt-1">Tüm MP3 dosyaları için ortak bilgileri tek seferde girin</p>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Ortak Metadata Alanları */}
                <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
                  <h4 className="text-blue-300 text-sm font-medium mb-4">📋 Tüm MP3'ler için Ortak Bilgiler</h4>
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
                        // Tüm podcast'lere ortak bilgileri uygula
                        setPodcasts(prev => prev.map(podcast => ({
                          ...podcast,
                          title: commonPodcastName || podcast.title,
                          description: commonPodcastDescription || podcast.description,
                          creator: commonCreator || podcast.creator,
                          contentTypes: [...commonContentTypes],
                          targetAgeGroup: commonTargetAgeGroup,
                          subscriptionLevel: 0, // "Tüm Dosyalara Uygula" butonunda da default 0 (Ücretsiz)
                          primaryCategory: commonPrimaryCategory || podcast.primaryCategory,
                          secondaryCategories: [...commonSecondaryCategories],
                          tags: [...commonTags] || podcast.tags,
                          seriesName: commonSeriesName || podcast.seriesName,
                          difficultyLevel: commonDifficultyLevel || podcast.difficultyLevel,
                          isActive: commonIsActive
                        })));
                        
                        toast({
                          title: 'Ortak Bilgiler Uygulandı',
                          description: `${podcasts.length} MP3 dosyasına ortak metadata uygulandı`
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
          )}

          {/* Yüklenen Podcast Dosyaları */}
          {podcasts.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <Music className="mr-2 h-5 w-5" />
                Yüklenen Podcast Dosyaları ({podcasts.length})
              </h3>

              <div className="grid gap-6">
                {podcasts.map((podcast) => (
                  <Card key={podcast.id} className="bg-gray-800 border-gray-600">
                    <CardContent className="p-4">
                      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                        {/* Sol: Ses Player */}
                        <div className="space-y-4">
                          <div className="bg-gray-700 rounded-lg p-4 text-center">
                            <div className="flex justify-center mb-3">
                              <Button
                                size="lg"
                                variant="ghost"
                                onClick={() => togglePlay(podcast.id, podcast.file)}
                                className="bg-red-600 hover:bg-red-700 text-white rounded-full w-16 h-16"
                              >
                                {isPlaying[podcast.id] ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                              </Button>
                            </div>
                            <h4 className="font-medium text-white text-sm truncate mb-2">
                              {podcast.title || podcast.file.name}
                            </h4>
                            {podcast.title && (
                              <p className="text-xs text-gray-400 mb-1">
                                dosya: {podcast.file.name}
                              </p>
                            )}
                            <div className="flex justify-between items-center text-xs text-gray-400">
                              <div className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {podcast.duration || '0:00'}
                              </div>
                              <div className="flex items-center">
                                <Hash className="h-3 w-3 mr-1" />
                                {(podcast.file.size / 1024 / 1024).toFixed(1)} MB
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Orta: MP3 Bilgileri ve Tanımlaması */}
                        <div className="xl:col-span-2 space-y-4">
                          <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-3 mb-4">
                            <p className="text-blue-300 text-xs">
                              <strong>MP3 #{podcasts.indexOf(podcast) + 1}</strong> - Her dosyanın ayrı tanımı var, resimleri albüm seviyesinde paylaşılıyor
                            </p>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-4">
                            <div className="bg-yellow-900/20 border border-yellow-700 rounded-lg p-3 text-center">
                              <p className="text-yellow-300 text-xs">
                                📝 Podcast adı ve açıklaması için yukarıdaki "Ortak Bilgiler" bölümünü kullanın
                              </p>
                              <p className="text-yellow-400 text-xs mt-1">
                                <strong>Mevcut:</strong> {podcast.title ? `"${podcast.title}"` : 'Henüz girilmedi'}
                              </p>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <Label htmlFor={`subscription-${podcast.id}`} className="text-white text-xs">Abonelik Seviyesi</Label>
                                <Select 
                                  value={podcast.subscriptionLevel.toString()} 
                                  onValueChange={(value) => updatePodcast(podcast.id, 'subscriptionLevel', parseInt(value))}
                                >
                                  <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-sm">
                                    <SelectValue placeholder="Seviye seçin" />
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

                              <div>
                                <Label htmlFor={`active-${podcast.id}`} className="text-white text-xs">Durum</Label>
                                <div className="flex items-center space-x-2 h-9">
                                  <Switch
                                    id={`active-${podcast.id}`}
                                    checked={podcast.isActive}
                                    onCheckedChange={(checked) => updatePodcast(podcast.id, 'isActive', checked)}
                                  />
                                  <span className={`text-xs ${podcast.isActive ? 'text-green-400' : 'text-gray-400'}`}>
                                    {podcast.isActive ? 'Aktif' : 'Pasif'}
                                  </span>
                                </div>
                              </div>
                            </div>



                            <div className="col-span-full">
                              <Label className="text-white text-xs">İçerik Türleri</Label>
                              <div className="space-y-2">
                                {/* Seçilen Tag'ler */}
                                {podcast.contentTypes && podcast.contentTypes.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {podcast.contentTypes.map((tag) => (
                                      <div
                                        key={tag}
                                        className="bg-red-600 text-white px-2 py-1 rounded-full text-xs flex items-center space-x-1"
                                      >
                                        <span>{tag}</span>
                                        <button
                                          onClick={() => {
                                            const newTypes = podcast.contentTypes.filter(t => t !== tag);
                                            updatePodcast(podcast.id, 'contentTypes', newTypes);
                                          }}
                                          className="text-red-200 hover:text-white"
                                        >
                                          <X className="h-2 w-2" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Compact Tag Grid */}
                                <div className="grid grid-cols-2 gap-1">
                                  {CONTENT_TYPES.map((contentType) => (
                                    <button
                                      key={contentType}
                                      onClick={() => {
                                        const currentTypes = podcast.contentTypes || [];
                                        const newTypes = currentTypes.includes(contentType)
                                          ? currentTypes.filter(t => t !== contentType)
                                          : [...currentTypes, contentType];
                                        updatePodcast(podcast.id, 'contentTypes', newTypes);
                                      }}
                                      className={`p-1 text-xs rounded border transition-all ${
                                        podcast.contentTypes?.includes(contentType)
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
                          </div>


                        </div>

                        {/* Sağ: Podcast İstatistikleri */}
                        <div className="space-y-4 text-center">
                          <div className="bg-gray-700 rounded-lg p-4">
                            <h4 className="text-white text-sm font-medium mb-2">Dosya Bilgileri</h4>
                            <div className="space-y-2 text-xs text-gray-300">
                              <div>Boyut: {(podcast.file.size / 1024 / 1024).toFixed(1)} MB</div>
                              <div>Format: {podcast.file.type || 'Audio'}</div>
                              <div>Son değişiklik: {new Date(podcast.file.lastModified).toLocaleDateString('tr')}</div>
                            </div>
                          </div>

                          {/* Playlist Bilgileri */}
                          <div className="bg-gray-700 rounded-lg p-4">
                            <h4 className="text-white text-sm font-medium mb-2">Playlist Durumu</h4>
                            <div className="space-y-2 text-xs text-gray-300">
                              {playlists.filter(playlist => 
                                playlist.podcasts.some(p => p.id === podcast.id)
                              ).length > 0 ? (
                                <div>
                                  <div className="text-green-400 mb-1">Bulunduğu listeler:</div>
                                  {playlists
                                    .filter(playlist => playlist.podcasts.some(p => p.id === podcast.id))
                                    .map((playlist, index) => (
                                      <div key={playlist.id} className="text-blue-300">
                                        • {playlist.name}
                                      </div>
                                    ))
                                  }
                                </div>
                              ) : (
                                <div className="text-yellow-400">
                                  {selectedPlaylists.length > 0 
                                    ? `${selectedPlaylists.length} playlist seçildi - yüklendikten sonra dahil olacak`
                                    : 'Henüz playlist\'e eklenmedi'
                                  }
                                </div>
                              )}
                            </div>
                          </div>

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removePodcast(podcast.id)}
                            className="text-red-400 hover:bg-red-900/20 w-full"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Sil
                          </Button>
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
                  onClick={() => {
                    setPodcasts([]);
                    setSeriesImages({});
                  }}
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
                      Podcast Yükle ({podcasts.length})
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
        <DialogContent className="bg-gray-800 border-gray-700 text-white max-w-md relative">
          {/* Sağ üst köşe X butonu */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSuccessModal(false)}
            className="absolute top-4 right-4 z-50 h-10 w-10 p-0 text-gray-300 hover:text-white hover:bg-red-600 transition-colors rounded-full border border-gray-600 hover:border-red-500"
            title="Kapat"
          >
            <X className="h-6 w-6" />
          </Button>

          <DialogHeader className="pr-14">
            <DialogTitle className="flex items-center gap-2 text-green-400">
              <CheckCircle className="h-5 w-5" />
              Yükleme Başarılı!
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              {uploadResults.length > 0 ? (
                <>
                  <strong>{uploadResults.length}</strong> podcast dosyası başarıyla yüklendi ve Object Storage'a kaydedildi.
                </>
              ) : (
                'Podcast(lar) başarıyla yüklendi ve sisteme kaydedildi.'
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 mt-6">
            <Button
              onClick={() => {
                setShowSuccessModal(false);
                // Yeni içerik yükleme için mevcut formu temizle
                setPodcasts([]);
                setSeriesImages({});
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
                // Podcast listesi sayfasına geçiş - hash değiştirme
                window.location.hash = 'yazar-panel#podcast-list';
                // Sayfayı yenile gerekirse
                setTimeout(() => {
                  if (!window.location.hash.includes('podcast-list')) {
                    window.location.reload();
                  }
                }, 100);
              }}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-700 flex items-center justify-center gap-2"
            >
              <List className="h-4 w-4" />
              Podcast Listesi
            </Button>
          </div>

          {/* Yüklenen dosya detayları */}
          {uploadResults.length > 0 && (
            <div className="mt-4 p-3 bg-gray-700 rounded-lg">
              <h4 className="text-sm font-medium text-gray-200 mb-2">Yüklenen Dosyalar:</h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {uploadResults.map((result: any, index: number) => (
                  <div key={index} className="text-xs text-gray-300 flex items-center gap-2">
                    <Music className="h-3 w-3" />
                    <span className="truncate">{result.title || `Dosya ${index + 1}`}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* FolderPreview modalı kaldırıldı - Doğrudan yükleme */}
    </div>
  );
}