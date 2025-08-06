import { useState, useRef, useEffect } from "react";
import { Link, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX,
  SkipBack,
  SkipForward,
  Download,
  Heart,
  Share2,
  Search,
  Filter,
  ChevronRight,
  Music,
  Video,
  Clock,
  User,
  Star,
  Plus,
  List,
  Bookmark,
  Edit,
  Folder,
  Brain,
  Lightbulb,
  Users,
  Leaf,
  Target,
  Compass,
  Gem,
  BookOpen,
  Headphones,
  TrendingUp,
  Award,
  Flame,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PageNavigation from "@/components/PageNavigation";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FolderPreview } from "@/components/media/FolderPreview";

interface MediaItem {
  id: number;
  title: string;
  description: string;
  mediaType: 'audio' | 'video' | 'text' | 'image' | 'document' | 'interactive';
  durationSeconds?: number;
  author: {
    id: number;
    fullName: string;
    email: string;
    profileImage?: string;
  };
  createdAt: string;
  fileUrl: string;
  targetAgeGroup?: string;
  subscriptionLevel?: number;
  thumbnailUrl?: string;
  viewsCount: number;
  likesCount: number;
  isFeatured: boolean;
  isActive: boolean;
  tags?: string[];
  category?: string;
  subcategory?: string;
}

interface PodcastCategory {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  icon: string;
  color: string;
  episodes: number;
  createdAt: string;
  updatedAt: string;
}

interface LegacyPodcastCategory {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  episodes: number;
  trending?: boolean;
  featured?: boolean;
}

// Podcast Kategorileri - Kişisel Gelişim, Farkındalık, Sağlık, Doğal Yaşam vb.
const podcastCategories: PodcastCategory[] = [
  {
    id: 'kisisel-gelisim',
    name: 'Kişisel Gelişim',
    description: 'Kendinizi geliştirme, motivasyon ve başarı hikayeleri',
    icon: <TrendingUp className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-purple-500 to-pink-500',
    episodes: 124,
    featured: true
  },
  {
    id: 'farkindalik',
    name: 'Farkındalık',
    description: 'Mindfulness, meditasyon ve bilinç geliştirme',
    icon: <Brain className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-blue-500 to-cyan-500',
    episodes: 98,
    trending: true
  },
  {
    id: 'saglik',
    name: 'Sağlık & Wellness',
    description: 'Beslenme, egzersiz ve sağlıklı yaşam tavsiyeleri',
    icon: <Heart className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-green-500 to-emerald-500',
    episodes: 87,
    featured: true
  },
  {
    id: 'dogal-yasam',
    name: 'Doğal Yaşam',
    description: 'Sürdürülebilir yaşam, organik beslenme, çevre bilinci',
    icon: <Leaf className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-emerald-500 to-green-500',
    episodes: 76
  },
  {
    id: 'iliskiler',
    name: 'İlişkiler',
    description: 'Aile, arkadaş ve iş ilişkileri, iletişim becerileri',
    icon: <Users className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-rose-500 to-pink-500',
    episodes: 65
  },
  {
    id: 'spirituellik',
    name: 'Spirituellik',
    description: 'Maneviyat, iç huzur ve ruhsal gelişim',
    icon: <Gem className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-violet-500 to-purple-500',
    episodes: 54,
    trending: true
  },
  {
    id: 'kariyer',
    name: 'Kariyer & İş',
    description: 'Profesyonel gelişim, girişimcilik ve iş yaşamı',
    icon: <Target className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-orange-500 to-red-500',
    episodes: 43
  },
  {
    id: 'yaraticilik',
    name: 'Üretkenlik',
    description: 'Sanat, müzik, yazarlık ve üretken projeler',
    icon: <Lightbulb className="w-6 h-6" />,
    color: 'bg-gradient-to-br from-yellow-500 to-orange-500',
    episodes: 32
  }
];

// Database'den podcast kategorilerini çek
const usePodcastCategories = () => {
  return useQuery({
    queryKey: ['/api/podcast-categories'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/podcast-categories');
        if (!response.ok) {
          throw new Error('API hatası');
        }
        const data = await response.json();
        return data.success ? data.data : [];
      } catch (error) {
        console.error('Podcast kategorileri yüklenemedi:', error);
        return [];
      }
    }
  });
};

// Öne çıkan episodları çek
const useFeaturedEpisodes = () => {
  return useQuery({
    queryKey: ['/api/podcast-categories/featured'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/podcast-categories/featured');
        if (!response.ok) {
          throw new Error('API hatası');
        }
        const data = await response.json();
        return data.success ? data.data : [];
      } catch (error) {
        console.error('Öne çıkan episodlar yüklenemedi:', error);
        return [];
      }
    }
  });
};

// Bülent Gardiyanoğlu için özel içerikler
const useBulentGardiyanoğluContent = () => {
  return useQuery({
    queryKey: ['/api/media/bulent-gardiyanoglu'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/media/bulent-gardiyanoglu');
        if (!response.ok) {
          throw new Error('API hatası');
        }
        const data = await response.json();
        return data.success ? data.data : [];
      } catch (error) {
        console.error('Bülent Gardiyanoğlu içerikleri yüklenemedi:', error);
        return [];
      }
    },
    staleTime: 1000 * 60 * 5, // 5 dakika cache
    retry: 2
  });
};

// Gerçek media verilerini API'den çek - guest-friendly
const useMediaItems = () => {
  return useQuery({
    queryKey: ['/api/media/list'],
    queryFn: async () => {
      try {
        const token = localStorage.getItem('token');
        const headers: HeadersInit = {
          'Content-Type': 'application/json'
        };
        
        // Token varsa ekle, yoksa guest olarak devam et
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch('/api/media/list', { headers });
        
        if (!response.ok) {
          // 401 hatası alırsak guest verilerini döndür
          if (response.status === 401) {
            return [];
          }
          throw new Error('Failed to fetch media items');
        }
        
        const data = await response.json();
        return data.data as MediaItem[];
      } catch (error) {
        console.warn('Media API error, using fallback:', error);
        return [];
      }
    }
  });
};

const categories = ["Tümü", "Meditasyon", "Astroloji", "Enerji Şifası", "Numeroloji", "Nefes Teknikleri", "Kristal Şifa"];
const mediaTypes = ["Tümü", "Ses", "Video"];

// Legacy podcast categories for fallback
const legacyPodcastCategories = [
  {
    id: 'legacy-1',
    name: 'Farkındalık',
    description: 'Kişisel farkındalık ve öz bilinç geliştirme',
    icon: <Brain className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-purple-500 to-pink-500',
    episodes: 45,
    trending: true,
    featured: false
  },
  {
    id: 'legacy-2', 
    name: 'Yaratıcılık',
    description: 'Yaratıcı düşünce ve sanatsal ifade',
    icon: <Lightbulb className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-yellow-500 to-orange-500',
    episodes: 32,
    trending: false,
    featured: true
  },
  {
    id: 'legacy-3',
    name: 'İlişkiler',
    description: 'Sağlıklı ilişkiler ve iletişim becerileri',
    icon: <Users className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-green-500 to-blue-500',
    episodes: 28,
    trending: false,
    featured: false
  },
  {
    id: 'legacy-4',
    name: 'Sağlık',
    description: 'Bütünsel sağlık ve wellness',
    icon: <Leaf className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-green-400 to-emerald-500',
    episodes: 56,
    trending: false,
    featured: false
  },
  {
    id: 'legacy-5',
    name: 'Hedefler',
    description: 'Hedef belirleme ve başarıya ulaşma',
    icon: <Target className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-red-500 to-rose-500',
    episodes: 41,
    trending: false,
    featured: false
  },
  {
    id: 'legacy-6',
    name: 'Yolculuk',
    description: 'Kişisel gelişim yolculuğu ve keşifler',
    icon: <Compass className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-indigo-500 to-purple-500',
    episodes: 37,
    trending: false,
    featured: false
  },
  {
    id: 'legacy-7',
    name: 'Üretkenlik',
    description: 'Üretkenlik ve etkin zaman yönetimi',
    icon: <Gem className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-cyan-500 to-blue-500',
    episodes: 29,
    trending: false,
    featured: false
  },
  {
    id: 'legacy-8',
    name: 'Öğrenme',
    description: 'Sürekli öğrenme ve kişisel gelişim',
    icon: <BookOpen className="w-6 h-6" />,
    color: 'bg-gradient-to-r from-violet-500 to-purple-500',
    episodes: 33,
    trending: false,
    featured: false
  }
];

export default function Media() {
  // URL parametresini al
  const [match, params] = useRoute("/media/:id");
  const podcastId = params?.id ? parseInt(params.id) : null;
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tümü");
  const [selectedType, setSelectedType] = useState("Tümü");
  const [showFilters, setShowFilters] = useState(false);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<number | null>(podcastId);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState([75]);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0); // 1x, 1.25x, 1.5x, 1.75x
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [userProgress, setUserProgress] = useState<{[key: number]: any}>({});
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [currentRatingMedia, setCurrentRatingMedia] = useState<number | null>(null);
  const [userRating, setUserRating] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [userPlaylists, setUserPlaylists] = useState<any[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  
  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMedia, setEditingMedia] = useState<MediaItem | null>(null);

  // Edit Media Handler
  const handleEditMedia = (item: MediaItem) => {
    console.log('Edit button clicked for:', item.title);
    setEditingMedia(item);
    setShowEditModal(true);
  };
  
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Hız seçenekleri
  const speedOptions = [1, 1.25, 1.5, 1.75];

  // API hooks
  const { data: bulentContent = [], isLoading: isBulentLoading } = useBulentGardiyanoğluContent();
  const { data: podcastCategories = [], isLoading: isCategoriesLoading } = usePodcastCategories();
  const { data: featuredEpisodes = [], isLoading: isFeaturedLoading } = useFeaturedEpisodes();
  
  // Spesifik podcast için API hook
  const { data: currentPodcast, isLoading: isCurrentPodcastLoading } = useQuery({
    queryKey: ['/api/media', podcastId],
    queryFn: async () => {
      if (!podcastId) return null;
      try {
        const response = await fetch(`/api/media/${podcastId}`);
        if (!response.ok) {
          throw new Error('Podcast bulunamadı');
        }
        const data = await response.json();
        return data.success ? data.data : null;
      } catch (error) {
        console.error('Podcast yüklenemedi:', error);
        return null;
      }
    },
    enabled: !!podcastId
  });
  
  // Demo/fallback veriler - API çalışmadığında gösterilecek
  const fallbackMediaItems: MediaItem[] = [
    {
      id: 1,
      title: "İç Huzuru Bulma Yolculuğu",
      description: "Günlük stresi azaltan ve iç huzuru bulan meditasyon teknikleri",
      mediaType: 'audio' as const,
      durationSeconds: 1800,
      author: {
        id: 1,
        fullName: "Dr. Mehmet Nefes",
        email: "mehmet@nefes21.org"
      },
      createdAt: "2024-01-15",
      fileUrl: "/media/sample/meditation.mp3",
      viewsCount: 2340,
      likesCount: 187,
      isFeatured: true,
      isActive: true,
      category: "Farkındalık",
      tags: ["meditasyon", "huzur", "nefes"]
    },
    {
      id: 2,
      title: "Sağlıklı Yaşam İçin Beslenme",
      description: "Doğal beslenme ile vücut ve ruh sağlığını koruma yolları",
      mediaType: 'video' as const,
      durationSeconds: 2700,
      author: {
        id: 2,
        fullName: "Ayşe Doğal",
        email: "ayse@nefes21.org"
      },
      createdAt: "2024-01-12",
      fileUrl: "/media/sample/nutrition.mp4",
      viewsCount: 1850,
      likesCount: 142,
      isFeatured: true,
      isActive: true,
      category: "Sağlık & Wellness",
      tags: ["beslenme", "sağlık", "doğal"]
    },
    {
      id: 3,
      title: "Motivasyon ve Hedef Belirleme",
      description: "Kişisel gelişimde etkili hedef belirleme ve motivasyon teknikleri",
      mediaType: 'audio' as const,
      durationSeconds: 2100,
      author: {
        id: 1,
        fullName: "Dr. Mehmet Nefes",
        email: "mehmet@nefes21.org"
      },
      createdAt: "2024-01-10",
      fileUrl: "/media/sample/motivation.mp3",
      viewsCount: 1650,
      likesCount: 98,
      isFeatured: false,
      isActive: true,
      category: "Kişisel Gelişim",
      tags: ["motivasyon", "hedef", "başarı"]
    },
    {
      id: 4,
      title: "Üretkenlik ve Zaman Yönetimi",
      description: "Günlük hayatta verimlilik artıran pratik teknikler",
      mediaType: 'video' as const,
      durationSeconds: 1980,
      author: {
        id: 3,
        fullName: "Ali Verimli",
        email: "ali@nefes21.org"
      },
      createdAt: "2024-01-08",
      fileUrl: "/media/sample/productivity.mp4",
      viewsCount: 1420,
      likesCount: 76,
      isFeatured: false,
      isActive: true,
      category: "Üretkenlik",
      tags: ["üretkenlik", "zaman", "verimlilik"]
    },
    {
      id: 5,
      title: "İlişkilerde İletişim Sanatı",
      description: "Sağlıklı ilişkiler kurmak için etkili iletişim becerileri",
      mediaType: 'audio' as const,
      durationSeconds: 2250,
      author: {
        id: 4,
        fullName: "Fatma İletişim",
        email: "fatma@nefes21.org"
      },
      createdAt: "2024-01-05",
      fileUrl: "/media/sample/communication.mp3",
      viewsCount: 1120,
      likesCount: 63,
      isFeatured: true,
      isActive: true,
      category: "İlişkiler",
      tags: ["iletişim", "ilişki", "empati"]
    },
    {
      id: 6,
      title: "Doğayla Uyumlu Yaşam",
      description: "Sürdürülebilir ve çevre dostu yaşam pratikleri",
      mediaType: 'video' as const,
      durationSeconds: 2400,
      author: {
        id: 2,
        fullName: "Ayşe Doğal",
        email: "ayse@nefes21.org"
      },
      createdAt: "2024-01-02",
      fileUrl: "/media/sample/nature.mp4",
      viewsCount: 980,
      likesCount: 45,
      isFeatured: false,
      isActive: true,
      category: "Doğal Yaşam",
      tags: ["doğa", "sürdürülebilir", "çevre"]
    }
  ];

  // Gerçek veriler API'den
  const { data: apiMediaItems = [], isLoading, error } = useMediaItems();
  
  // API'den veri gelmediyse fallback kullan
  const mediaItems = apiMediaItems.length > 0 ? apiMediaItems : fallbackMediaItems;

  const filteredItems = mediaItems.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.author.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === "Tümü" || 
                       (selectedType === "Ses" && item.mediaType === "audio") ||
                       (selectedType === "Video" && item.mediaType === "video");
    
    return matchesSearch && matchesType;
  });

  const featuredItems = filteredItems.filter(item => item.isFeatured);
  const regularItems = filteredItems.filter(item => !item.isFeatured);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Kullanıcı progress'ini getir
  const fetchUserProgress = async (mediaId: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/media/progress/${mediaId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        return data.data;
      }
    } catch (error) {
      console.error('Progress fetch error:', error);
    }
    return null;
  };

  // Progress'i kaydet
  const saveProgress = async (mediaId: number, progressSeconds: number, totalDuration: number) => {
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/media/progress', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mediaId,
          progressSeconds: Math.floor(progressSeconds),
          totalDurationSeconds: Math.floor(totalDuration),
          playbackSpeed,
          completedPercentage: (progressSeconds / totalDuration) * 100
        })
      });
    } catch (error) {
      console.error('Progress save error:', error);
    }
  };

  const handlePlay = async (itemId: number) => {
    const item = mediaItems.find(item => item.id === itemId);
    if (!item) return;

    if (currentlyPlaying === itemId && isPlaying) {
      setIsPlaying(false);
      audioRef.current?.pause();
      // Progress kaydet
      if (audioRef.current) {
        await saveProgress(itemId, audioRef.current.currentTime, audioRef.current.duration);
      }
    } else {
      setIsLoadingMedia(true);
      setCurrentlyPlaying(itemId);
      
      // Kullanıcının son pozisyonunu getir
      const progress = await fetchUserProgress(itemId);
      
      if (audioRef.current) {
        // Use proxy endpoint for streaming instead of direct Object Storage URL
        audioRef.current.src = `/api/media/stream/${itemId}`;
        audioRef.current.playbackRate = playbackSpeed;
        audioRef.current.load();
        
        audioRef.current.addEventListener('loadedmetadata', () => {
          if (progress && progress.progressSeconds > 0) {
            // Resume from last position
            audioRef.current!.currentTime = progress.progressSeconds;
            setCurrentTime(progress.progressSeconds);
          }
          setIsLoadingMedia(false);
        }, { once: true });
        
        audioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch(error => {
          console.error('Audio play error:', error);
          setIsPlaying(false);
          setIsLoadingMedia(false);
        });
      }
    }
  };

  // Hız değiştirme
  const changePlaybackSpeed = (speed: number) => {
    setPlaybackSpeed(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  };

  // Star Rating Functions
  const openRatingModal = (mediaId: number) => {
    setCurrentRatingMedia(mediaId);
    setUserRating(0);
    setHoveredStar(0);
    setShowRatingModal(true);
    // Fetch existing rating
    fetchExistingRating(mediaId);
  };

  const fetchExistingRating = async (mediaId: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/media-rating/${mediaId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.data) {
          setUserRating(data.data.rating);
        }
      }
    } catch (error) {
      console.error('Rating fetch error:', error);
    }
  };

  const submitRating = async () => {
    if (!currentRatingMedia || userRating === 0) return;
    
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/media-rating', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mediaId: currentRatingMedia,
          rating: userRating
        })
      });
      setShowRatingModal(false);
      setCurrentRatingMedia(null);
    } catch (error) {
      console.error('Rating submit error:', error);
    }
  };

  // Playlist Functions
  const openPlaylistModal = (mediaId: number) => {
    setCurrentRatingMedia(mediaId);
    setShowPlaylistModal(true);
    fetchUserPlaylists();
  };

  const fetchUserPlaylists = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/playlists', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUserPlaylists(data.data || []);
      }
    } catch (error) {
      console.error('Playlists fetch error:', error);
    }
  };

  const createNewPlaylist = async () => {
    if (!newPlaylistName.trim()) return;

    try {
      const token = localStorage.getItem('token');
      await fetch('/api/playlists', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: newPlaylistName,
          description: '',
          isPublic: false
        })
      });
      setNewPlaylistName('');
      fetchUserPlaylists();
    } catch (error) {
      console.error('Playlist creation error:', error);
    }
  };

  const addToPlaylist = async (playlistId: number) => {
    if (!currentRatingMedia) return;

    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/playlists/${playlistId}/media/${currentRatingMedia}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      setShowPlaylistModal(false);
    } catch (error) {
      console.error('Add to playlist error:', error);
    }
  };

  // Edit Media Functions - removed duplicate

  const updateMedia = async (updatedData: any) => {
    if (!editingMedia) return;

    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/media/${editingMedia.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatedData)
      });
      setShowEditModal(false);
      setEditingMedia(null);
      // Refresh data
      window.location.reload();
    } catch (error) {
      console.error('Media update error:', error);
    }
  };

  // Audio event listeners - Storyteller tarzı gelişmiş takip
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      
      // Her 10 saniyede bir progress kaydet
      if (currentlyPlaying && Math.floor(audio.currentTime) % 10 === 0) {
        saveProgress(currentlyPlaying, audio.currentTime, audio.duration);
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = async () => {
      if (currentlyPlaying) {
        // Media bittiğinde progress'i %100 olarak kaydet
        await saveProgress(currentlyPlaying, audio.duration, audio.duration);
        setIsPlaying(false);
      }
    };

    const handlePause = async () => {
      if (currentlyPlaying && audio.currentTime > 0) {
        await saveProgress(currentlyPlaying, audio.currentTime, audio.duration);
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
    };
  }, [currentlyPlaying, playbackSpeed]);

  // Load user progress when component mounts
  useEffect(() => {
    const loadUserProgress = async () => {
      if (!mediaItems.length) return;
      
      const progressData: {[key: number]: any} = {};
      for (const item of mediaItems.slice(0, 10)) { // İlk 10 öğe için progress yükle
        const progress = await fetchUserProgress(item.id);
        if (progress) {
          progressData[item.id] = progress;
        }
      }
      setUserProgress(progressData);
    };

    loadUserProgress();
  }, [mediaItems]);

  const handleVolumeChange = (value: number[]) => {
    setVolume(value);
    if (audioRef.current) {
      audioRef.current.volume = value[0] / 100;
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
    }
  };

  const MediaCard = ({ item }: { item: MediaItem }) => {
    const formatDuration = (seconds?: number) => {
      if (!seconds) return "N/A";
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    const progress = userProgress[item.id];
    const hasProgress = progress && progress.progressSeconds > 0;
    const isCompleted = progress && progress.isCompleted;
    const progressPercent = hasProgress ? Math.min(100, (progress.progressSeconds / progress.totalDurationSeconds) * 100) : 0;

    return (
      <div className="bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group">
        <div className="relative cursor-pointer">
          <img 
            src={item.thumbnailUrl || "/api/placeholder/400/225"} 
            alt={item.title}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          />
          
          {/* Netflix-style Progress Bar */}
          {hasProgress && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-600">
              <div 
                className="h-full bg-red-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
          
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
            <Button
              size="lg"
              className="rounded-full w-20 h-20 bg-red-600 hover:bg-red-700 shadow-2xl transform hover:scale-110 transition-all duration-300"
              onClick={(e) => {
                e.stopPropagation();
                handlePlay(item.id);
              }}
            >
              {currentlyPlaying === item.id && isLoadingMedia ? (
                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : currentlyPlaying === item.id && isPlaying ? (
                <Pause className="w-10 h-10" />
              ) : (
                <Play className="w-10 h-10 ml-1" />
              )}
            </Button>
          </div>
          
          {/* Enhanced Badges */}
          <div className="absolute top-4 left-4 flex flex-col gap-1">
            <div className="bg-slate-900/80 text-white px-2 py-1 rounded text-sm flex items-center space-x-1">
              {item.mediaType === 'audio' ? <Music className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              <span>{item.mediaType === 'audio' ? 'Ses' : 'Video'}</span>
            </div>
            
            {isCompleted && (
              <span className="bg-green-600/90 text-white px-2 py-1 rounded text-xs font-medium">
                ✓ Tamamlandı
              </span>
            )}
            
            {hasProgress && !isCompleted && (
              <span className="bg-blue-600/90 text-white px-2 py-1 rounded text-xs font-medium">
                %{Math.round(progressPercent)}
              </span>
            )}
            
            {item.isFeatured && (
              <span className="bg-yellow-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                ÖNE ÇIKAN
              </span>
            )}
          </div>
          
          <div className="absolute top-4 right-4 bg-slate-900/80 text-white px-2 py-1 rounded text-sm">
            {formatDuration(item.durationSeconds)}
          </div>
        </div>
        
        <div className="p-4">
          <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2">{item.title}</h3>
          <p className="text-slate-600 text-sm mb-3 line-clamp-2">{item.description}</p>
          
          {/* Progress Status */}
          {progress && (
            <div className="mb-3 text-xs">
              {isCompleted ? (
                <span className="text-green-600 font-medium">
                  Tamamlanmış • {progress.playCount || 0} kez dinlendi
                </span>
              ) : hasProgress ? (
                <span className="text-blue-600">
                  Kaldığı yer: {Math.floor(progress.progressSeconds / 60)}:{(progress.progressSeconds % 60).toFixed(0).padStart(2, '0')}
                </span>
              ) : null}
            </div>
          )}
          
          <div className="flex items-center space-x-4 mb-3 text-sm text-slate-500">
            <div className="flex items-center space-x-1">
              <User className="w-4 h-4" />
              <span>{item.author.fullName}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{formatDate(item.createdAt)}</span>
            </div>
          </div>
          
          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {item.tags.slice(0, 3).map(tag => (
                <span key={tag} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 text-sm text-slate-500">
              <span>{item.viewsCount.toLocaleString()} görüntüleme</span>
              <span>{item.likesCount} beğeni</span>
            </div>
            
            <div className="flex items-center space-x-1">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  handleEditMedia(item);
                }}
                className="text-blue-500 hover:text-blue-600"
                title="Düzenle"
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  openRatingModal(item.id);
                }}
                className="text-yellow-500 hover:text-yellow-600"
                title="Değerlendir (1-5 yıldız)"
              >
                <Star className="w-4 h-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  openPlaylistModal(item.id);
                }}
                className="text-green-500 hover:text-green-600"
                title="Çalma listesine ekle"
              >
                <Bookmark className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); }}>
                <Share2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Music className="w-16 h-16 text-slate-400 mx-auto mb-4 animate-spin" />
          <p className="text-slate-600">Medya içerikleri yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Music className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <p className="text-red-600">Medya içerikleri yüklenirken hata oluştu</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      <PageNavigation />
      
      {/* Podcast Player View - Show when specific podcast is loaded */}
      {podcastId && currentPodcast && !isCurrentPodcastLoading ? (
        <div className="relative">
          {/* Hero Section for Current Podcast */}
          <div className="relative bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900 text-white py-16">
            <div className="absolute inset-0 bg-black/40" />
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
                    <Button variant="ghost" size="sm" className="text-white hover:text-gray-300">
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
      ) : podcastId && isCurrentPodcastLoading ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-white text-lg">Podcast yükleniyor...</p>
          </div>
        </div>
      ) : !podcastId ? (
        <>
          {/* Hero Section - Podcast Hub */}
          <div className="relative bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900 text-white py-8">
            <div className="absolute inset-0 bg-black/20 pt-[0px] pb-[0px] mt-[0px] mb-[0px]" />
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
            
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
                <div className="text-2xl font-bold text-white">580+</div>
                <div className="text-sm text-gray-300">Episode</div>
              </div>
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
                <div className="text-2xl font-bold text-white">8</div>
                <div className="text-sm text-gray-300">Kategori</div>
              </div>
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
                <div className="text-2xl font-bold text-white">12K+</div>
                <div className="text-sm text-gray-300">Dinleyici</div>
              </div>
              <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4">
                <div className="text-2xl font-bold text-white">4.8</div>
                <div className="text-sm text-gray-300">Ortalama</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search and Quick Filters */}
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 mb-12 border border-gray-700">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Podcast, konu veya eğitmen ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 bg-gray-700/50 border-gray-600 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filtreler
              </Button>
            </div>
          </div>
          
          {showFilters && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 border-t">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Kategori</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Medya Türü</label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {mediaTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Öne Çıkanlar */}
        <div className="mb-16">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">Öne Çıkanlar</h2>
              <p className="text-gray-400">Kişisel gelişim ve farkındalık alanında öncü içerikler</p>
            </div>
            <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700">
              <User className="w-4 h-4 mr-2" />
              Tüm İçerikler
            </Button>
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
              featuredEpisodes.slice(0, 6).map((item) => (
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
                      Bülent Gardiyanoğlu
                    </Badge>
                  </div>
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors rounded-t-lg" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button size="lg" className="rounded-full bg-white text-black hover:bg-gray-100">
                      <Play className="w-6 h-6 ml-1" />
                    </Button>
                  </div>
                </div>
                
                <CardContent className="p-4">
                  <h3 className="font-bold text-white mb-2 line-clamp-2 group-hover:text-purple-300 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                    {item.description}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-gray-400 text-sm">
                      <User className="w-4 h-4" />
                      <span className="truncate">{item.author.fullName}</span>
                    </div>
                    {item.durationSeconds && (
                      <div className="flex items-center space-x-1 text-gray-400 text-sm">
                        <Clock className="w-4 h-4" />
                        <span>{Math.floor(item.durationSeconds / 60)}dk</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-700">
                    <div className="flex items-center space-x-1">
                      <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      <span className="text-gray-400 text-sm">4.8</span>
                    </div>
                    <div className="flex items-center space-x-1 text-gray-400 text-sm">
                      <Headphones className="w-4 h-4" />
                      <span>{item.viewsCount} dinlenme</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              ))
            ) : (
              // Fallback: Bülent Gardiyanoğlu content olarak kullan
              bulentContent.slice(0, 6).map((item) => (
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
                        Öne Çıkan
                      </Badge>
                    </div>
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors rounded-t-lg" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="lg" className="rounded-full bg-white text-black hover:bg-gray-100">
                        <Play className="w-6 h-6 ml-1" />
                      </Button>
                    </div>
                  </div>
                  
                  <CardContent className="p-4">
                    <h3 className="font-bold text-white mb-2 line-clamp-2 group-hover:text-purple-300 transition-colors">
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
                    
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-700">
                      <div className="flex items-center space-x-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        <span className="text-gray-400 text-sm">4.8</span>
                      </div>
                      <div className="flex items-center space-x-1 text-gray-400 text-sm">
                        <Headphones className="w-4 h-4" />
                        <span>{item.viewsCount || 0} dinlenme</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Kategori Grid - Örneklerdeki gibi düzenli yapı */}
        <div className="mb-16">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-white">Kategoriler</h2>
            <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700">
              <List className="w-4 h-4 mr-2" />
              Tümünü Gör
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {isCategoriesLoading ? (
              // Loading skeleton
              Array.from({ length: 8 }).map((_, index) => (
                <Card key={index} className="bg-gray-800/50 border-gray-700 animate-pulse">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 bg-gray-700 rounded-lg mb-4" />
                    <div className="h-5 bg-gray-700 rounded mb-2" />
                    <div className="h-4 bg-gray-700 rounded w-3/4 mb-4" />
                    <div className="h-4 bg-gray-700 rounded w-1/2" />
                  </CardContent>
                </Card>
              ))
            ) : podcastCategories.length > 0 ? (
              // Skip "Öne Çıkanlar" category since it's shown separately above
              podcastCategories.filter(cat => cat.slug !== 'one-cikanlar').map((category) => (
                <Card key={category.id} className="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 transition-all duration-300 group cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div style={{ backgroundColor: category.color }} className="rounded-lg p-3 text-white group-hover:scale-110 transition-transform">
                        <span className="text-2xl">{category.icon}</span>
                      </div>
                      <div className="flex flex-col items-end space-y-1">
                        {category.displayOrder === 1 && (
                          <Badge className="bg-red-500 text-white text-xs">
                            <Flame className="w-3 h-3 mr-1" />
                            Trend
                          </Badge>
                        )}
                        {category.displayOrder <= 2 && (
                          <Badge className="bg-yellow-500 text-black text-xs">
                            <Star className="w-3 h-3 mr-1" />
                            Popüler
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-300 transition-colors">
                      {category.name}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                      {category.description}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-gray-400 text-sm">
                        <Headphones className="w-4 h-4" />
                        <span>{category.episodes} episod</span>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-white transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              // Fallback: Legacy categories
              legacyPodcastCategories.map((category) => (
                <Card key={category.id} className="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 transition-all duration-300 group cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`${category.color} rounded-lg p-3 text-white group-hover:scale-110 transition-transform`}>
                        {category.icon}
                      </div>
                      <div className="flex flex-col items-end space-y-1">
                        {category.trending && (
                          <Badge className="bg-red-500 text-white text-xs">
                            <Flame className="w-3 h-3 mr-1" />
                            Trend
                          </Badge>
                        )}
                        {category.featured && (
                          <Badge className="bg-yellow-500 text-black text-xs">
                            <Star className="w-3 h-3 mr-1" />
                            Öne Çıkan
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-300 transition-colors">
                      {category.name}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                      {category.description}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-gray-400 text-sm">
                        <Headphones className="w-4 h-4" />
                        <span>{category.episodes} episode</span>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-white transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>



        {/* En Yeni Episodlar */}
        <div className="mb-16">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-white">En Yeni Episodlar</h2>
            <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700">
              <Calendar className="w-4 h-4 mr-2" />
              Tümünü Gör
            </Button>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {regularItems.slice(0, 8).map((item) => (
              <Card key={item.id} className="bg-gray-800/50 border-gray-700 hover:bg-gray-700/50 transition-all duration-300 group cursor-pointer">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-l-lg flex items-center justify-center">
                      {item.mediaType === 'audio' ? (
                        <Music className="w-8 h-8 text-white" />
                      ) : (
                        <Video className="w-8 h-8 text-white" />
                      )}
                    </div>
                  </div>
                  
                  <CardContent className="flex-1 p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-bold text-white text-sm group-hover:text-purple-300 transition-colors line-clamp-2">
                        {item.title}
                      </h3>
                      <Button
                        size="sm"
                        className="rounded-full bg-gray-700 hover:bg-gray-600 text-white ml-2 flex-shrink-0"
                        onClick={() => handlePlay(item.id)}
                      >
                        <Play className="w-3 h-3" />
                      </Button>
                    </div>
                    
                    <p className="text-gray-400 text-xs mb-2 line-clamp-1">
                      {item.description}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="truncate">{item.author.fullName}</span>
                      <div className="flex items-center space-x-2 ml-2">
                        {item.durationSeconds && (
                          <span>{Math.floor(item.durationSeconds / 60)}dk</span>
                        )}
                        <span>•</span>
                        <span>{formatDate(item.createdAt)}</span>
                      </div>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Popüler Konular - Tag Cloud */}
        <div className="mb-16">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-4">Popüler Konular</h2>
            <p className="text-gray-400">En çok dinlenen konular ve etiketler</p>
          </div>
          
          <div className="flex flex-wrap justify-center gap-3">
            {[
              'Meditasyon', 'Mindfulness', 'Nefes Teknikleri', 'Yoga', 'Beslenme',
              'Doğal Yaşam', 'Spiritualite', 'Farkındalık', 'İç Huzur', 'Enerji Şifası',
              'Kişisel Gelişim', 'Motivasyon', 'Başarı', 'İlişkiler', 'Aile',
              'Kariyer', 'Girişimcilik', 'Üretkenlik', 'Sanat', 'Müzik'
            ].map((topic, index) => (
              <Badge
                key={topic}
                className={`px-4 py-2 text-sm cursor-pointer transition-all hover:scale-105 ${
                  index % 3 === 0 
                    ? 'bg-purple-500 hover:bg-purple-600 text-white' 
                    : index % 3 === 1 
                    ? 'bg-blue-500 hover:bg-blue-600 text-white'
                    : 'bg-green-500 hover:bg-green-600 text-white'
                }`}
              >
                {topic}
              </Badge>
            ))}
          </div>
        </div>

        {/* Gelişmiş Media Player - Storyteller Tarzı & Mobile Responsive */}
        {currentlyPlaying && (
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-lg shadow-2xl p-4 md:p-6 mb-8">
            {/* Player Header - Mobile Responsive */}
            <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4 mb-6">
              <div className="relative">
                <Button
                  size="lg"
                  className="rounded-full w-16 h-16 bg-red-600 hover:bg-red-700 shadow-lg"
                  onClick={() => handlePlay(currentlyPlaying)}
                  disabled={isLoadingMedia}
                >
                  {isLoadingMedia ? (
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-8 h-8" />
                  ) : (
                    <Play className="w-8 h-8 ml-1" />
                  )}
                </Button>
                {isLoadingMedia && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full animate-pulse" />
                )}
              </div>
              
              <div className="flex-1 md:order-2">
                <h3 className="font-bold text-lg md:text-xl text-white mb-1">
                  {mediaItems.find(item => item.id === currentlyPlaying)?.title}
                </h3>
                <p className="text-slate-300 text-sm">
                  {mediaItems.find(item => item.id === currentlyPlaying)?.author.fullName}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-xs bg-red-600 px-2 py-1 rounded-full">
                    {playbackSpeed}x HIZ
                  </span>
                  {userProgress[currentlyPlaying] && (
                    <span className="text-xs bg-green-600 px-2 py-1 rounded-full">
                      %{Math.round(userProgress[currentlyPlaying].completedPercentage || 0)} TAMAMLANDI
                    </span>
                  )}
                </div>
              </div>
              
              {/* Mobile Controls - Stack vertically */}
              <div className="flex flex-col md:flex-row md:items-center space-y-3 md:space-y-0 md:space-x-2 md:order-3">
                {/* Speed Controls - Full width on mobile */}
                <div className="flex justify-center md:justify-start">
                  <div className="flex items-center space-x-1 bg-slate-700 rounded-lg p-1 w-full md:w-auto justify-center md:justify-start">
                    {speedOptions.map((speed) => (
                      <Button
                        key={speed}
                        variant={playbackSpeed === speed ? "default" : "ghost"}
                        size="sm"
                        className={`text-xs h-8 flex-1 md:flex-none ${
                          playbackSpeed === speed 
                            ? "bg-red-600 text-white" 
                            : "text-slate-300 hover:text-white hover:bg-slate-600"
                        }`}
                        onClick={() => changePlaybackSpeed(speed)}
                      >
                        {speed}x
                      </Button>
                    ))}
                  </div>
                </div>
                
                {/* Volume Controls - Better mobile layout */}
                <div className="flex items-center justify-center space-x-2 bg-slate-700 rounded-lg p-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleMute}
                    className="text-slate-300 hover:text-white"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </Button>
                  
                  <div className="w-24 md:w-20">
                    <Slider
                      value={volume}
                      onValueChange={handleVolumeChange}
                      max={100}
                      step={1}
                      className="w-full [&>*]:bg-red-600"
                    />
                  </div>
                </div>
                
                {/* Rating & Playlist Actions - Mobile optimized */}
                <div className="flex items-center justify-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openRatingModal(currentlyPlaying)}
                    className="text-yellow-400 hover:text-yellow-300 hover:bg-slate-700"
                    title="Bu içeriği değerlendir (1-5 yıldız)"
                  >
                    <Star className="w-4 h-4" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openPlaylistModal(currentlyPlaying)}
                    className="text-green-400 hover:text-green-300 hover:bg-slate-700"
                    title="Çalma listesine ekle"
                  >
                    <Plus className="w-4 h-4" />
                    <List className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Advanced Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center space-x-4">
                <span className="text-sm text-slate-300 w-16 font-mono">
                  {Math.floor(currentTime / 60)}:{(currentTime % 60).toFixed(0).padStart(2, '0')}
                </span>
                
                <div className="flex-1 relative">
                  <Slider
                    value={[currentTime]}
                    onValueChange={([value]) => {
                      if (audioRef.current) {
                        audioRef.current.currentTime = value;
                        setCurrentTime(value);
                      }
                    }}
                    max={duration}
                    step={1}
                    className="w-full [&>*]:bg-red-600 [&_[role=slider]]:bg-white [&_[role=slider]]:border-red-600"
                  />
                  {/* Progress percentage indicator */}
                  <div 
                    className="absolute top-0 h-2 bg-red-600 rounded-full opacity-50 pointer-events-none"
                    style={{ width: `${(currentTime / duration) * 100}%` }}
                  />
                </div>
                
                <span className="text-sm text-slate-300 w-16 font-mono">
                  {Math.floor(duration / 60)}:{(duration % 60).toFixed(0).padStart(2, '0')}
                </span>
              </div>
              
              {/* Progress Details */}
              <div className="flex justify-between text-xs text-slate-400">
                <span>
                  {duration > 0 ? `${Math.round((currentTime / duration) * 100)}% tamamlandı` : 'Yükleniyor...'}
                </span>
                <span>
                  {duration > 0 ? `${Math.floor((duration - currentTime) / 60)} dk kaldı` : ''}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Featured Media */}
        {featuredItems.length > 0 && (
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Öne Çıkan İçerikler</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {featuredItems.map(item => (
                <MediaCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* Regular Media */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900">
              {regularItems.length} içerik bulundu
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {regularItems.map(item => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>

          {filteredItems.length === 0 && (
            <div className="text-center py-12">
              <Music className="w-24 h-24 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-600 mb-2">İçerik bulunamadı</h3>
              <p className="text-slate-500">Arama kriterlerinizi değiştirip tekrar deneyin.</p>
            </div>
          )}
        </section>
      </div>
      </>
      ) : null}
      
      {/* Hidden audio element for actual playback */}
      <audio 
        ref={audioRef} 
        className="hidden"
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration);
          }
        }}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentlyPlaying(null);
          setCurrentTime(0);
        }}
        onError={(e) => {
          console.error('Audio error:', e);
          setIsPlaying(false);
        }}
      />
      {/* Star Rating Modal */}
      <Dialog open={showRatingModal} onOpenChange={setShowRatingModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Bu içeriği değerlendirin</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center space-x-2 py-6">
            {[1, 2, 3, 4, 5].map((star) => (
              <Button
                key={star}
                variant="ghost"
                size="lg"
                className="p-1"
                onMouseEnter={() => setHoveredStar(star)}
                onMouseLeave={() => setHoveredStar(0)}
                onClick={() => setUserRating(star)}
              >
                <Star 
                  className={`w-8 h-8 ${
                    star <= (hoveredStar || userRating)
                      ? 'text-yellow-400 fill-current'
                      : 'text-gray-300'
                  }`}
                />
              </Button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRatingModal(false)}>
              İptal
            </Button>
            <Button 
              onClick={submitRating} 
              disabled={userRating === 0}
              className="bg-red-600 hover:bg-red-700"
            >
              Değerlendir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Playlist Modal */}
      <Dialog open={showPlaylistModal} onOpenChange={setShowPlaylistModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Çalma listesine ekle</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Create New Playlist */}
            <div className="flex space-x-2">
              <Input
                placeholder="Yeni çalma listesi adı..."
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                className="flex-1"
              />
              <Button 
                onClick={createNewPlaylist}
                disabled={!newPlaylistName.trim()}
                className="bg-green-600 hover:bg-green-700"
              >
                Oluştur
              </Button>
            </div>
            
            {/* Existing Playlists */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {userPlaylists.map((playlist) => (
                <div
                  key={playlist.id}
                  className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <List className="w-4 h-4 text-slate-500" />
                    <div>
                      <p className="font-medium">{playlist.name}</p>
                      <p className="text-sm text-slate-500">
                        {playlist.mediaCount} içerik
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => addToPlaylist(playlist.id)}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Ekle
                  </Button>
                </div>
              ))}
              
              {userPlaylists.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <List className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Henüz çalma listeniz yok</p>
                  <p className="text-sm">Yukarıdan yeni bir tane oluşturun</p>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPlaylistModal(false)}>
              Kapat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Edit Media Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Medya Düzenle</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {editingMedia && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">Başlık</label>
                  <Input
                    defaultValue={editingMedia.title}
                    className="w-full"
                    placeholder="Medya başlığı"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Açıklama</label>
                  <textarea
                    defaultValue={editingMedia.description}
                    className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={4}
                    placeholder="Medya açıklaması"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Hedef Yaş Grubu</label>
                    <select className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                      <option value="0-18">0-18 yaş</option>
                      <option value="19-26" selected={editingMedia.targetAgeGroup === "19-26"}>19-26 yaş</option>
                      <option value="27-35">27-35 yaş</option>
                      <option value="36-50">36-50 yaş</option>
                      <option value="50+">50+ yaş</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Üyelik Seviyesi</label>
                    <select className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                      <option value="0" selected={editingMedia.subscriptionLevel === 0}>Ücretsiz</option>
                      <option value="1" selected={editingMedia.subscriptionLevel === 1}>Premium</option>
                      <option value="2" selected={editingMedia.subscriptionLevel === 2}>VIP</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      defaultChecked={editingMedia.isFeatured}
                      className="rounded"
                    />
                    <span>Öne Çıkarılmış</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      defaultChecked={editingMedia.isActive}
                      className="rounded"
                    />
                    <span>Aktif</span>
                  </label>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditModal(false)}>
              İptal
            </Button>
            <Button onClick={() => updateMedia({})}>
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}