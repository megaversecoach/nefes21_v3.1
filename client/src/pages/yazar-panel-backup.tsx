import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  PenTool, 
  FileText, 
  BarChart3,
  Plus,
  X,
  Settings,
  User,
  BookOpen,
  TrendingUp,
  Upload,
  Camera,
  Save,
  Bold,
  Italic,
  List,
  Link,
  Quote,
  Type,
  Video,
  FileAudio,
  ListMusic,
  Filter,
  Search,
  Edit,
  Trash2,
  Play,
  Pause,
  Calendar,
  Clock,
  Eye,
  Heart,
  Underline,
  ListOrdered,
  LogOut,
  Bot,
  Loader2,
  Check,
  CheckSquare,
  Square,
  Zap,
  ImageIcon,
  CheckCircle,
  AlertCircle,
  Activity,
  Target
} from "lucide-react";

interface AuthorStats {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  inReviewPosts: number;
  totalViews: number;
  totalLikes: number;
}

function YazarPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Blog konuları için state
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [topicFilteredContents, setTopicFilteredContents] = useState<any[]>([]);

  // Blog konuları tanımları
  const blogTopics = [
    // Zihin ve Duyguların Dansı
    "Hayatını Şekillendiren Sessiz Güç: Düşüncelerinle Barışmak",
    "Kalbine Sığmayan Duygularla Nasıl Şefkatle Kucaklaşılır?",
    "Zihinsel Karmaşayı Hafifletmenin Kalpten Gelen Yolları",
    "İçindeki Ses Sana Nasıl Hitap Ediyor? Kendinle Şefkatli Diyalog",
    "Köklerden Gelen Duygusal Kalıpları Şifalandırmak Mümkün mü?",
    
    // Farkındalık ve Ruhsal Derinlik
    "Nefesle Kalbine Yolculuk: Şimdi'de Olmanın Hafifliği",
    "Zamanı Bırakmak: Geçmişin Yükünü Kalbinden İndirmek",
    "Doğanın Kalbinde Kendini Dinlemek",
    "Ruhunu Saran Tınılar: Meditasyon Müziği ile Derinleşmek",
    "Yeni Bir Güne Uyanırken Ruhunla Buluşmak",
    
    // Beden, Zihin ve Ruhun Ahengi
    "Enerji Merkezlerin Ne Anlatıyor? Ruhsal Denge İçin Pratikler",
    "Gecenin Şifasında Kaybolmak: Ruhun Dinlendiği Ritüeller",
    "Her Adımda İç Sesinle Buluşmak",
    "Derin Nefeslerle Duygularını Serbest Bırakmak",
    "Sessizlikle Dolu Bir Gün: Ruhuna Alan Açmak",
    
    // İlişkilerde Farkındalık ve Duygusal Zeka
    "Hayır Diyebilmek: Kalbine Sadık Kalmanın Gücü",
    "Başkasını Anlamadan Önce Kendini Anlamak: Gerçek Empati",
    "İçindekileri Kelimelere Dökmek: Duygusal Dürüstlük",
    "Kendini Başkasında Görmek: Aynalama ile Derin Bağlar Kurmak",
    "Aynı Döngüleri Neden Yaşıyorum? İlişkisel Kalıpları Dönüştürmek",
    
    // Yaşamın Anlamı ve Ruhsal Keşif
    "Ben Kimim, Neden Buradayım? Derin Sorgulamalar",
    "Evrensel Dengeyle Uyumlanmak: Ruhunla Barış İçinde Yaşamak",
    "Hayat Yolculuğunda Kalbine Kulak Ver",
    "Dış Dünyadan İçsel Gerçekliğe: Varlık Bilinci ile Yaşamak",
    "Hedeflerinin Arkasındaki Duygusal Motiveyi Keşfet",
    
    // Yeni Nesil Farkındalık Araçları
    "Yapay Zeka ile Kişisel Gelişimde Fayda Sağlamak Mümkün mü?",
    "Dijital Dünyada Kalbine Alan Açmak: Mindfulness Uygulamaları",
    "Kendini Tanımak mı, Etiketlemek mi? Kişilik Testlerinin Psikolojisi",
    "Zihin Haritaları ile İçsel Dönüşümü Adım Adım Planlamak",
    "Ruhsal Enerji Kaynaklarını Günlük Hayatta Yeniden Canlandırmak"
  ];

  // Blog konu bazlı filtreleme fonksiyonu
  const filterContentsByTopic = (topic: string) => {
    if (!contents || contents.length === 0) return;
    
    const filtered = contents.filter((content: any) => {
      const title = content.title || '';
      const contentBody = content.content || '';
      
      // Basit anahtar kelime eşleştirmesi ile ilgili konuları bulma
      const topicKeywords = topic.toLowerCase().split(' ').slice(0, 3); // İlk 3 kelime
      const combinedText = (title + ' ' + contentBody).toLowerCase();
      
      return topicKeywords.some(keyword => 
        keyword.length > 3 && combinedText.includes(keyword)
      );
    });
    
    setTopicFilteredContents(filtered);
    setSelectedTopic(topic);
    
    // İçerikler sekmesine geç ve arama terimini temizle
    setActiveSection('content');
    toast({
      title: "Konu Filtrelendi",
      description: `"${topic}" konusunda ${filtered.length} makale bulundu.`,
    });
  };

  // Konu bazlı makale sayısını hesaplama
  const getTopicArticleCount = (topic: string) => {
    if (!contents || contents.length === 0) return 0;
    
    const topicKeywords = topic.toLowerCase().split(' ').slice(0, 3);
    return contents.filter((content: any) => {
      const title = content.title || '';
      const contentBody = content.content || '';
      const combinedText = (title + ' ' + contentBody).toLowerCase();
      
      return topicKeywords.some(keyword => 
        keyword.length > 3 && combinedText.includes(keyword)
      );
    }).length;
  };

  // Create AI Enhancement Functions
  const handleCreateAIEnhance = async (action: 'improve' | 'expand' | 'simplify' | 'custom') => {
    if (!contentBody.trim()) {
      toast({
        title: "Hata",
        description: "Önce içerik yazınız. AI ile düzenlemek için metin gerekli.",
        variant: "destructive"
      });
      return;
    }

    setIsCreateAIProcessing(true);
    setCreateAiProcessStatus('Bağlantı kuruluyor...');

    try {
      const actionTexts = {
        improve: 'İyileştir',
        expand: 'Genişlet', 
        simplify: 'Sadeleştir',
        custom: 'Düzenle'
      };

      setCreateAiProcessStatus(`${actionTexts[action]} işlemi başlatılıyor...`);

      const token = localStorage.getItem('authToken');
      console.log('Token kontrol AI enhance:', token ? 'var' : 'yok', token?.substring(0, 20));
      
      if (!token) {
        throw new Error('Oturum bilgisi bulunamadı. Lütfen yeniden giriş yapın.');
      }
      
      const response = await fetch('/api/ai-consultant/enhance-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: contentTitle,
          content: contentBody,
          action: action,
          provider: createAiProvider,
          customPrompt: action === 'custom' ? createCustomPrompt : undefined
        })
      });

      if (!response.ok) {
        throw new Error(`Sunucu hatası: ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.enhancedContent) {
        setContentBody(result.enhancedContent);
        
        // Visual editor'da ise içeriği güncelle
        if (contentEditorMode === 'visual' && contentEditorRef.current) {
          contentEditorRef.current.innerHTML = result.enhancedContent;
        }

        toast({
          title: "Başarılı",
          description: `İçerik ${createAiProvider === 'openai' ? 'OpenAI' : 'Gemini'} ile ${actionTexts[action].toLowerCase()}ildi.`
        });
      } else {
        throw new Error(result.error || 'AI işlemi başarısız');
      }
    } catch (error: any) {
      console.error('Create AI enhancement error:', error);
      
      let errorMessage = "İçerik düzenlenirken bir hata oluştu";
      if (error.message && error.message.includes('401')) {
        errorMessage = "Oturum süreniz dolmuş. Lütfen yeniden giriş yapın.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "AI İşlem Hatası",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsCreateAIProcessing(false);
      setCreateAiProcessStatus('');
    }
  };

  // Create DALL-E Image Generation
  const handleCreateGenerateImageDALLE = async () => {
    if (!contentTitle.trim()) {
      toast({
        title: "Hata", 
        description: "Görsel oluşturmak için başlık gerekli.",
        variant: "destructive"
      });
      return;
    }

    setIsCreateGeneratingImageDALLE(true);
    setCreateImageGenerationStatusDALLE('DALL-E bağlantısı kuruluyor...');

    try {
      setCreateImageGenerationStatusDALLE('İçerik analiz ediliyor...');
      
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/ai-consultant/generate-image-dalle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: contentTitle,
          content: contentBody || ''
        })
      });

      if (!response.ok) {
        throw new Error(`Sunucu hatası: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.data?.imageUrl) {
        // Kapak resmi URL'sini güncelle
        setContentCoverImage(result.data.imageUrl);
        
        toast({
          title: "Görsel Oluşturuldu",
          description: "DALL-E ile görsel başarıyla oluşturuldu ve kapak resmi olarak ayarlandı."
        });
      } else {
        throw new Error(result.message || 'Görsel oluşturulamadı');
      }
    } catch (error: any) {
      console.error('Create DALL-E error:', error);
      toast({
        title: "DALL-E Hatası",
        description: error.message || "Görsel oluşturulurken hata oluştu",
        variant: "destructive"
      });
    } finally {
      setIsCreateGeneratingImageDALLE(false);
      setCreateImageGenerationStatusDALLE('');
    }
  };

  // Create Gemini Image Generation
  const handleCreateGenerateImageGemini = async () => {
    if (!contentTitle.trim()) {
      toast({
        title: "Hata",
        description: "Görsel oluşturmak için başlık gerekli.",
        variant: "destructive"
      });
      return;
    }

    setIsCreateGeneratingImageGemini(true);
    setCreateImageGenerationStatusGemini('Gemini bağlantısı kuruluyor...');

    try {
      setCreateImageGenerationStatusGemini('İçerik analiz ediliyor...');
      
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/ai-consultant/generate-image-gemini', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: contentTitle,
          content: contentBody || ''
        })
      });

      if (!response.ok) {
        throw new Error(`Sunucu hatası: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.data?.imageUrl) {
        // Kapak resmi URL'sini güncelle
        setContentCoverImage(result.data.imageUrl);
        
        toast({
          title: "Görsel Oluşturuldu",
          description: "Gemini ile görsel başarıyla oluşturuldu ve kapak resmi olarak ayarlandı."
        });
      } else {
        throw new Error(result.message || 'Görsel oluşturulamadı');
      }
    } catch (error: any) {
      console.error('Create Gemini error:', error);
      toast({
        title: "Gemini Hatası", 
        description: error.message || "Görsel oluşturulurken hata oluştu",
        variant: "destructive"
      });
    } finally {
      setIsCreateGeneratingImageGemini(false);
      setCreateImageGenerationStatusGemini('');
    }
  };
  const [activeSection, setActiveSection] = useState('dashboard');
  const [profileData, setProfileData] = useState({
    fullName: '',
    bio: '',
    profileImage: ''
  });
  const [imageUploading, setImageUploading] = useState(false);
  const [bioEditorMode, setBioEditorMode] = useState('visual'); // 'visual' veya 'text'
  const bioEditorRef = useRef<HTMLDivElement>(null);
  const [editorInitialized, setEditorInitialized] = useState(false);
  const [isEditorFocused, setIsEditorFocused] = useState(false);
  const [contentFilter, setContentFilter] = useState('all'); // 'all', 'video', 'text', 'podcast', 'playlist'
  const [contentSearchTerm, setContentSearchTerm] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all'); // 'all', 'tr', 'en', 'de', 'nl', 'fr', 'ar', 'az', 'es', 'it', 'ja', 'ru'
  
  // İçerik düzenleme modalı için state'ler
  const [editingContent, setEditingContent] = useState<any>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editMediaUrl, setEditMediaUrl] = useState('');
  const [editCoverImage, setEditCoverImage] = useState('');
  const [editStatus, setEditStatus] = useState<'draft' | 'review' | 'published'>('draft');
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  const [aiProcessStatus, setAiProcessStatus] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiProvider, setAiProvider] = useState<'openai' | 'gemini'>('openai');
  const [customPrompt, setCustomPrompt] = useState('');
  const [showAIControls, setShowAIControls] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageGenerationStatus, setImageGenerationStatus] = useState('');
  
  // Gemini görsel oluşturma state'leri
  const [isGeneratingImageGemini, setIsGeneratingImageGemini] = useState(false);
  const [imageGenerationStatusGemini, setImageGenerationStatusGemini] = useState('');
  
  // Toplu AI düzenleme için state'ler
  const [selectedArticles, setSelectedArticles] = useState<Set<number>>(new Set());
  const [bulkAIProcessing, setBulkAIProcessing] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [bulkTotal, setBulkTotal] = useState(0);
  const [currentProcessingArticle, setCurrentProcessingArticle] = useState<string>('');
  const [bulkAIProvider, setBulkAIProvider] = useState<'openai' | 'gemini'>('openai');
  const [bulkCustomPrompt, setBulkCustomPrompt] = useState('');
  const [bulkAIAction, setBulkAIAction] = useState<'improve' | 'expand' | 'simplify' | 'custom'>('improve');
  const [showBulkAIPanel, setShowBulkAIPanel] = useState(false);
  
  // Create AI İşlemleri için state'ler
  const [showCreateAIControls, setShowCreateAIControls] = useState(false);
  const [isCreateAIProcessing, setIsCreateAIProcessing] = useState(false);
  const [createAiProcessStatus, setCreateAiProcessStatus] = useState('');
  const [createAiProvider, setCreateAiProvider] = useState<'openai' | 'gemini'>('openai');
  const [createCustomPrompt, setCreateCustomPrompt] = useState('');
  
  // Create AI Görsel Oluşturma state'leri - DALL-E
  const [isCreateGeneratingImageDALLE, setIsCreateGeneratingImageDALLE] = useState(false);
  const [createImageGenerationStatusDALLE, setCreateImageGenerationStatusDALLE] = useState('');
  
  // Create AI Görsel Oluşturma state'leri - Gemini
  const [isCreateGeneratingImageGemini, setIsCreateGeneratingImageGemini] = useState(false);
  const [createImageGenerationStatusGemini, setCreateImageGenerationStatusGemini] = useState('');
  
  // İçerik editörü için state'ler
  const [contentTitle, setContentTitle] = useState('');
  const [contentBody, setContentBody] = useState('');
  const [contentCategory, setContentCategory] = useState('');
  const [contentType, setContentType] = useState<'video' | 'text' | 'podcast' | 'playlist'>('text');
  const [contentStatus, setContentStatus] = useState<'draft' | 'review' | 'published'>('draft');
  const [contentCoverImage, setContentCoverImage] = useState('');
  const [contentEditorMode, setContentEditorMode] = useState<'visual' | 'text'>('visual');
  const contentEditorRef = useRef<HTMLDivElement>(null);
  const [isContentEditorFocused, setIsContentEditorFocused] = useState(false);
  // Video dosyaları için state (çoklu dosya desteği)
  const [contentVideoFiles, setContentVideoFiles] = useState<Array<{id: number, url: string, title: string, duration: string, quality: string}>>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDuration, setVideoDuration] = useState('');
  const [videoQuality, setVideoQuality] = useState('');
  
  // Podcast dosyaları için state (çoklu dosya desteği)
  const [contentAudioFiles, setContentAudioFiles] = useState<Array<{id: number, url: string, title: string, duration: string, format: string}>>([]);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioTitle, setAudioTitle] = useState('');
  const [audioDuration, setAudioDuration] = useState('');
  const [audioFormat, setAudioFormat] = useState('');
  
  // Playlist öğeleri için state (metin, müzik, video karışık)
  const [playlistItems, setPlaylistItems] = useState<Array<{id: number, type: 'text' | 'audio' | 'video', title: string, content: string, url?: string, duration?: string}>>([]);
  const [playlistItemType, setPlaylistItemType] = useState<'text' | 'audio' | 'video'>('text');
  const [playlistItemTitle, setPlaylistItemTitle] = useState('');
  const [playlistItemContent, setPlaylistItemContent] = useState('');
  const [playlistItemUrl, setPlaylistItemUrl] = useState('');
  const [playlistItemDuration, setPlaylistItemDuration] = useState('');

  // Playlist item URL metadata alma
  const handlePlaylistItemUrlChange = async (url: string, type: 'video' | 'audio') => {
    setPlaylistItemUrl(url);
    
    if (url.trim() && type === 'video') {
      try {
        const response = await fetch('/api/video/metadata', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ url: url.trim() })
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            const { duration, title } = result.data;
            
            if (duration) {
              setPlaylistItemDuration(duration);
            }
            
            if (title && !playlistItemTitle.trim()) {
              setPlaylistItemTitle(title);
            }
          }
        }
      } catch (error) {
        console.error('Playlist video metadata error:', error);
      }
    } else if (url.trim() && type === 'audio') {
      // Audio metadata alma
      try {
        const audio = document.createElement('audio');
        audio.preload = 'metadata';
        
        audio.onloadedmetadata = () => {
          const duration = Math.floor(audio.duration);
          const minutes = Math.floor(duration / 60);
          const seconds = duration % 60;
          
          setPlaylistItemDuration(`${minutes}:${seconds.toString().padStart(2, '0')}`);
        };
        
        audio.src = url;
      } catch (error) {
        console.error('Audio metadata error:', error);
      }
    }
  };

  // Video URL değiştiğinde otomatik metadata alma
  const handleVideoUrlChange = async (url: string) => {
    setVideoUrl(url);
    
    if (url.trim()) {
      toast({
        title: "Video Analiz Ediliyor",
        description: "Video bilgileri alınıyor...",
      });
      
      try {
        const response = await fetch('/api/video/metadata', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ url: url.trim() })
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            const { duration, quality, title } = result.data;
            
            if (duration) {
              setVideoDuration(duration);
            }
            
            if (quality) {
              setVideoQuality(quality);
            }
            
            if (title && !videoTitle.trim()) {
              setVideoTitle(title);
            }
            
            toast({
              title: "Video Bilgileri Alındı",
              description: `${title ? `${title} - ` : ''}${duration ? `Süre: ${duration}` : ''}${quality ? ` (${quality})` : ''}`,
            });
          }
        }
      } catch (error) {
        console.error('Video metadata error:', error);
        toast({
          title: "Uyarı",
          description: "Video bilgileri alınamadı, manuel olarak girebilirsiniz",
          variant: "destructive"
        });
      }
    }
  };

  // Audio URL için metadata alma
  const handleAudioUrlChange = async (url: string) => {
    setAudioUrl(url);
    
    if (url.trim()) {
      try {
        const audio = document.createElement('audio');
        audio.preload = 'metadata';
        
        audio.onloadedmetadata = () => {
          const duration = Math.floor(audio.duration);
          const minutes = Math.floor(duration / 60);
          const seconds = duration % 60;
          
          setAudioDuration(`${minutes}:${seconds.toString().padStart(2, '0')}`);
          
          // Format algılama
          const extension = url.split('.').pop()?.toLowerCase();
          if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(extension || '')) {
            setAudioFormat(extension || '');
          }
          
          toast({
            title: "Ses Bilgileri Alındı",
            description: `Süre: ${minutes}:${seconds.toString().padStart(2, '0')}`,
          });
        };
        
        audio.src = url;
      } catch (error) {
        console.error('Audio metadata alma hatası:', error);
      }
    }
  };

  // Video dosyası ekleme fonksiyonu
  const addVideoFile = () => {
    if (!videoUrl.trim() || !videoTitle.trim()) {
      toast({
        title: "Hata",
        description: "Video URL ve başlık gerekli",
        variant: "destructive"
      });
      return;
    }

    if (contentVideoFiles.length >= 100) {
      toast({
        title: "Limit Aşıldı",
        description: "En fazla 100 video dosyası ekleyebilirsiniz",
        variant: "destructive"
      });
      return;
    }

    const newVideo = {
      id: Date.now(),
      url: videoUrl.trim(),
      title: videoTitle.trim(),
      duration: videoDuration.trim(),
      quality: videoQuality
    };

    setContentVideoFiles(prev => [...prev, newVideo]);
    setVideoUrl('');
    setVideoTitle('');
    setVideoDuration('');
    setVideoQuality('');
  };

  // Video dosyası kaldırma fonksiyonu
  const removeVideoFile = (id: number) => {
    setContentVideoFiles(prev => prev.filter(video => video.id !== id));
  };

  // Audio dosyası ekleme fonksiyonu
  const addAudioFile = () => {
    if (!audioUrl.trim() || !audioTitle.trim()) {
      toast({
        title: "Hata",
        description: "Audio URL ve başlık gerekli",
        variant: "destructive"
      });
      return;
    }

    if (contentAudioFiles.length >= 100) {
      toast({
        title: "Limit Aşıldı",
        description: "En fazla 100 ses dosyası ekleyebilirsiniz",
        variant: "destructive"
      });
      return;
    }

    const newAudio = {
      id: Date.now(),
      url: audioUrl.trim(),
      title: audioTitle.trim(),
      duration: audioDuration.trim(),
      format: audioFormat
    };

    setContentAudioFiles(prev => [...prev, newAudio]);
    setAudioUrl('');
    setAudioTitle('');
    setAudioDuration('');
    setAudioFormat('');
  };

  // Audio dosyası kaldırma fonksiyonu
  const removeAudioFile = (id: number) => {
    setContentAudioFiles(prev => prev.filter(audio => audio.id !== id));
  };

  // Playlist öğesi ekleme fonksiyonu
  const addPlaylistItem = () => {
    if (!playlistItemTitle.trim() || !playlistItemContent.trim()) {
      toast({
        title: "Hata",
        description: "Başlık ve içerik gerekli",
        variant: "destructive"
      });
      return;
    }

    if (playlistItems.length >= 100) {
      toast({
        title: "Limit Aşıldı",
        description: "En fazla 100 playlist öğesi ekleyebilirsiniz",
        variant: "destructive"
      });
      return;
    }

    const newItem = {
      id: Date.now(),
      type: playlistItemType,
      title: playlistItemTitle.trim(),
      content: playlistItemContent.trim(),
      url: playlistItemUrl.trim() || undefined,
      duration: playlistItemDuration.trim() || undefined
    };

    setPlaylistItems(prev => [...prev, newItem]);
    setPlaylistItemTitle('');
    setPlaylistItemContent('');
    setPlaylistItemUrl('');
    setPlaylistItemDuration('');
  };

  // Playlist öğesi kaldırma fonksiyonu
  const removePlaylistItem = (id: number) => {
    setPlaylistItems(prev => prev.filter(item => item.id !== id));
  };

  // İçerik kaydetme fonksiyonu
  const handleContentSubmit = async () => {
    try {
      if (!contentTitle.trim()) {
        toast({
          title: "Hata",
          description: "İçerik başlığı boş olamaz",
          variant: "destructive"
        });
        return;
      }

      if (!contentBody.trim()) {
        toast({
          title: "Hata", 
          description: "İçerik metni boş olamaz",
          variant: "destructive"
        });
        return;
      }

      if (!contentCategory) {
        toast({
          title: "Hata",
          description: "Lütfen bir kategori seçin",
          variant: "destructive"
        });
        return;
      }

      const token = localStorage.getItem('authToken');
      if (!token) {
        toast({
          title: "Hata",
          description: "Oturum süresi dolmuş, lütfen yeniden giriş yapın",
          variant: "destructive"
        });
        return;
      }

      // İçerik verilerini hazırla
      const contentData = {
        title: contentTitle.trim(),
        content: contentBody.trim(),
        category: contentCategory,
        type: contentType,
        status: contentStatus,
        coverImage: contentCoverImage.trim() || undefined,
        // Video için çoklu dosya listesi
        ...(contentType === 'video' && {
          videoFiles: contentVideoFiles,
          totalVideos: contentVideoFiles.length
        }),
        // Podcast için çoklu dosya listesi
        ...(contentType === 'podcast' && {
          audioFiles: contentAudioFiles,
          totalAudios: contentAudioFiles.length
        }),
        // Playlist için karışık öğe listesi
        ...(contentType === 'playlist' && {
          playlistItems: playlistItems,
          totalItems: playlistItems.length
        })
      };

      const response = await fetch('/api/content-articles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(contentData)
      });

      if (response.ok) {
        toast({
          title: "Başarılı",
          description: "İçerik başarıyla kaydedildi",
        });
        
        // Formu temizle
        setContentTitle('');
        setContentBody('');
        setContentCategory('');
        setContentType('text');
        setContentStatus('draft');
        setContentCoverImage('');
        // Video state'lerini temizle
        setContentVideoFiles([]);
        setVideoUrl('');
        setVideoTitle('');
        setVideoDuration('');
        setVideoQuality('');
        // Audio state'lerini temizle
        setContentAudioFiles([]);
        setAudioUrl('');
        setAudioTitle('');
        setAudioDuration('');
        setAudioFormat('');
        // Playlist state'lerini temizle
        setPlaylistItems([]);
        setPlaylistItemType('text');
        setPlaylistItemTitle('');
        setPlaylistItemContent('');
        setPlaylistItemUrl('');
        setPlaylistItemDuration('');
        
        // İçeriklerim sekmesine geç
        setActiveSection('content');
      } else {
        const errorData = await response.json();
        toast({
          title: "Hata",
          description: errorData.message || "İçerik kaydedilirken hata oluştu",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('İçerik kaydetme hatası:', error);
      toast({
        title: "Hata",
        description: "Beklenmeyen bir hata oluştu",
        variant: "destructive"
      });
    }
  };

  // Token kontrolü ve kullanıcı bilgilerini al - sadece bir kez çalıştır
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('authToken');
        console.log('Yazar Panel - Token kontrol:', token ? 'var' : 'yok');
        
        if (!token) {
          console.log('Token bulunamadı, kullanıcı giriş yapmalı');
          setLoading(false);
          // Yönlendirme kaldırıldı - sayfa üzerinde kalacak
          return;
        }

        // Kullanıcı bilgilerini al
        const response = await fetch('/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const userData = await response.json();
          console.log('Kullanıcı bilgileri:', userData);
          
          // API direkt user objesi döndürür, success wrapper yok
          if (userData.role !== 'author' && userData.role !== 'admin') {
            toast({
              title: "Yetkisiz Erişim",
              description: "Bu panele sadece yazarlar ve adminler erişebilir",
              variant: "destructive"
            });
            setLoading(false);
            // Yönlendirme kaldırıldı - kullanıcı sayfada kalacak
            return;
          }
          setUser(userData);
          setProfileData({
            fullName: userData.fullName || '',
            bio: userData.bio || '',
            profileImage: userData.profileImage || ''
          });
          
          // Editör durumunu işaret et
          setEditorInitialized(true);
        } else {
          throw new Error('Token geçersiz');
        }
      } catch (error) {
        console.error('Auth hatası:', error);
        localStorage.removeItem('authToken');
        setLoading(false);
        // Yönlendirme kaldırıldı - kullanıcı sayfada kalacak
      } finally {
        setLoading(false);
      }
    };

    // Sadece loading true ise ve user henüz set edilmemişse çalıştır
    if (loading && !user) {
      checkAuth();
    }
  }, []); // Dependency array boş - sadece mount'ta çalışsın

  // Editör içeriğini sadece ilk yüklemede ayarla
  useEffect(() => {
    if (bioEditorRef.current && profileData.bio && editorInitialized && !isEditorFocused) {
      if (bioEditorRef.current.innerHTML !== profileData.bio) {
        bioEditorRef.current.innerHTML = profileData.bio;
      }
    }
  }, [profileData.bio, editorInitialized, isEditorFocused]);

  // Yazar istatistiklerini al
  const { data: stats } = useQuery<AuthorStats>({
    queryKey: ['/api/author/stats'],
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 dakika
  });

  // İçerikleri database'den çek
  const { data: contents = [], isLoading: contentsLoading } = useQuery({
    queryKey: ['/api/author/contents', contentFilter, contentSearchTerm, languageFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('filter', contentFilter);
      if (contentSearchTerm) {
        params.append('search', contentSearchTerm);
      }
      if (languageFilter !== 'all') {
        params.append('language', languageFilter);
      }
      
      const response = await fetch(`/api/author/contents?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('İçerikler alınamadı');
      }
      
      const result = await response.json();
      return result.success ? result.data : [];
    },
    enabled: !!user,
    staleTime: 30 * 1000, // 30 saniye
  });

  // Makale seçim toggle fonksiyonu
  const toggleArticleSelection = (articleId: number) => {
    const newSelection = new Set(selectedArticles);
    if (newSelection.has(articleId)) {
      newSelection.delete(articleId);
    } else {
      newSelection.add(articleId);
    }
    setSelectedArticles(newSelection);
  };

  // Tümünü seç/seçimi kaldır fonksiyonu
  const toggleSelectAll = () => {
    if (selectedArticles.size === filteredContents.length) {
      setSelectedArticles(new Set());
    } else {
      const allIds = new Set(filteredContents.map((content: any) => content.id as number));
      setSelectedArticles(allIds);
    }
  };

  // Toplu AI düzenleme fonksiyonu
  const handleBulkAIProcessing = async () => {
    if (selectedArticles.size === 0) {
      toast({
        title: "Hata",
        description: "Düzenlemek için en az bir makale seçmelisiniz",
        variant: "destructive"
      });
      return;
    }

    setBulkAIProcessing(true);
    setBulkProgress(0);
    setBulkTotal(selectedArticles.size);
    
    const selectedIds = Array.from(selectedArticles);
    
    try {
      for (let i = 0; i < selectedIds.length; i++) {
        const articleId = selectedIds[i];
        const article = filteredContents.find((c: any) => c.id === articleId);
        
        if (!article) continue;
        
        setCurrentProcessingArticle(article.title);
        
        try {
          const response = await fetch('/api/ai-content/enhance', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('authToken')}`
            },
            body: JSON.stringify({
              content: article.content || article.body || '',
              action: bulkAIAction,
              provider: bulkAIProvider,
              customPrompt: bulkCustomPrompt,
              language: 'Turkish',
              tone: 'professional'
            })
          });

          if (response.ok) {
            const result = await response.json();
            
            if (result.success && result.data.content) {
              // Düzenlenmiş içeriği kaydet
              const updateResponse = await fetch(`/api/author/content/${articleId}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify({
                  content: result.data.content
                })
              });

              if (!updateResponse.ok) {
                console.error(`Article ${articleId} update failed`);
              }
            }
          }
        } catch (error) {
          console.error(`Article ${articleId} AI processing failed:`, error);
        }
        
        setBulkProgress(i + 1);
        
        // Her işlem arası kısa bekleme
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      toast({
        title: "Başarılı!",
        description: `${selectedArticles.size} makale AI ile düzenlendi`,
      });
      
      // İçerikleri yenile
      queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
      
      // Seçimi temizle
      setSelectedArticles(new Set());
      setShowBulkAIPanel(false);
      
    } catch (error) {
      console.error('Bulk AI processing error:', error);
      toast({
        title: "Hata",
        description: "Toplu AI düzenleme sırasında bir hata oluştu",
        variant: "destructive"
      });
    } finally {
      setBulkAIProcessing(false);
      setBulkProgress(0);
      setBulkTotal(0);
      setCurrentProcessingArticle('');
    }
  };

  // AI content enhancement function
  const handleAIEnhance = async (action: 'improve' | 'expand' | 'simplify' | 'custom') => {
    if (!editContent || isAIProcessing) return;
    
    // Özel komut kontrolü
    if (action === 'custom' && !customPrompt.trim()) {
      toast({
        title: "Hata",
        description: "Özel talimat alanını doldurun",
        variant: "destructive",
      });
      return;
    }
    
    setIsAIProcessing(true);
    setAiProcessStatus('AI bağlantısı kuruluyor...');
    
    try {
      // Progress durumları
      setTimeout(() => setAiProcessStatus('İçerik analiz ediliyor...'), 500);
      setTimeout(() => setAiProcessStatus('AI modeli işleniyor...'), 1500);
      const response = await fetch('/api/ai-content/enhance', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: editContent,
          action,
          provider: aiProvider,
          customPrompt: customPrompt || undefined,
          language: 'Turkish',
          tone: 'professional',
          targetLength: action === 'expand' ? Math.max(500, editContent.length * 2) : undefined
        })
      });
      
      const result = await response.json();
      
      if (result.success && result.data.content) {
        setEditContent(result.data.content);
        const actionText = action === 'improve' ? 'iyileştirildi' : 
                          action === 'expand' ? 'genişletildi' : 
                          action === 'simplify' ? 'sadeleştirildi' : 
                          'özel talimatla düzenlendi';
        
        toast({
          title: 'İçerik Geliştirildi',
          description: `İçeriğiniz ${aiProvider.toUpperCase()} ile ${actionText}.`,
        });
      } else {
        throw new Error(result.message || 'AI işlemi başarısız');
      }
    } catch (error) {
      console.error('AI enhancement error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata oluştu';
      toast({
        title: 'AI İşlemi Başarısız',
        description: `Hata: ${errorMessage}. Lütfen tekrar deneyin.`,
        variant: 'destructive'
      });
    } finally {
      setIsAIProcessing(false);
      setAiProcessStatus('');
    }
  };
  
  // Gemini ile görsel oluşturma fonksiyonu
  const handleGenerateImageGemini = async () => {
    if (!editContent || !editTitle || isGeneratingImageGemini) return;
    
    setIsGeneratingImageGemini(true);
    setImageGenerationStatusGemini('İçerik analiz ediliyor...');
    
    try {
      setTimeout(() => setImageGenerationStatusGemini('Gemini 2.0 Flash Preview bağlantısı kuruluyor...'), 500);
      setTimeout(() => setImageGenerationStatusGemini('Görsel oluşturuluyor...'), 1500);
      
      const response = await fetch('/api/ai-content/generate-image-gemini', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: editContent,
          title: editTitle,
          language: 'Turkish'
        })
      });

      const result = await response.json();
      
      console.log('🖼️ Gemini API Response:', { success: result.success, imageUrl: result.data?.imageUrl?.substring(0, 100) + '...' });
      
      if (result.success && result.data?.imageUrl) {
        // Gemini'nin dosya URL'sini kontrol et - data: ile başlıyorsa hata
        if (result.data.imageUrl.startsWith('data:')) {
          console.error('❌ Gemini hala base64 döndürüyor:', result.data.imageUrl.substring(0, 50));
          throw new Error('Gemini sistemi hala base64 kodları döndürüyor. Lütfen sistem yöneticisine bildirin.');
        }
        
        // Gemini görselini Kapak Resmi URL alanına ekle
        setEditCoverImage(result.data.imageUrl);
        
        console.log('✅ Gemini görsel Kapak Resmi URL alanına eklendi:', result.data.imageUrl);
        
        toast({
          title: 'Gemini Görsel Oluşturuldu',
          description: `Görsel /uploads/images/ klasörüne kaydedildi ve Kapak Resmi URL alanına eklendi.`,
        });
      } else {
        throw new Error(result.message || 'Gemini görsel oluşturma başarısız');
      }
    } catch (error) {
      console.error('Gemini image generation error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata oluştu';
      toast({
        title: 'Gemini Görsel Oluşturma Başarısız',
        description: `Hata: ${errorMessage}. Lütfen tekrar deneyin.`,
        variant: 'destructive'
      });
    } finally {
      setIsGeneratingImageGemini(false);
      setImageGenerationStatusGemini('');
    }
  };
  
  // DALL-E ile görsel oluşturma fonksiyonu
  const handleGenerateImage = async () => {
    if (!editContent || isGeneratingImage) return;
    
    setIsGeneratingImage(true);
    setImageGenerationStatus('İçerik analiz ediliyor...');
    
    try {
      // İçerik analizini OpenAI'a gönder
      setTimeout(() => setImageGenerationStatus('Görsel promtu oluşturuluyor...'), 500);
      setTimeout(() => setImageGenerationStatus('DALL-E ile görsel oluşturuluyor...'), 1500);
      
      const response = await fetch('/api/ai-content/generate-image', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: editContent,
          title: editTitle,
          language: 'Turkish'
        })
      });
      
      const result = await response.json();
      
      if (result.success && result.data?.imageUrl) {
        // DALL-E görselini Kapak Resmi URL alanına ekle
        setEditCoverImage(result.data.imageUrl);
        
        console.log('✅ DALL-E görsel Kapak Resmi URL alanına eklendi:', result.data.imageUrl);
        
        toast({
          title: 'DALL-E Görsel Oluşturuldu',
          description: `DALL-E 3 ile görsel başarıyla oluşturuldu ve Kapak Resmi URL alanına eklendi.`,
        });
      } else {
        throw new Error(result.message || 'DALL-E görsel oluşturma başarısız');
      }
    } catch (error) {
      console.error('Image generation error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata oluştu';
      toast({
        title: 'Görsel Oluşturma Başarısız',
        description: `Hata: ${errorMessage}. Lütfen tekrar deneyin.`,
        variant: 'destructive'
      });
    } finally {
      setIsGeneratingImage(false);
      setImageGenerationStatus('');
    }
  };

  // Get AI suggestions
  const handleGetSuggestions = async () => {
    if (!editContent) return;
    
    try {
      const response = await fetch('/api/ai-content/suggestions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: editContent,
          contentType: 'article'
        })
      });
      
      const result = await response.json();
      
      if (result.success && result.data.suggestions) {
        setAiSuggestions(result.data.suggestions);
        toast({
          title: 'Öneriler Alındı',
          description: `${result.data.suggestions.length} adet öneri hazır.`,
        });
      }
    } catch (error) {
      toast({
        title: 'Hata',
        description: 'Öneriler alınamadı.',
        variant: 'destructive'
      });
    }
  };

  // Content edit mutation
  const editContentMutation = useMutation({
    mutationFn: async (data: { id: number; title: string; content: string; mediaUrl?: string; coverImage?: string; status: string }) => {
      return apiRequest('PUT', `/api/author/content/${data.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
      toast({
        title: "Başarılı",
        description: "İçerik başarıyla güncellendi"
      });
      setEditModalOpen(false);
      setEditingContent(null);
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "İçerik güncellenirken bir hata oluştu",
        variant: "destructive"
      });
    }
  });

  // Content delete mutation
  const deleteContentMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/author/content/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
      toast({
        title: "Başarılı",
        description: "İçerik başarıyla silindi"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "İçerik silinirken bir hata oluştu",
        variant: "destructive"
      });
    }
  });

  // Handler functions for content editing
  const handleEditContent = (content: any) => {
    setEditingContent(content);
    setEditTitle(content.title);
    setEditContent(content.content);
    setEditMediaUrl(content.mediaUrl || '');
    setEditCoverImage(content.coverImage || '');
    setEditStatus(content.status);
    setEditModalOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editingContent) return;
    
    editContentMutation.mutate({
      id: editingContent.id,
      title: editTitle,
      content: editContent,
      mediaUrl: editMediaUrl,
      coverImage: editCoverImage,
      status: editStatus
    });
  };

  const handleDeleteContent = (contentId: number, contentTitle: string) => {
    if (confirm(`"${contentTitle}" adlı içeriği silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
      deleteContentMutation.mutate(contentId);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-white text-lg">Yazar paneli yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Token yoksa giriş ekranı göster
  if (!user && !loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="bg-gray-900 p-8 rounded-lg max-w-md w-full mx-4">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-white mb-2">Yazar Paneli</h1>
            <p className="text-gray-400">Bu sayfaya erişmek için giriş yapmanız gerekiyor.</p>
          </div>
          <div className="space-y-4">
            <Button
              onClick={() => window.location.href = '/auth?redirect=/yazar-panel'}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
            >
              Giriş Yap
            </Button>
            <Button
              onClick={() => window.location.href = '/'}
              variant="outline"
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Ana Sayfaya Dön
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Yazar Paneli</h1>
        <p className="text-gray-400">Hoş geldiniz, {user.fullName || user.email}</p>
      </div>

      {/* Detaylı İstatistik Paneli */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Toplam İçerik */}
        <Card className="bg-gradient-to-br from-red-900/60 to-red-800/40 border-red-700/70 hover:border-red-600/90 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-white">Toplam İçerik</CardTitle>
            <FileText className="h-5 w-5 text-red-300" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{contents?.length || 0}</div>
            <p className="text-xs text-red-100 font-medium flex items-center mt-2">
              <TrendingUp className="w-3 h-3 mr-1" />
              Tüm makaleleriniz
            </p>
          </CardContent>
        </Card>

        {/* Yayınlanan İçerikler */}
        <Card className="bg-gradient-to-br from-green-900/60 to-green-800/40 border-green-700/70 hover:border-green-600/90 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-white">Yayınlanan</CardTitle>
            <BookOpen className="h-5 w-5 text-green-300" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {contents?.filter(c => c.status === 'published').length || 0}
            </div>
            <p className="text-xs text-green-100 font-medium flex items-center mt-2">
              <CheckCircle className="w-3 h-3 mr-1" />
              Aktif makaleler
            </p>
          </CardContent>
        </Card>

        {/* Taslak İçerikler */}
        <Card className="bg-gradient-to-br from-yellow-900/60 to-yellow-800/40 border-yellow-700/70 hover:border-yellow-600/90 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-white">Taslaklar</CardTitle>
            <Edit className="h-5 w-5 text-yellow-300" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {contents?.filter(c => c.status === 'draft').length || 0}
            </div>
            <p className="text-xs text-yellow-100 font-medium flex items-center mt-2">
              <Clock className="w-3 h-3 mr-1" />
              Devam eden çalışmalar
            </p>
          </CardContent>
        </Card>

        {/* İncelemede Olanlar */}
        <Card className="bg-gradient-to-br from-blue-900/60 to-blue-800/40 border-blue-700/70 hover:border-blue-600/90 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-white">İncelemede</CardTitle>
            <AlertCircle className="h-5 w-5 text-blue-300" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {contents?.filter(c => c.status === 'review').length || 0}
            </div>
            <p className="text-xs text-blue-100 font-medium flex items-center mt-2">
              <Eye className="w-3 h-3 mr-1" />
              Onay bekleyenler
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detaylı İstatistik Kartları */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* İçerik Analizi */}
        <Card className="bg-gray-800 border-gray-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <BarChart3 className="h-5 w-5 mr-2 text-purple-400" />
              İçerik Analizi
            </CardTitle>
            <CardDescription className="text-gray-300">
              Makalelerinizin detaylı dağılımı
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-200">Yayınlanan:</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 transition-all duration-500"
                      style={{ 
                        width: contents?.length ? `${(contents.filter(c => c.status === 'published').length / contents.length) * 100}%` : '0%' 
                      }}
                    />
                  </div>
                  <span className="text-sm font-bold text-white w-8">
                    {contents?.filter(c => c.status === 'published').length || 0}
                  </span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-200">Taslak:</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-yellow-500 transition-all duration-500"
                      style={{ 
                        width: contents?.length ? `${(contents.filter(c => c.status === 'draft').length / contents.length) * 100}%` : '0%' 
                      }}
                    />
                  </div>
                  <span className="text-sm font-bold text-white w-8">
                    {contents?.filter(c => c.status === 'draft').length || 0}
                  </span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-200">İncelemede:</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500 transition-all duration-500"
                      style={{ 
                        width: contents?.length ? `${(contents.filter(c => c.status === 'review').length / contents.length) * 100}%` : '0%' 
                      }}
                    />
                  </div>
                  <span className="text-sm font-bold text-white w-8">
                    {contents?.filter(c => c.status === 'review').length || 0}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Aktivite Özeti */}
        <Card className="bg-gray-800 border-gray-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Activity className="h-5 w-5 mr-2 text-cyan-400" />
              Aktivite Özeti
            </CardTitle>
            <CardDescription className="text-gray-300">
              Son faaliyetleriniz ve başarılarınız
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-green-400" />
                  <span className="text-sm font-medium text-white">Bu ay eklenen</span>
                </div>
                <span className="text-sm font-bold text-white">
                  {contents?.filter(c => {
                    const created = new Date(c.createdAt || c.created_at);
                    const now = new Date();
                    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
                  }).length || 0} makale
                </span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <Target className="h-4 w-4 text-blue-400" />
                  <span className="text-sm font-medium text-white">Ortalama okuma süresi</span>
                </div>
                <span className="text-sm font-bold text-white">
                  {contents?.length ? 
                    Math.round(contents.reduce((sum, c) => sum + (c.readingTime || c.reading_time || 5), 0) / contents.length) 
                    : 0} dk
                </span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <Zap className="h-4 w-4 text-purple-400" />
                  <span className="text-sm font-medium text-white">En aktif kategori</span>
                </div>
                <span className="text-sm font-bold text-white">
                  {(() => {
                    if (!contents?.length) return 'Henüz yok';
                    const categories = contents.reduce((acc: {[key: string]: number}, c) => {
                      const cat = c.category || 'Diğer';
                      acc[cat] = (acc[cat] || 0) + 1;
                      return acc;
                    }, {});
                    const topCategory = Object.entries(categories).sort(([,a], [,b]) => b - a)[0];
                    return topCategory ? topCategory[0] : 'Diğer';
                  })()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Son Eklenen İçerikler */}
      <Card className="bg-gray-800 border-gray-600 mb-8">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Clock className="h-5 w-5 mr-2 text-orange-400" />
            Son Eklenen İçerikler
          </CardTitle>
          <CardDescription className="text-gray-300">
            En son oluşturduğunuz 5 makale
          </CardDescription>
        </CardHeader>
        <CardContent>
          {contents?.length ? (
            <div className="space-y-3">
              {contents
                .sort((a, b) => new Date(b.createdAt || b.created_at).getTime() - new Date(a.createdAt || a.created_at).getTime())
                .slice(0, 5)
                .map((content) => (
                  <div key={content.id} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg hover:bg-gray-650 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${
                        content.status === 'published' ? 'bg-green-500' : 
                        content.status === 'review' ? 'bg-blue-500' : 'bg-yellow-500'
                      }`} />
                      <div>
                        <h4 className="text-sm font-medium text-white line-clamp-1">
                          {content.title}
                        </h4>
                        <p className="text-xs text-gray-300">
                          {new Date(content.createdAt || content.created_at).toLocaleDateString('tr-TR')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        content.status === 'published' ? 'bg-green-900/50 text-green-300' : 
                        content.status === 'review' ? 'bg-blue-900/50 text-blue-300' : 'bg-yellow-900/50 text-yellow-300'
                      }`}>
                        {content.status === 'published' ? 'Yayında' : 
                         content.status === 'review' ? 'İncelemede' : 'Taslak'}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const article = contents.find(c => c.id === content.id);
                          if (article) {
                            setEditingContent(article);
                            setEditTitle(article.title);
                            setEditContent(article.content);
                            setEditCategory(article.category || '');
                            setEditStatus(article.status as 'draft' | 'review' | 'published');
                            setEditCoverImage(article.coverImage || article.cover_image || '');
                            setEditModalOpen(true);
                          }
                        }}
                        className="text-gray-400 hover:text-white"
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Henüz içerik eklememişsiniz</p>
              <Button 
                onClick={() => setActiveSection('create')}
                className="mt-4 bg-red-600 hover:bg-red-700"
              >
                İlk içeriğinizi oluşturun
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hızlı İşlemler ve Performans */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hızlı İşlemler */}
        <Card className="bg-gray-800 border-gray-600 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Zap className="h-5 w-5 mr-2 text-yellow-400" />
              Hızlı İşlemler
            </CardTitle>
            <CardDescription className="text-gray-300">
              Sık kullanılan işlemleriniz
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button 
                onClick={() => setActiveSection('create')}
                className="bg-red-600 hover:bg-red-700 text-white justify-start p-4 h-auto"
              >
                <div className="flex items-center">
                  <Plus className="mr-3 h-5 w-5" />
                  <div className="text-left">
                    <div className="font-medium">Yeni İçerik Oluştur</div>
                    <div className="text-xs text-red-200 opacity-80">Makale, video, podcast ekle</div>
                  </div>
                </div>
              </Button>
              
              <Button 
                onClick={() => setActiveSection('content')}
                variant="outline" 
                className="border-gray-600 text-gray-300 hover:bg-gray-800 justify-start p-4 h-auto"
              >
                <div className="flex items-center">
                  <FileText className="mr-3 h-5 w-5" />
                  <div className="text-left">
                    <div className="font-medium">İçeriklerimi Görüntüle</div>
                    <div className="text-xs text-gray-400 opacity-80">Makalelerinizi yönetin</div>
                  </div>
                </div>
              </Button>
              
              <Button 
                onClick={() => {
                  const draftArticles = contents?.filter(c => c.status === 'draft') || [];
                  if (draftArticles.length > 0) {
                    const latestDraft = draftArticles.sort((a, b) => 
                      new Date(b.createdAt || b.created_at).getTime() - new Date(a.createdAt || a.created_at).getTime()
                    )[0];
                    setEditingContent(latestDraft);
                    setEditTitle(latestDraft.title);
                    setEditContent(latestDraft.content);
                    setEditCategory(latestDraft.category || '');
                    setEditStatus(latestDraft.status as 'draft' | 'review' | 'published');
                    setEditCoverImage(latestDraft.coverImage || latestDraft.cover_image || '');
                    setEditModalOpen(true);
                  } else {
                    toast({
                      title: "Bilgi",
                      description: "Henüz taslak makaleniz bulunmuyor.",
                    });
                  }
                }}
                variant="outline" 
                className="border-yellow-600 text-yellow-300 hover:bg-yellow-900/20 justify-start p-4 h-auto"
              >
                <div className="flex items-center">
                  <Edit className="mr-3 h-5 w-5" />
                  <div className="text-left">
                    <div className="font-medium">Son Taslağı Düzenle</div>
                    <div className="text-xs text-yellow-400 opacity-80">Kaldığınız yerden devam edin</div>
                  </div>
                </div>
              </Button>
              
              <Button 
                onClick={() => {
                  const publishedArticles = contents?.filter(c => c.status === 'published') || [];
                  if (publishedArticles.length > 0) {
                    setActiveSection('content');
                    toast({
                      title: "Başarılı",
                      description: `${publishedArticles.length} yayınlanan makaleniz listeleniyor.`,
                    });
                  } else {
                    toast({
                      title: "Bilgi", 
                      description: "Henüz yayınlanan makaleniz bulunmuyor.",
                    });
                  }
                }}
                variant="outline" 
                className="border-green-600 text-green-300 hover:bg-green-900/20 justify-start p-4 h-auto"
              >
                <div className="flex items-center">
                  <BookOpen className="mr-3 h-5 w-5" />
                  <div className="text-left">
                    <div className="font-medium">Yayınlanan İçerikler</div>
                    <div className="text-xs text-green-400 opacity-80">Aktif makalelerinizi görün</div>
                  </div>
                </div>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Aylık Hedefler */}
        <Card className="bg-gray-800 border-gray-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Target className="h-5 w-5 mr-2 text-blue-400" />
              Bu Ay
            </CardTitle>
            <CardDescription className="text-gray-300">
              İlerleme durumunuz
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-200">Makale Hedefi</span>
                  <span className="font-bold text-white">
                    {contents?.filter(c => {
                      const created = new Date(c.createdAt || c.created_at);
                      const now = new Date();
                      return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
                    }).length || 0}/5
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-500"
                    style={{ 
                      width: `${Math.min(100, ((contents?.filter(c => {
                        const created = new Date(c.createdAt || c.created_at);
                        const now = new Date();
                        return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
                      }).length || 0) / 5) * 100)}%` 
                    }}
                  />
                </div>
              </div>
              
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-200">Yayın Oranı</span>
                  <span className="font-bold text-white">
                    {contents?.length ? 
                      Math.round((contents.filter(c => c.status === 'published').length / contents.length) * 100) 
                      : 0}%
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 transition-all duration-500"
                    style={{ 
                      width: contents?.length ? 
                        `${(contents.filter(c => c.status === 'published').length / contents.length) * 100}%` 
                        : '0%' 
                    }}
                  />
                </div>
              </div>
              
              <div className="pt-2 border-t border-gray-700">
                <div className="text-center text-sm">
                  <div className="font-medium text-gray-200">Toplam İçerik</div>
                  <div className="text-2xl font-bold text-white">{contents?.length || 0}</div>
                  <div className="text-xs font-medium text-gray-300">
                    {new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderCreateContent = () => (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Yeni İçerik Oluştur</h1>
        <p className="text-gray-400">Kişisel gelişim içeriğinizi oluşturun</p>
      </div>

      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">İçerik Editörü</CardTitle>
          <CardDescription className="text-gray-400">
            Profesyonel içerik editörü ile yazınızı oluşturun
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* İçerik Türü Seçimi */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Button
              type="button"
              variant={contentType === 'text' ? 'default' : 'outline'}
              onClick={() => setContentType('text')}
              className={contentType === 'text' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
            >
              <FileText className="mr-2 h-4 w-4" />
              Yazı
            </Button>
            <Button
              type="button"
              variant={contentType === 'video' ? 'default' : 'outline'}
              onClick={() => setContentType('video')}
              className={contentType === 'video' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
            >
              <Video className="mr-2 h-4 w-4" />
              Video
            </Button>
            <Button
              type="button"
              variant={contentType === 'podcast' ? 'default' : 'outline'}
              onClick={() => setContentType('podcast')}
              className={contentType === 'podcast' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
            >
              <FileAudio className="mr-2 h-4 w-4" />
              Podcast
            </Button>
            <Button
              type="button"
              variant={contentType === 'playlist' ? 'default' : 'outline'}
              onClick={() => setContentType('playlist')}
              className={contentType === 'playlist' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
            >
              <ListMusic className="mr-2 h-4 w-4" />
              Playlist
            </Button>
          </div>

          {/* Başlık */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Başlık</label>
            <Input 
              value={contentTitle}
              onChange={(e) => setContentTitle(e.target.value)}
              placeholder="İçerik başlığı..."
              className="bg-gray-800 border-gray-600 text-white"
            />
          </div>

          {/* Kategori */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Kategori</label>
            <select
              value={contentCategory}
              onChange={(e) => setContentCategory(e.target.value)}
              className="w-full bg-gray-800 border border-gray-600 text-white rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="">Kategori seçin...</option>
              <option value="kisisel-gelisim">Kişisel Gelişim</option>
              <option value="farkindalik">Farkındalık</option>
              <option value="motivasyon">Motivasyon</option>
              <option value="yasam-kocu">Yaşam Koçu</option>
              <option value="meditasyon">Meditasyon</option>
              <option value="yoga">Yoga</option>
              <option value="nefes-teknikleri">Nefes Teknikleri</option>
              <option value="enerji-calismasi">Enerji Çalışması</option>
            </select>
          </div>

          {/* Video Dosyaları Yönetimi (Sadece Video seçildiğinde görünür) */}
          {contentType === 'video' && (
            <div className="space-y-4">
              <div className="bg-gray-800 p-4 rounded-lg border border-gray-600">
                <h4 className="text-sm font-medium text-gray-300 mb-3">Video Dosyası Ekle ({contentVideoFiles.length}/100)</h4>
                
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Video Başlığı</label>
                    <Input 
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      placeholder="Video başlığını girin"
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Video URL</label>
                    <Input 
                      value={videoUrl}
                      onChange={(e) => handleVideoUrlChange(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... veya dosya yolu"
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                    <p className="text-sm text-gray-400 mt-1">
                      🎬 YouTube/Vimeo URL girerseniz otomatik süre ve kalite algılanır
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Video Süresi</label>
                      <Input 
                        value={videoDuration}
                        onChange={(e) => setVideoDuration(e.target.value)}
                        placeholder="ör: 15:30"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Video Kalitesi</label>
                      <select
                        value={videoQuality}
                        onChange={(e) => setVideoQuality(e.target.value)}
                        className="w-full bg-gray-700 border border-gray-600 text-white rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <option value="">Kalite seçin...</option>
                        <option value="480p">480p (SD)</option>
                        <option value="720p">720p (HD)</option>
                        <option value="1080p">1080p (Full HD)</option>
                        <option value="4k">4K (Ultra HD)</option>
                      </select>
                    </div>
                  </div>
                  
                  <Button 
                    type="button"
                    onClick={addVideoFile}
                    className="bg-blue-600 hover:bg-blue-700 w-full"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Video Ekle
                  </Button>
                </div>
              </div>
              
              {/* Video Listesi */}
              {contentVideoFiles.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-300">Eklenen Videolar ({contentVideoFiles.length})</h4>
                  {contentVideoFiles.map((video) => (
                    <div key={video.id} className="bg-gray-800 p-3 rounded-lg flex items-center justify-between">
                      <div className="flex-1">
                        <h5 className="text-white font-medium">{video.title}</h5>
                        <p className="text-sm text-gray-400">{video.url}</p>
                        <div className="flex gap-4 mt-1">
                          {video.duration && <span className="text-xs text-gray-500">Süre: {video.duration}</span>}
                          {video.quality && <span className="text-xs text-gray-500">Kalite: {video.quality}</span>}
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => removeVideoFile(video.id)}
                        className="border-red-600 text-red-400 hover:bg-red-900/20"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Podcast/Audio Dosyaları Yönetimi (Sadece Podcast seçildiğinde görünür) */}
          {contentType === 'podcast' && (
            <div className="space-y-4">
              <div className="bg-gray-800 p-4 rounded-lg border border-gray-600">
                <h4 className="text-sm font-medium text-gray-300 mb-3">Ses Dosyası Ekle ({contentAudioFiles.length}/100)</h4>
                
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Ses Başlığı</label>
                    <Input 
                      value={audioTitle}
                      onChange={(e) => setAudioTitle(e.target.value)}
                      placeholder="Ses dosyası başlığını girin"
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Ses/Podcast URL</label>
                    <Input 
                      value={audioUrl}
                      onChange={(e) => handleAudioUrlChange(e.target.value)}
                      placeholder="https://... veya ses dosya yolu (.mp3, .wav, .ogg)"
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                    <p className="text-sm text-gray-400 mt-1">
                      🎵 Ses dosyası URL'si girerseniz otomatik süre ve format algılanır
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Ses Süresi</label>
                      <Input 
                        value={audioDuration}
                        onChange={(e) => setAudioDuration(e.target.value)}
                        placeholder="ör: 25:15"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Ses Formatı</label>
                      <select
                        value={audioFormat}
                        onChange={(e) => setAudioFormat(e.target.value)}
                        className="w-full bg-gray-700 border border-gray-600 text-white rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <option value="">Format seçin...</option>
                        <option value="mp3">MP3</option>
                        <option value="wav">WAV</option>
                        <option value="ogg">OGG</option>
                        <option value="m4a">M4A</option>
                        <option value="flac">FLAC</option>
                      </select>
                    </div>
                  </div>
                  
                  <Button 
                    type="button"
                    onClick={addAudioFile}
                    className="bg-green-600 hover:bg-green-700 w-full"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Ses Dosyası Ekle
                  </Button>
                </div>
              </div>
              
              {/* Audio Listesi */}
              {contentAudioFiles.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-300">Eklenen Ses Dosyaları ({contentAudioFiles.length})</h4>
                  {contentAudioFiles.map((audio) => (
                    <div key={audio.id} className="bg-gray-800 p-3 rounded-lg flex items-center justify-between">
                      <div className="flex-1">
                        <h5 className="text-white font-medium">{audio.title}</h5>
                        <p className="text-sm text-gray-400">{audio.url}</p>
                        <div className="flex gap-4 mt-1">
                          {audio.duration && <span className="text-xs text-gray-500">Süre: {audio.duration}</span>}
                          {audio.format && <span className="text-xs text-gray-500">Format: {audio.format.toUpperCase()}</span>}
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => removeAudioFile(audio.id)}
                        className="border-red-600 text-red-400 hover:bg-red-900/20"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Playlist Öğeleri Yönetimi (Sadece Playlist seçildiğinde görünür) */}
          {contentType === 'playlist' && (
            <div className="space-y-4">
              <div className="bg-gray-800 p-4 rounded-lg border border-gray-600">
                <h4 className="text-sm font-medium text-gray-300 mb-3">Playlist Öğesi Ekle ({playlistItems.length}/100)</h4>
                
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Öğe Türü</label>
                    <select
                      value={playlistItemType}
                      onChange={(e) => setPlaylistItemType(e.target.value as 'text' | 'audio' | 'video')}
                      className="w-full bg-gray-700 border border-gray-600 text-white rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="text">📄 Metin İçeriği</option>
                      <option value="audio">🎵 Müzik/Ses</option>
                      <option value="video">🎬 Video</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Başlık</label>
                    <Input 
                      value={playlistItemTitle}
                      onChange={(e) => setPlaylistItemTitle(e.target.value)}
                      placeholder="Öğe başlığını girin"
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {playlistItemType === 'text' ? 'İçerik/Açıklama' : 'Açıklama'}
                    </label>
                    <Textarea 
                      value={playlistItemContent}
                      onChange={(e) => setPlaylistItemContent(e.target.value)}
                      placeholder={
                        playlistItemType === 'text' 
                          ? "Metin içeriğini buraya yazın..." 
                          : "Bu öğe hakkında açıklama yazın..."
                      }
                      className="bg-gray-700 border-gray-600 text-white min-h-[80px]"
                    />
                  </div>
                  
                  {(playlistItemType === 'audio' || playlistItemType === 'video') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {playlistItemType === 'audio' ? 'Ses/Müzik URL' : 'Video URL'}
                      </label>
                      <Input 
                        value={playlistItemUrl}
                        onChange={(e) => handlePlaylistItemUrlChange(e.target.value, playlistItemType)}
                        placeholder={
                          playlistItemType === 'audio' 
                            ? "https://... (.mp3, .wav, vb.)" 
                            : "https://youtube.com/... veya video dosya yolu"
                        }
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                      <p className="text-sm text-gray-400 mt-1">
                        {playlistItemType === 'video' 
                          ? '🎬 YouTube/Vimeo URL girerseniz otomatik süre ve başlık algılanır'
                          : '🎵 Ses dosyası URL girerseniz otomatik süre algılanır'
                        }
                      </p>
                    </div>
                  )}
                  
                  {(playlistItemType === 'audio' || playlistItemType === 'video') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Süre (İsteğe Bağlı)</label>
                      <Input 
                        value={playlistItemDuration}
                        onChange={(e) => setPlaylistItemDuration(e.target.value)}
                        placeholder="ör: 3:45"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                  )}
                  
                  <Button 
                    type="button"
                    onClick={addPlaylistItem}
                    className="bg-purple-600 hover:bg-purple-700 w-full"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Playlist'e Ekle
                  </Button>
                </div>
              </div>
              
              {/* Playlist Öğeleri Listesi */}
              {playlistItems.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-300">Playlist Öğeleri ({playlistItems.length})</h4>
                  {playlistItems.map((item, index) => (
                    <div key={item.id} className="bg-gray-800 p-3 rounded-lg flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs bg-gray-700 px-2 py-1 rounded">
                            #{index + 1}
                          </span>
                          <span className="text-xs bg-blue-600 px-2 py-1 rounded">
                            {item.type === 'text' ? '📄 Metin' : item.type === 'audio' ? '🎵 Ses' : '🎬 Video'}
                          </span>
                        </div>
                        <h5 className="text-white font-medium">{item.title}</h5>
                        <p className="text-sm text-gray-400 line-clamp-2">{item.content}</p>
                        {item.url && (
                          <p className="text-xs text-gray-500 mt-1">{item.url}</p>
                        )}
                        {item.duration && (
                          <span className="text-xs text-gray-500">Süre: {item.duration}</span>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => removePlaylistItem(item.id)}
                        className="border-red-600 text-red-400 hover:bg-red-900/20"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {/* Rich Text Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-300">
                İçerik
              </label>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowCreateAIControls(!showCreateAIControls)}
                  className="border-blue-500 text-blue-200 bg-blue-900/30 hover:bg-blue-800 hover:text-blue-100 font-medium"
                  title="AI Kontrolleri"
                >
                  <Bot className="h-3 w-3 mr-1" />
                  AI Kontrol
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCreateAIEnhance('improve')}
                  disabled={isCreateAIProcessing}
                  className="border-emerald-500 text-emerald-200 bg-emerald-900/30 hover:bg-emerald-800 hover:text-emerald-100 disabled:opacity-50 font-medium"
                  title="AI ile İyileştir"
                >
                  {isCreateAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <PenTool className="h-3 w-3 mr-1" />}
                  İyileştir
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCreateAIEnhance('expand')}
                  disabled={isCreateAIProcessing}
                  className="border-amber-500 text-amber-200 bg-amber-900/30 hover:bg-amber-800 hover:text-amber-100 disabled:opacity-50 font-medium"
                  title="AI ile Genişlet"
                >
                  {isCreateAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Plus className="h-3 w-3 mr-1" />}
                  Genişlet
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCreateAIEnhance('simplify')}
                  disabled={isCreateAIProcessing}
                  className="border-indigo-500 text-indigo-200 bg-indigo-900/30 hover:bg-indigo-800 hover:text-indigo-100 disabled:opacity-50 font-medium"
                  title="AI ile Sadeleştir"
                >
                  {isCreateAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Type className="h-3 w-3 mr-1" />}
                  Sadeleştir
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCreateAIEnhance('custom')}
                  disabled={isCreateAIProcessing}
                  className="border-cyan-500 text-cyan-200 bg-cyan-900/30 hover:bg-cyan-800 hover:text-cyan-100 disabled:opacity-50 font-medium"
                  title="Özel Talimatla Düzenle"
                >
                  {isCreateAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Edit className="h-3 w-3 mr-1" />}
                  Düzenle
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCreateGenerateImageDALLE}
                  disabled={isCreateGeneratingImageDALLE || !contentTitle}
                  className="border-purple-500 text-purple-200 bg-purple-900/30 hover:bg-purple-800 hover:text-purple-100 disabled:opacity-50 font-medium"
                  title="DALL-E ile Görsel Oluştur"
                >
                  {isCreateGeneratingImageDALLE ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <ImageIcon className="h-3 w-3 mr-1" />}
                  DALL-E
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCreateGenerateImageGemini}
                  disabled={isCreateGeneratingImageGemini || !contentTitle}
                  className="border-green-500 text-green-200 bg-green-900/30 hover:bg-green-800 hover:text-green-100 disabled:opacity-50 font-medium"
                  title="Gemini 2.0 Flash Preview ile Görsel Oluştur"
                >
                  {isCreateGeneratingImageGemini ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <ImageIcon className="h-3 w-3 mr-1" />}
                  Gemini
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setContentEditorMode(contentEditorMode === 'visual' ? 'text' : 'visual')}
                  className="border-slate-500 text-slate-200 bg-slate-900/30 hover:bg-slate-800 hover:text-slate-100 font-medium"
                >
                  <Type className="w-3 h-3 mr-1" />
                  {contentEditorMode === 'visual' ? 'Metin' : 'Görsel'}
                </Button>
              </div>
            </div>
            
            {/* AI Kontrol Paneli - Create */}
            {showCreateAIControls && (
              <div className="mb-4 p-4 bg-gray-800 rounded-lg border border-gray-700">
                <div className="space-y-4">
                  {/* AI Sağlayıcı Seçimi */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      AI Sağlayıcı
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="createAiProvider"
                          value="openai"
                          checked={createAiProvider === 'openai'}
                          onChange={(e) => setCreateAiProvider(e.target.value as 'openai' | 'gemini')}
                          className="mr-2 text-red-500 focus:ring-red-500"
                        />
                        <span className="text-sm text-gray-300">OpenAI (GPT-4o mini)</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="createAiProvider"
                          value="gemini"
                          checked={createAiProvider === 'gemini'}
                          onChange={(e) => setCreateAiProvider(e.target.value as 'openai' | 'gemini')}
                          className="mr-2 text-red-500 focus:ring-red-500"
                        />
                        <span className="text-sm text-gray-300">Google Gemini</span>
                      </label>
                    </div>
                  </div>
                  
                  {/* Özel Prompt */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Özel Talimat (İsteğe Bağlı)
                    </label>
                    <Textarea
                      value={createCustomPrompt}
                      onChange={(e) => setCreateCustomPrompt(e.target.value)}
                      placeholder="AI'dan özel bir işlem istiyorsanız buraya yazın... (örn: 'Bu metni daha akademik bir dille yeniden yaz' veya 'Gençlere hitap edecek şekilde sadeleştir')"
                      className="bg-gray-700 border-gray-600 text-white text-sm"
                      rows={2}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* AI İşlem Durumu Progress Bar - Create */}
            {isCreateAIProcessing && (
              <div className="mb-4 p-4 bg-gray-800 rounded-lg border border-gray-700">
                <div className="flex items-center gap-3 mb-3">
                  <Loader2 className="h-5 w-5 animate-spin text-red-500" />
                  <span className="text-sm text-gray-300 font-medium">
                    {createAiProcessStatus || 'AI İşlemi Devam Ediyor...'}
                  </span>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                  <div 
                    className="bg-red-500 h-2 rounded-full transition-all duration-1000 ease-out animate-pulse"
                    style={{ width: '100%' }}
                  ></div>
                </div>
                
                <div className="flex justify-between text-xs text-gray-400">
                  <span>{createAiProvider === 'openai' ? 'OpenAI GPT-4o mini' : 'Google Gemini'} ile işleniyor</span>
                  <span>Lütfen bekleyin...</span>
                </div>
              </div>
            )}

            {/* DALL-E Görsel Oluşturma Durumu - Create */}
            {isCreateGeneratingImageDALLE && (
              <div className="mb-4 p-4 bg-purple-900/50 rounded-lg border border-purple-700">
                <div className="flex items-center gap-3 mb-3">
                  <Loader2 className="h-5 w-5 animate-spin text-purple-400" />
                  <div>
                    <h4 className="font-medium text-white flex items-center">
                      <ImageIcon className="h-4 w-4 mr-2" />
                      DALL-E Görsel Oluşturma
                    </h4>
                    <p className="text-sm text-purple-200">{createImageGenerationStatusDALLE || 'Görsel oluşturuluyor...'}</p>
                  </div>
                </div>
                <div className="w-full bg-purple-800 rounded-full h-2 mb-2">
                  <div className="bg-gradient-to-r from-purple-400 to-purple-500 h-2 rounded-full animate-pulse" style={{width: '85%'}}></div>
                </div>
                <div className="flex justify-between text-xs text-purple-300">
                  <span>OpenAI DALL-E ile görsel oluşturuluyor</span>
                  <span>Lütfen bekleyin...</span>
                </div>
              </div>
            )}

            {/* Gemini Görsel Oluşturma Durumu - Create */}
            {isCreateGeneratingImageGemini && (
              <div className="mb-4 p-4 bg-green-900/50 rounded-lg border border-green-700">
                <div className="flex items-center gap-3 mb-3">
                  <Loader2 className="h-5 w-5 animate-spin text-green-400" />
                  <div>
                    <h4 className="font-medium text-white flex items-center">
                      <ImageIcon className="h-4 w-4 mr-2" />
                      Gemini Görsel Oluşturma
                    </h4>
                    <p className="text-sm text-green-200">{createImageGenerationStatusGemini || 'Görsel oluşturuluyor...'}</p>
                  </div>
                </div>
                <div className="w-full bg-green-800 rounded-full h-2 mb-2">
                  <div className="bg-gradient-to-r from-green-400 to-green-500 h-2 rounded-full animate-pulse" style={{width: '85%'}}></div>
                </div>
                <div className="flex justify-between text-xs text-green-300">
                  <span>Gemini 2.0 Flash Preview ile görsel oluşturuluyor</span>
                  <span>Lütfen bekleyin...</span>
                </div>
              </div>
            )}
            
            {contentEditorMode === 'visual' ? (
              <div className="border border-gray-600 rounded-md bg-gray-800">
                {/* Gelişmiş Editor Toolbar */}
                <div className="border-b border-gray-600 p-2 flex gap-1 flex-wrap">
                  {/* Başlık Seçenekleri */}
                  <select
                    onChange={(e) => insertContentFormatting(e.target.value)}
                    value=""
                    className="bg-gray-700 border border-gray-600 text-white text-xs rounded px-2 py-1 mr-2"
                  >
                    <option value="">Başlık</option>
                    <option value="h1">Başlık 1</option>
                    <option value="h2">Başlık 2</option>
                    <option value="h3">Başlık 3</option>
                  </select>
                  
                  {/* Metin Biçimlendirme */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('bold')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="Kalın"
                  >
                    <Bold className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('italic')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="İtalik"
                  >
                    <Italic className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('underline')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="Altını Çiz"
                  >
                    <Underline className="w-4 h-4" />
                  </Button>
                  
                  <div className="w-px bg-gray-600 mx-1" />
                  
                  {/* Liste ve Alıntı */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('unorderedList')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="Madde İşaretli Liste"
                  >
                    <List className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('orderedList')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="Numaralı Liste"
                  >
                    <ListOrdered className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('quote')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="Alıntı"
                  >
                    <Quote className="w-4 h-4" />
                  </Button>
                  
                  <div className="w-px bg-gray-600 mx-1" />
                  
                  {/* Link ve Temizle */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('link')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="Link Ekle"
                  >
                    <Link className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertContentFormatting('removeFormat')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                    title="Biçimlendirmeyi Temizle"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                {/* Editor Content */}
                <div
                  ref={contentEditorRef}
                  contentEditable
                  className="p-4 min-h-[300px] text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-inset"
                  style={{ 
                    lineHeight: '1.7',
                    fontSize: '15px'
                  }}
                  onInput={handleContentEditorChange}
                  onFocus={() => setIsContentEditorFocused(true)}
                  onBlur={() => setIsContentEditorFocused(false)}
                  onKeyDown={(e) => {
                    // Enter tuşunda paragraf oluşturma
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      const selection = window.getSelection();
                      if (selection && selection.rangeCount > 0) {
                        const range = selection.getRangeAt(0);
                        const br = document.createElement('br');
                        const br2 = document.createElement('br');
                        range.deleteContents();
                        range.insertNode(br2);
                        range.insertNode(br);
                        range.setStartAfter(br2);
                        range.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(range);
                        handleContentEditorChange();
                      }
                    }
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData('text/plain');
                    document.execCommand('insertText', false, text);
                    handleContentEditorChange();
                  }}
                  suppressContentEditableWarning={true}
                  data-placeholder="İçeriğinizi buraya yazın... Başlıklar, listeler ve bağlantılar ekleyebilirsiniz."
                />
              </div>
            ) : (
              <Textarea
                value={contentBody.replace(/<[^>]*>/g, '')}
                onChange={(e) => setContentBody(e.target.value)}
                placeholder="İçeriğinizi buraya yazın..."
                className="bg-gray-800 border-gray-600 text-white min-h-[300px]"
              />
            )}
            
            <div className="flex justify-between items-center mt-2">
              <p className="text-sm text-gray-400">
                {contentBody.replace(/<[^>]*>/g, '').length} karakter
              </p>
              <p className="text-xs text-gray-500">
                {contentEditorMode === 'visual' ? 'Zengin metin editörü aktif' : 'Düz metin modu'}
              </p>
            </div>
          </div>

          {/* Kapak Resmi */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Kapak Resmi URL (İsteğe Bağlı)
            </label>
            <Input
              value={contentCoverImage}
              onChange={(e) => setContentCoverImage(e.target.value)}
              placeholder="Kapak resmi URL'si"
              className="bg-gray-800 border-gray-600 text-white"
            />
            
            {/* Kapak Resmi Önizlemesi */}
            {contentCoverImage && (
              <div className="mt-3">
                <p className="text-xs text-gray-400 mb-2">Kapak Resmi Önizlemesi:</p>
                <div className="relative w-full max-w-md mx-auto">
                  <img
                    src={contentCoverImage}
                    alt="Kapak resmi önizlemesi"
                    className="w-full h-32 object-cover rounded-lg border border-gray-600"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement;
                      if (fallback) {
                        fallback.style.display = 'flex';
                      }
                    }}
                    onLoad={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'block';
                      const fallback = target.nextElementSibling as HTMLElement;
                      if (fallback) {
                        fallback.style.display = 'none';
                      }
                    }}
                  />
                  <div className="w-full h-32 bg-gray-700 rounded-lg border border-gray-600 flex items-center justify-center" style={{display: 'none'}}>
                    <div className="text-center">
                      <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-xs text-gray-400">Görsel yüklenemedi</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Durum Seçimi */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Yayın Durumu</label>
            <div className="flex gap-3">
              <Button
                type="button"
                variant={contentStatus === 'draft' ? 'default' : 'outline'}
                onClick={() => setContentStatus('draft')}
                className={contentStatus === 'draft' ? 'bg-gray-600 hover:bg-gray-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
              >
                Taslak
              </Button>
              <Button
                type="button"
                variant={contentStatus === 'review' ? 'default' : 'outline'}
                onClick={() => setContentStatus('review')}
                className={contentStatus === 'review' ? 'bg-yellow-600 hover:bg-yellow-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
              >
                İncelemeye Gönder
              </Button>
              <Button
                type="button"
                variant={contentStatus === 'published' ? 'default' : 'outline'}
                onClick={() => setContentStatus('published')}
                className={contentStatus === 'published' ? 'bg-green-600 hover:bg-green-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
              >
                Yayınla
              </Button>
            </div>
          </div>

          {/* Kaydet Butonları */}
          <div className="flex space-x-4 pt-4">
            <Button 
              onClick={handleContentSubmit}
              className="bg-red-600 hover:bg-red-700"
            >
              <Save className="mr-2 h-4 w-4" />
              İçeriği Kaydet
            </Button>
            <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800">
              <Eye className="mr-2 h-4 w-4" />
              Önizleme
            </Button>
            <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800">
              <X className="mr-2 h-4 w-4" />
              İptal
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Rich Text Editor fonksiyonları (Bio için)
  const insertFormatting = (format: string) => {
    const editor = bioEditorRef.current;
    if (!editor) return;
    
    editor.focus();
    
    switch (format) {
      case 'bold':
        document.execCommand('bold', false);
        break;
      case 'italic':
        document.execCommand('italic', false);
        break;
      case 'unorderedList':
        document.execCommand('insertUnorderedList', false);
        break;
      case 'orderedList':
        document.execCommand('insertOrderedList', false);
        break;
      case 'quote':
        document.execCommand('formatBlock', false, 'blockquote');
        break;
      case 'link':
        const url = prompt('Link URL:');
        if (url) {
          document.execCommand('createLink', false, url);
        }
        break;
    }
    
    // Bio içeriğini güncelle
    handleEditorChange();
  };

  // İçerik Rich Text Editor fonksiyonları
  const insertContentFormatting = (format: string) => {
    const editor = contentEditorRef.current;
    if (!editor) return;
    
    editor.focus();
    
    switch (format) {
      case 'bold':
        document.execCommand('bold', false);
        break;
      case 'italic':
        document.execCommand('italic', false);
        break;
      case 'underline':
        document.execCommand('underline', false);
        break;
      case 'unorderedList':
        document.execCommand('insertUnorderedList', false);
        break;
      case 'orderedList':
        document.execCommand('insertOrderedList', false);
        break;
      case 'quote':
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const selectedText = selection.toString();
          if (selectedText) {
            const blockquote = document.createElement('blockquote');
            blockquote.style.borderLeft = '4px solid #ef4444';
            blockquote.style.paddingLeft = '16px';
            blockquote.style.margin = '16px 0';
            blockquote.style.fontStyle = 'italic';
            blockquote.style.color = '#d1d5db';
            blockquote.textContent = selectedText;
            
            const range = selection.getRangeAt(0);
            range.deleteContents();
            range.insertNode(blockquote);
            
            // Alıntıdan sonra yeni satır ekle
            const br = document.createElement('br');
            range.setStartAfter(blockquote);
            range.insertNode(br);
            range.setStartAfter(br);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
          } else {
            document.execCommand('formatBlock', false, 'blockquote');
          }
        }
        break;
      case 'h1':
        document.execCommand('formatBlock', false, 'h1');
        break;
      case 'h2':
        document.execCommand('formatBlock', false, 'h2');
        break;
      case 'h3':
        document.execCommand('formatBlock', false, 'h3');
        break;
      case 'link':
        const url = prompt('Link URL girin:');
        if (url) {
          document.execCommand('createLink', false, url);
        }
        break;
      case 'removeFormat':
        document.execCommand('removeFormat', false);
        document.execCommand('unlink', false);
        break;
    }
    
    // İçerik editörü güncelle
    handleContentEditorChange();
  };

  const handleEditorChange = () => {
    const editor = bioEditorRef.current;
    if (editor && editorInitialized) {
      const content = editor.innerHTML;
      setProfileData(prev => ({ ...prev, bio: content }));
    }
  };

  const handleContentEditorChange = () => {
    const editor = contentEditorRef.current;
    if (editor) {
      const content = editor.innerHTML;
      setContentBody(content);
    }
  };



  const getPlainTextLength = (html: string) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return (div.textContent || div.innerText || '').length;
  };

  // Profil resmi yükleme
  const handleImageUpload = async (file: File) => {
    if (!file) return;
    
    console.log('Profil resmi yükleme başladı:', file.name, file.size);
    setImageUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      console.log('FormData hazırlandı, API çağrısı yapılıyor...');
      
      const response = await fetch('/api/upload/profile-image', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: formData
      });
      
      console.log('API yanıtı alındı:', response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log('Başarılı yanıt:', result);
        
        setProfileData((prev: any) => ({ ...prev, profileImage: result.imageUrl }));
        setUser((prev: any) => ({ ...prev, profileImage: result.imageUrl }));
        
        toast({
          title: "Başarılı",
          description: "Profil resmi yüklendi"
        });
      } else {
        const errorText = await response.text();
        console.error('API hatası:', response.status, errorText);
        throw new Error(`Yükleme başarısız: ${response.status}`);
      }
    } catch (error) {
      console.error('Yükleme hatası:', error);
      toast({
        title: "Hata",
        description: `Profil resmi yüklenemedi: ${(error as Error).message}`,
        variant: "destructive"
      });
    } finally {
      setImageUploading(false);
    }
  };

  // Profil güncelleme
  const updateProfile = async () => {
    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(profileData)
      });
      
      if (response.ok) {
        const updatedUser = await response.json();
        setUser(updatedUser);
        toast({
          title: "Başarılı",
          description: "Profil güncellendi"
        });
      } else {
        throw new Error('Güncelleme başarısız');
      }
    } catch (error) {
      toast({
        title: "Hata", 
        description: "Profil güncellenemedi",
        variant: "destructive"
      });
    }
  };

  const renderProfile = () => (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Profil Ayarları</h1>
        <p className="text-gray-400">Yazar profil bilgilerinizi düzenleyin</p>
      </div>

      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Profil Bilgileri</CardTitle>
          <CardDescription className="text-gray-400">
            Profil resminizi ve bilgilerinizi güncelleyin
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Profil Resmi */}
          <div className="flex items-center space-x-6">
            <div className="relative">
              {profileData.profileImage ? (
                <img 
                  src={profileData.profileImage} 
                  alt="Profil" 
                  className="w-24 h-24 rounded-full object-cover border-2 border-gray-600"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gray-700 flex items-center justify-center border-2 border-gray-600">
                  <User className="w-8 h-8 text-gray-400" />
                </div>
              )}
              {imageUploading && (
                <div className="absolute inset-0 rounded-full bg-black bg-opacity-50 flex items-center justify-center">
                  <div className="animate-spin w-6 h-6 border-2 border-white border-t-transparent rounded-full" />
                </div>
              )}
            </div>
            
            <div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                id="profile-image-input"
                onChange={(e) => {
                  console.log('File input changed:', e.target.files);
                  const file = e.target.files?.[0];
                  if (file) {
                    console.log('File selected:', file.name, file.size);
                    handleImageUpload(file);
                  }
                }}
              />
              <Button 
                type="button"
                className="bg-red-600 hover:bg-red-700"
                disabled={imageUploading}
                onClick={() => {
                  console.log('Resim Seç butonuna tıklandı');
                  const input = document.getElementById('profile-image-input') as HTMLInputElement;
                  if (input) {
                    console.log('Input elementi bulundu, click tetikleniyor');
                    input.click();
                  } else {
                    console.error('Input elementi bulunamadı!');
                  }
                }}
              >
                <Camera className="mr-2 h-4 w-4" />
                {imageUploading ? 'Yükleniyor...' : 'Resim Seç'}
              </Button>
              <p className="text-sm text-gray-400 mt-2">
                JPG, PNG veya GIF. Maksimum 5MB.
              </p>
            </div>
          </div>

          {/* Ad Soyad */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Ad Soyad
            </label>
            <Input
              value={profileData.fullName}
              onChange={(e) => setProfileData(prev => ({ ...prev, fullName: e.target.value }))}
              placeholder="Adınızı ve soyadınızı girin"
              className="bg-gray-800 border-gray-600 text-white"
            />
          </div>

          {/* Bio - Rich Text Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-300">
                Biyografi
              </label>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBioEditorMode(bioEditorMode === 'visual' ? 'text' : 'visual')}
                  className="text-xs border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  <Type className="w-3 h-3 mr-1" />
                  {bioEditorMode === 'visual' ? 'Metin' : 'Görsel'}
                </Button>
              </div>
            </div>
            
            {bioEditorMode === 'visual' ? (
              <div className="border border-gray-600 rounded-md bg-gray-800">
                {/* Editor Toolbar */}
                <div className="border-b border-gray-600 p-2 flex gap-1 flex-wrap">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('bold')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                  >
                    <Bold className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('italic')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                  >
                    <Italic className="w-4 h-4" />
                  </Button>
                  <div className="w-px bg-gray-600 mx-1" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('unorderedList')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                  >
                    <List className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('quote')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                  >
                    <Quote className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('link')}
                    className="p-2 h-8 text-gray-300 hover:bg-gray-700"
                  >
                    <Link className="w-4 h-4" />
                  </Button>
                </div>
                
                {/* Editor Content */}
                <div
                  ref={bioEditorRef}
                  contentEditable
                  className="p-4 min-h-[200px] text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-inset"
                  style={{ 
                    lineHeight: '1.6',
                    fontSize: '14px'
                  }}
                  onInput={handleEditorChange}
                  onFocus={() => setIsEditorFocused(true)}
                  onBlur={() => setIsEditorFocused(false)}
                  onKeyDown={(e) => {
                    // Enter tuşunda paragraf oluşturma
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      const selection = window.getSelection();
                      if (selection && selection.rangeCount > 0) {
                        const range = selection.getRangeAt(0);
                        const br = document.createElement('br');
                        const br2 = document.createElement('br');
                        range.deleteContents();
                        range.insertNode(br2);
                        range.insertNode(br);
                        range.setStartAfter(br2);
                        range.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(range);
                        handleEditorChange();
                      }
                    }
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData('text/plain');
                    document.execCommand('insertText', false, text);
                    handleEditorChange();
                  }}
                  suppressContentEditableWarning={true}
                />
              </div>
            ) : (
              <Textarea
                value={profileData.bio.replace(/<[^>]*>/g, '')}
                onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
                placeholder="Kendinizden kısaca bahsedin..."
                className="bg-gray-800 border-gray-600 text-white min-h-[200px]"
                maxLength={5000}
              />
            )}
            
            <div className="flex justify-between items-center mt-1">
              <p className="text-sm text-gray-400">
                {getPlainTextLength(profileData.bio)}/5000 karakter
              </p>
              <p className="text-xs text-gray-500">
                {bioEditorMode === 'visual' ? 'Zengin metin editörü aktif' : 'Düz metin modu'}
              </p>
            </div>
          </div>

          {/* Kaydet Butonu */}
          <div className="flex justify-end">
            <Button 
              onClick={updateProfile}
              className="bg-red-600 hover:bg-red-700"
            >
              <Save className="mr-2 h-4 w-4" />
              Değişiklikleri Kaydet
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Hesap Bilgileri */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Hesap Bilgileri</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              E-posta Adresi
            </label>
            <p className="text-white">{user?.email}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Rol
            </label>
            <Badge variant="secondary" className="bg-red-600 text-white">
              {user?.role === 'admin' ? 'Yönetici' : 'Yazar'}
            </Badge>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Üyelik Tarihi
            </label>
            <p className="text-gray-400">
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('tr-TR') : 'Bilinmiyor'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Filtered contents hesaplama
  const filteredContents = contents.filter((content: any) => {
    // Type filter - content_articles tablosunda type alanı yok, hepsi text olarak kabul et
    const contentType = content.mediaType || content.media_type || content.type || 'text';
    const matchesFilter = contentFilter === 'all' || contentType === contentFilter;
    
    // Search filter
    const matchesSearch = contentSearchTerm === '' || 
      content.title.toLowerCase().includes(contentSearchTerm.toLowerCase()) ||
      (content.excerpt && content.excerpt.toLowerCase().includes(contentSearchTerm.toLowerCase()));
    
    // Language filter
    const contentLanguage = content.language || 'tr';
    const matchesLanguage = languageFilter === 'all' || contentLanguage === languageFilter;
    
    return matchesFilter && matchesSearch && matchesLanguage;
  });

  const renderContentManagement = () => {

    const getContentIcon = (type: string) => {
      switch (type) {
        case 'video': return <Video className="h-4 w-4" />;
        case 'text': return <FileText className="h-4 w-4" />;
        case 'podcast': return <FileAudio className="h-4 w-4" />;
        case 'playlist': return <ListMusic className="h-4 w-4" />;
        default: return <FileText className="h-4 w-4" />;
      }
    };

    const getStatusBadge = (status: string) => {
      const statusConfig = {
        published: { label: 'Yayında', color: 'bg-green-600' },
        draft: { label: 'Taslak', color: 'bg-gray-600' },
        review: { label: 'İncelemede', color: 'bg-yellow-600' },
        archived: { label: 'Arşiv', color: 'bg-red-600' }
      };
      const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
      return (
        <Badge className={`${config.color} text-white`}>
          {config.label}
        </Badge>
      );
    };

    const getTypeLabel = (type: string) => {
      const typeLabels = {
        video: 'Video',
        text: 'Yazı',
        podcast: 'Podcast',
        playlist: 'Playlist'
      };
      return typeLabels[type as keyof typeof typeLabels] || 'İçerik';
    };

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">İçeriklerim</h1>
            <p className="text-gray-400">Tüm içeriklerinizi yönetin ve takip edin</p>
          </div>
          <Button
            onClick={() => setActiveSection('create')}
            className="bg-red-600 hover:bg-red-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Yeni İçerik
          </Button>
        </div>

        {/* Filtreler ve Arama */}
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-6">
            <div className="flex flex-col gap-4">
              {/* Arama */}
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="İçerik ara..."
                    value={contentSearchTerm}
                    onChange={(e) => setContentSearchTerm(e.target.value)}
                    className="pl-10 bg-gray-800 border-gray-600 text-white"
                  />
                </div>
              </div>

              {/* Tip Filtreleri */}
              <div className="flex flex-wrap gap-2">
                <div className="flex gap-2">
                  <Button
                    variant={contentFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('all')}
                    className={contentFilter === 'all' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    <Filter className="mr-2 h-4 w-4" />
                    Tümü
                  </Button>
                  <Button
                    variant={contentFilter === 'video' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('video')}
                    className={contentFilter === 'video' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    <Video className="mr-2 h-4 w-4" />
                    Video
                  </Button>
                  <Button
                    variant={contentFilter === 'text' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('text')}
                    className={contentFilter === 'text' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Yazı
                  </Button>
                  <Button
                    variant={contentFilter === 'podcast' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('podcast')}
                    className={contentFilter === 'podcast' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    <FileAudio className="mr-2 h-4 w-4" />
                    Podcast
                  </Button>
                  <Button
                    variant={contentFilter === 'playlist' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('playlist')}
                    className={contentFilter === 'playlist' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    <ListMusic className="mr-2 h-4 w-4" />
                    Playlist
                  </Button>
                </div>
              </div>

              {/* Blog Konu Başlıkları */}
              <div className="border-t border-gray-700 pt-4">
                <h4 className="text-sm font-medium text-gray-300 mb-3">Blog Konu Başlıkları (Duygular Odaklı)</h4>
                <div className="grid grid-cols-1 gap-2 max-h-80 overflow-y-auto">
                  {blogTopics.map((topic, index) => {
                    const articleCount = getTopicArticleCount(topic);
                    const isActive = selectedTopic === topic;
                    return (
                      <Button
                        key={index}
                        variant={isActive ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => filterContentsByTopic(topic)}
                        className={`text-left h-auto py-2 px-3 whitespace-normal text-xs ${
                          isActive 
                            ? 'bg-red-600 hover:bg-red-700 text-white border-red-500' 
                            : 'border-gray-600 text-gray-300 hover:bg-gray-800'
                        }`}
                        title={topic}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="flex-1 pr-2 line-clamp-2">{topic}</span>
                          <span className="bg-gray-700 text-white px-1 py-0.5 rounded text-xs font-medium flex-shrink-0">
                            {articleCount}
                          </span>
                        </div>
                      </Button>
                    );
                  })}
                </div>
                
                {/* Tüm Konuları Temizle */}
                {selectedTopic && (
                  <div className="mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedTopic(null);
                        setTopicFilteredContents([]);
                        toast({
                          title: "Filtre Temizlendi",
                          description: "Tüm makaleler gösteriliyor.",
                        });
                      }}
                      className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                      <X className="mr-2 h-3 w-3" />
                      Konu Filtresini Temizle
                    </Button>
                  </div>
                )}
              </div>

              {/* Dil Filtreleri */}
              <div className="border-t border-gray-700 pt-4">
                <h4 className="text-sm font-medium text-gray-300 mb-3">Dil Filtreleri</h4>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={languageFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('all')}
                    className={languageFilter === 'all' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🌍 Tüm Diller
                  </Button>
                  <Button
                    variant={languageFilter === 'tr' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('tr')}
                    className={languageFilter === 'tr' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇹🇷 Türkçe
                  </Button>
                  <Button
                    variant={languageFilter === 'en' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('en')}
                    className={languageFilter === 'en' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇺🇸 İngilizce
                  </Button>
                  <Button
                    variant={languageFilter === 'de' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('de')}
                    className={languageFilter === 'de' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇩🇪 Almanca
                  </Button>
                  <Button
                    variant={languageFilter === 'nl' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('nl')}
                    className={languageFilter === 'nl' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇳🇱 Flamanca
                  </Button>
                  <Button
                    variant={languageFilter === 'fr' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('fr')}
                    className={languageFilter === 'fr' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇫🇷 Fransızca
                  </Button>
                  <Button
                    variant={languageFilter === 'ar' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('ar')}
                    className={languageFilter === 'ar' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇸🇦 Arapça
                  </Button>
                  <Button
                    variant={languageFilter === 'az' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('az')}
                    className={languageFilter === 'az' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇦🇿 Azerbaycan Türkçesi
                  </Button>
                  <Button
                    variant={languageFilter === 'es' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('es')}
                    className={languageFilter === 'es' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇪🇸 İspanyolca
                  </Button>
                  <Button
                    variant={languageFilter === 'it' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('it')}
                    className={languageFilter === 'it' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇮🇹 İtalyanca
                  </Button>
                  <Button
                    variant={languageFilter === 'ja' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('ja')}
                    className={languageFilter === 'ja' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇯🇵 Japonca
                  </Button>
                  <Button
                    variant={languageFilter === 'ru' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('ru')}
                    className={languageFilter === 'ru' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇷🇺 Rusça
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Toplu Seçim Kontrolleri */}
        {!contentsLoading && filteredContents.length > 0 && (
          <Card className="bg-gray-900 border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleSelectAll}
                    className="border-gray-600 text-gray-300 hover:bg-gray-800"
                  >
                    {selectedArticles.size === filteredContents.length && filteredContents.length > 0 ? (
                      <>
                        <CheckSquare className="mr-2 h-4 w-4" />
                        Tümünü Kaldır ({selectedArticles.size})
                      </>
                    ) : (
                      <>
                        <Square className="mr-2 h-4 w-4" />
                        Tümünü Seç ({filteredContents.length})
                      </>
                    )}
                  </Button>
                  {selectedArticles.size > 0 && (
                    <div className="text-sm text-gray-400">
                      {selectedArticles.size} makale seçildi
                    </div>
                  )}
                </div>
                {selectedArticles.size > 0 && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedArticles(new Set())}
                      className="border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Seçimi Temizle
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* İçerik İstatistikleri */}
        {!contentsLoading && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-gray-900 border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Video</p>
                    <p className="text-2xl font-bold text-white">
                      {contents.filter((c: any) => c.mediaType === 'video' || c.media_type === 'video' || c.type === 'video').length}
                    </p>
                  </div>
                  <Video className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-gray-900 border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Yazı</p>
                    <p className="text-2xl font-bold text-white">
                      {contents.filter((c: any) => c.mediaType === 'text' || c.media_type === 'text' || c.type === 'text').length}
                    </p>
                  </div>
                  <FileText className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gray-900 border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Podcast</p>
                    <p className="text-2xl font-bold text-white">
                      {contents.filter((c: any) => c.mediaType === 'audio' || c.media_type === 'audio' || c.type === 'podcast').length}
                    </p>
                  </div>
                  <FileAudio className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gray-900 border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Playlist</p>
                    <p className="text-2xl font-bold text-white">
                      {contents.filter((c: any) => c.mediaType === 'playlist' || c.media_type === 'playlist' || c.type === 'playlist').length}
                    </p>
                  </div>
                  <ListMusic className="h-8 w-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Toplu AI Düzenleme Paneli */}
        {selectedArticles.size > 0 && (
          <Card className="bg-gradient-to-r from-purple-900 to-blue-900 border-purple-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Bot className="h-6 w-6 text-purple-400" />
                  <div>
                    <h3 className="text-lg font-semibold text-white">Toplu AI Düzenleme</h3>
                    <p className="text-sm text-purple-200">{selectedArticles.size} makale seçildi</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedArticles(new Set())}
                  className="text-purple-200 hover:text-white hover:bg-purple-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {!showBulkAIPanel ? (
                <Button
                  onClick={() => setShowBulkAIPanel(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                  disabled={bulkAIProcessing}
                >
                  <Zap className="mr-2 h-4 w-4" />
                  AI Düzenleme Panelini Aç
                </Button>
              ) : (
                <div className="space-y-4">
                  {/* AI Provider Seçimi */}
                  <div>
                    <label className="block text-sm font-medium text-purple-200 mb-2">
                      AI Sağlayıcısı
                    </label>
                    <div className="flex gap-3">
                      <Button
                        variant={bulkAIProvider === 'openai' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBulkAIProvider('openai')}
                        className={bulkAIProvider === 'openai' ? 'bg-green-600 hover:bg-green-700' : 'border-purple-400 text-purple-200 hover:bg-purple-800'}
                      >
                        🤖 OpenAI GPT-4o mini
                      </Button>
                      <Button
                        variant={bulkAIProvider === 'gemini' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBulkAIProvider('gemini')}
                        className={bulkAIProvider === 'gemini' ? 'bg-blue-600 hover:bg-blue-700' : 'border-purple-400 text-purple-200 hover:bg-purple-800'}
                      >
                        💎 Google Gemini
                      </Button>
                    </div>
                  </div>

                  {/* AI Aksiyonu Seçimi */}
                  <div>
                    <label className="block text-sm font-medium text-purple-200 mb-2">
                      Düzenleme Türü
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        variant={bulkAIAction === 'improve' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBulkAIAction('improve')}
                        className={bulkAIAction === 'improve' ? 'bg-yellow-600 hover:bg-yellow-700' : 'border-purple-400 text-purple-200 hover:bg-purple-800'}
                      >
                        ✨ İyileştir
                      </Button>
                      <Button
                        variant={bulkAIAction === 'expand' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBulkAIAction('expand')}
                        className={bulkAIAction === 'expand' ? 'bg-green-600 hover:bg-green-700' : 'border-purple-400 text-purple-200 hover:bg-purple-800'}
                      >
                        📝 Genişlet
                      </Button>
                      <Button
                        variant={bulkAIAction === 'simplify' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBulkAIAction('simplify')}
                        className={bulkAIAction === 'simplify' ? 'bg-orange-600 hover:bg-orange-700' : 'border-purple-400 text-purple-200 hover:bg-purple-800'}
                      >
                        🎯 Sadeleştir
                      </Button>
                      <Button
                        variant={bulkAIAction === 'custom' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBulkAIAction('custom')}
                        className={bulkAIAction === 'custom' ? 'bg-purple-600 hover:bg-purple-700' : 'border-purple-400 text-purple-200 hover:bg-purple-800'}
                      >
                        🔧 Özel Düzenle
                      </Button>
                    </div>
                  </div>

                  {/* Özel Talimat */}
                  <div>
                    <label className="block text-sm font-medium text-purple-200 mb-2">
                      Özel Talimat (İsteğe bağlı)
                    </label>
                    <Textarea
                      value={bulkCustomPrompt}
                      onChange={(e) => setBulkCustomPrompt(e.target.value)}
                      placeholder={bulkAIAction === 'custom' ? "Özel düzenleme talimatınızı yazın..." : "Ek talimatlarınızı yazın..."}
                      className="bg-purple-800 border-purple-600 text-white placeholder-purple-300 resize-none"
                      rows={3}
                      disabled={bulkAIProcessing}
                    />
                  </div>

                  {/* Progress Bar (İşlem sırasında) */}
                  {bulkAIProcessing && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm text-purple-200">
                        <span>İşleniyor... ({bulkProgress}/{bulkTotal})</span>
                        <span>{Math.round((bulkProgress / bulkTotal) * 100)}%</span>
                      </div>
                      <div className="w-full bg-purple-800 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-purple-400 to-blue-400 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${(bulkProgress / bulkTotal) * 100}%` }}
                        />
                      </div>
                      {currentProcessingArticle && (
                        <p className="text-xs text-purple-300">
                          Şu an işleniyor: {currentProcessingArticle}
                        </p>
                      )}
                    </div>
                  )}

                  {/* İşlem Butonları */}
                  <div className="flex gap-3">
                    <Button
                      onClick={handleBulkAIProcessing}
                      disabled={bulkAIProcessing || selectedArticles.size === 0}
                      className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white flex-1"
                    >
                      {bulkAIProcessing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          İşleniyor... ({bulkProgress}/{bulkTotal})
                        </>
                      ) : (
                        <>
                          <Zap className="mr-2 h-4 w-4" />
                          {selectedArticles.size} Makaleyi AI ile Düzenle
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowBulkAIPanel(false)}
                      disabled={bulkAIProcessing}
                      className="border-purple-400 text-purple-200 hover:bg-purple-800"
                    >
                      Kapat
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* İçerik Listesi */}
        <div className="space-y-4">
          {contentsLoading ? (
            <Card className="bg-gray-900 border-gray-700">
              <CardContent className="p-12 text-center">
                <div className="animate-spin w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">İçerikler yükleniyor...</h3>
                <p className="text-gray-400">Database'den veriler getiriliyor.</p>
              </CardContent>
            </Card>
          ) : (selectedTopic ? topicFilteredContents : filteredContents).length === 0 ? (
            <div className="space-y-4">
              {/* Seçili Konu Bilgisi */}
              {selectedTopic && (
                <Card className="bg-gradient-to-r from-red-900/60 to-red-800/40 border-red-700/70">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <BookOpen className="h-5 w-5 text-red-300" />
                        <div>
                          <h3 className="text-sm font-semibold text-white">Filtrelenen Konu</h3>
                          <p className="text-xs text-red-200 line-clamp-2">{selectedTopic}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-medium">
                          0 makale
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedTopic(null);
                            setTopicFilteredContents([]);
                          }}
                          className="text-red-200 hover:text-white hover:bg-red-800"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              <Card className="bg-gray-900 border-gray-700">
                <CardContent className="p-12 text-center">
                  <FileText className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">İçerik bulunamadı</h3>
                  <p className="text-gray-400 mb-6">
                    {selectedTopic ? 
                      `"${selectedTopic}" konusunda makale bulunamadı.` :
                      contentSearchTerm ? 
                        `"${contentSearchTerm}" araması için sonuç bulunamadı.` : 
                        'Bu kategoride henüz içerik bulunmuyor.'
                    }
                  </p>
                  <Button
                    onClick={() => setActiveSection('create')}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    İlk İçeriğinizi Oluşturun
                  </Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Seçili Konu Bilgisi */}
              {selectedTopic && (
                <Card className="bg-gradient-to-r from-red-900/60 to-red-800/40 border-red-700/70">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <BookOpen className="h-5 w-5 text-red-300" />
                        <div>
                          <h3 className="text-sm font-semibold text-white">Filtrelenen Konu</h3>
                          <p className="text-xs text-red-200 line-clamp-2">{selectedTopic}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-red-600 text-white px-2 py-1 rounded text-xs font-medium">
                          {topicFilteredContents.length} makale
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedTopic(null);
                            setTopicFilteredContents([]);
                          }}
                          className="text-red-200 hover:text-white hover:bg-red-800"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {(selectedTopic ? topicFilteredContents : filteredContents).map((content: any) => (
                <Card key={content.id} className="bg-gray-900 border-gray-700 hover:border-gray-600 transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-center gap-6">
                    {/* Seçim Checkbox'ı */}
                    <div className="flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleArticleSelection(content.id)}
                        className={`h-8 w-8 p-0 rounded border-2 transition-all ${
                          selectedArticles.has(content.id)
                            ? 'bg-purple-600 border-purple-600 text-white hover:bg-purple-700'
                            : 'border-gray-600 text-gray-400 hover:border-purple-500 hover:text-purple-400'
                        }`}
                      >
                        {selectedArticles.has(content.id) ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {/* Thumbnail/Icon */}
                    <div className="flex-shrink-0">
                      {(content.coverImage || content.cover_image || content.thumbnail || content.featuredImage || content.featured_image) ? (
                        <div className="relative">
                          <img 
                            src={content.coverImage || content.cover_image || content.thumbnail || content.featuredImage || content.featured_image}
                            alt={content.title}
                            className="w-32 h-20 object-cover rounded-lg bg-gray-800"
                            onError={(e) => {
                              // Fallback to icon if image fails to load
                              e.currentTarget.style.display = 'none';
                              const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                              if (fallback) {
                                fallback.style.display = 'flex';
                              }
                            }}
                          />
                          <div className="w-32 h-20 bg-gray-800 rounded-lg flex items-center justify-center" style={{display: 'none'}}>
                            {getContentIcon(content.type || 'text')}
                          </div>
                          {content.type === 'video' && content.duration && (
                            <div className="absolute bottom-1 right-1 bg-black bg-opacity-75 text-white text-xs px-1 rounded">
                              {content.duration}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="w-32 h-20 bg-gray-800 rounded-lg flex items-center justify-center">
                          {getContentIcon(content.type || 'text')}
                        </div>
                      )}
                    </div>

                    {/* İçerik Bilgileri */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-white line-clamp-2">{content.title}</h3>
                            {getStatusBadge(content.status || 'published')}
                          </div>
                          
                          {content.excerpt && (
                            <p className="text-sm text-gray-400 mb-2 line-clamp-2">{content.excerpt}</p>
                          )}
                          
                          <div className="flex items-center gap-4 text-sm text-gray-400 mb-2">
                            <span className="flex items-center gap-1">
                              {getContentIcon(content.type || 'text')}
                              {getTypeLabel(content.type || 'text')}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {new Date(content.createdAt || content.created_at).toLocaleDateString('tr-TR')}
                            </span>
                            {content.duration && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {content.duration}
                              </span>
                            )}
                            {(content.readTime || content.reading_time) && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {content.readTime || content.reading_time} dk okuma
                              </span>
                            )}
                            {content.itemCount && (
                              <span className="flex items-center gap-1">
                                <ListMusic className="h-4 w-4" />
                                {content.itemCount} öğe
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-4 text-sm text-gray-400">
                            <span className="flex items-center gap-1">
                              <Eye className="h-4 w-4" />
                              {(content.views || 0).toLocaleString()} görüntüleme
                            </span>
                            <span className="flex items-center gap-1">
                              <Heart className="h-4 w-4" />
                              {content.likes || 0} beğeni
                            </span>
                            {content.category && (
                              <span className="flex items-center gap-1">
                                <BookOpen className="h-4 w-4" />
                                {content.category}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Eylem Butonları */}
                        <div className="flex items-center gap-2 ml-4">
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-gray-600 text-gray-300 hover:bg-gray-800"
                            onClick={() => handleEditContent(content)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          
                          {content.status === 'published' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-gray-600 text-gray-300 hover:bg-gray-800"
                              onClick={() => {
                                toast({
                                  title: "İçerik görüntüle",
                                  description: `${content.title} yeni sekmede açılıyor...`
                                });
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-600 text-red-400 hover:bg-red-900/20"
                            onClick={() => handleDeleteContent(content.id, content.title)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              ))
            }
            </div>
          )}

        {/* Sayfalama - İleride gerçek veri için */}
        {(selectedTopic ? topicFilteredContents : filteredContents).length > 0 && (
          <div className="flex justify-center mt-8">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-gray-600 text-gray-300 hover:bg-gray-800"
                disabled
              >
                Önceki
              </Button>
              <span className="text-sm text-gray-400 px-4">
                Sayfa 1 / 1
              </span>
              <Button
                variant="outline"
                size="sm"
                className="border-gray-600 text-gray-300 hover:bg-gray-800"
                disabled
              >
                Sonraki
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Sidebar */}
      <div className="flex">
        <div className="w-64 bg-gray-900 min-h-screen p-6">
          <div className="mb-8">
            <h2 className="text-xl font-bold text-white mb-2">NEFES21</h2>
            <p className="text-gray-400 text-sm">Yazar Paneli</p>
            {user && (
              <div className="mt-3 pt-3 border-t border-gray-700">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {user.fullName || user.email}
                    </p>
                    <p className="text-xs text-gray-400">
                      {user.role === 'admin' ? 'Admin' : 'Yazar'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'dashboard' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <BarChart3 className="mr-3 h-4 w-4" />
              Dashboard
            </button>

            <button
              onClick={() => setActiveSection('create')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'create' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <PenTool className="mr-3 h-4 w-4" />
              İçerik Oluştur
            </button>

            <button
              onClick={() => setActiveSection('content')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'content' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <FileText className="mr-3 h-4 w-4" />
              İçeriklerim
            </button>

            <button
              onClick={() => setActiveSection('profile')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'profile' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <User className="mr-3 h-4 w-4" />
              Profil
            </button>
          </nav>

          <div className="mt-8 pt-8 border-t border-gray-600">
            <Button
              onClick={() => {
                localStorage.removeItem('authToken');
                window.location.href = '/auth?mode=login&redirect=/yazar-panel';
              }}
              variant="outline"
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Çıkış Yap
            </Button>
          </div>
        </div>

        {/* Ana İçerik */}
        <div className="flex-1 p-8">
          {activeSection === 'dashboard' && renderDashboard()}
          {activeSection === 'create' && renderCreateContent()}
          {activeSection === 'content' && renderContentManagement()}
          {activeSection === 'profile' && renderProfile()}
        </div>
      </div>

      {/* İçerik Düzenleme Modalı */}
      {editModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">İçerik Düzenle</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditModalOpen(false)}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-6">
                {/* Başlık */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Başlık
                  </label>
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="İçerik başlığı"
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>

                {/* İçerik */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-300">
                      İçerik
                    </label>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowAIControls(!showAIControls)}
                        className="border-blue-500 text-blue-200 bg-blue-900/30 hover:bg-blue-800 hover:text-blue-100 font-medium"
                        title="AI Kontrolleri"
                      >
                        <Bot className="h-3 w-3 mr-1" />
                        AI Kontrol
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAIEnhance('improve')}
                        disabled={isAIProcessing}
                        className="border-emerald-500 text-emerald-200 bg-emerald-900/30 hover:bg-emerald-800 hover:text-emerald-100 disabled:opacity-50 font-medium"
                        title="AI ile İyileştir"
                      >
                        {isAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <PenTool className="h-3 w-3 mr-1" />}
                        {isAIProcessing ? 'İşleniyor...' : 'İyileştir'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAIEnhance('expand')}
                        disabled={isAIProcessing}
                        className="border-amber-500 text-amber-200 bg-amber-900/30 hover:bg-amber-800 hover:text-amber-100 disabled:opacity-50 font-medium"
                        title="AI ile Genişlet"
                      >
                        {isAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Plus className="h-3 w-3 mr-1" />}
                        {isAIProcessing ? 'İşleniyor...' : 'Genişlet'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAIEnhance('simplify')}
                        disabled={isAIProcessing}
                        className="border-indigo-500 text-indigo-200 bg-indigo-900/30 hover:bg-indigo-800 hover:text-indigo-100 disabled:opacity-50 font-medium"
                        title="AI ile Sadeleştir"
                      >
                        {isAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Type className="h-3 w-3 mr-1" />}
                        {isAIProcessing ? 'İşleniyor...' : 'Sadeleştir'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAIEnhance('custom')}
                        disabled={isAIProcessing}
                        className="border-cyan-500 text-cyan-200 bg-cyan-900/30 hover:bg-cyan-800 hover:text-cyan-100 disabled:opacity-50 font-medium"
                        title="Özel Talimatla Düzenle"
                      >
                        {isAIProcessing ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Edit className="h-3 w-3 mr-1" />}
                        {isAIProcessing ? 'İşleniyor...' : 'Düzenle'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleGenerateImage}
                        disabled={isGeneratingImage || !editContent}
                        className="border-purple-500 text-purple-200 bg-purple-900/30 hover:bg-purple-800 hover:text-purple-100 disabled:opacity-50 font-medium"
                        title="DALL-E ile Görsel Oluştur"
                      >
                        {isGeneratingImage ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <ImageIcon className="h-3 w-3 mr-1" />}
                        {isGeneratingImage ? 'DALL-E...' : 'DALL-E'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleGenerateImageGemini}
                        disabled={isGeneratingImageGemini || !editContent}
                        className="border-green-500 text-green-200 bg-green-900/30 hover:bg-green-800 hover:text-green-100 disabled:opacity-50 font-medium"
                        title="Gemini 2.0 Flash Preview ile Görsel Oluştur"
                      >
                        {isGeneratingImageGemini ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <ImageIcon className="h-3 w-3 mr-1" />}
                        {isGeneratingImageGemini ? 'Gemini...' : 'Gemini'}
                      </Button>
                    </div>
                  </div>
                  
                  {/* AI Kontrol Paneli */}
                  {showAIControls && (
                    <div className="mb-4 p-4 bg-gray-800 rounded-lg border border-gray-700">
                      <div className="space-y-4">
                        {/* AI Sağlayıcı Seçimi */}
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            AI Sağlayıcı
                          </label>
                          <div className="flex gap-4">
                            <label className="flex items-center">
                              <input
                                type="radio"
                                name="aiProvider"
                                value="openai"
                                checked={aiProvider === 'openai'}
                                onChange={(e) => setAiProvider(e.target.value as 'openai' | 'gemini')}
                                className="mr-2 text-red-500 focus:ring-red-500"
                              />
                              <span className="text-sm text-gray-300">OpenAI (GPT-4o mini)</span>
                            </label>
                            <label className="flex items-center">
                              <input
                                type="radio"
                                name="aiProvider"
                                value="gemini"
                                checked={aiProvider === 'gemini'}
                                onChange={(e) => setAiProvider(e.target.value as 'openai' | 'gemini')}
                                className="mr-2 text-red-500 focus:ring-red-500"
                              />
                              <span className="text-sm text-gray-300">Google Gemini</span>
                            </label>
                          </div>
                        </div>
                        
                        {/* Özel Prompt */}
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            Özel Talimat (İsteğe Bağlı)
                          </label>
                          <Textarea
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder="AI'dan özel bir işlem istiyorsanız buraya yazın... (örn: 'Bu metni daha akademik bir dille yeniden yaz' veya 'Gençlere hitap edecek şekilde sadeleştir')"
                            className="bg-gray-700 border-gray-600 text-white text-sm"
                            rows={2}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* AI İşlem Durumu Progress Bar */}
                  {isAIProcessing && (
                    <div className="mb-4 p-4 bg-gray-800 rounded-lg border border-gray-700">
                      <div className="flex items-center gap-3 mb-3">
                        <Loader2 className="h-5 w-5 animate-spin text-red-500" />
                        <span className="text-sm text-gray-300 font-medium">
                          {aiProcessStatus || 'AI İşlemi Devam Ediyor...'}
                        </span>
                      </div>
                      
                      {/* Progress Bar */}
                      <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                        <div 
                          className="bg-red-500 h-2 rounded-full transition-all duration-1000 ease-out animate-pulse"
                          style={{ width: '100%' }}
                        ></div>
                      </div>
                      
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>{aiProvider === 'openai' ? 'OpenAI GPT-4o mini' : 'Google Gemini'} ile işleniyor</span>
                        <span>Lütfen bekleyin...</span>
                      </div>
                    </div>
                  )}

                  {/* DALL-E Görsel Oluşturma Durumu */}
                  {isGeneratingImage && (
                    <div className="mb-4 p-4 bg-purple-900/50 rounded-lg border border-purple-700">
                      <div className="flex items-center gap-3 mb-3">
                        <Loader2 className="h-5 w-5 animate-spin text-purple-400" />
                        <div>
                          <h4 className="font-medium text-white flex items-center">
                            <ImageIcon className="h-4 w-4 mr-2" />
                            DALL-E Görsel Oluşturma
                          </h4>
                          <p className="text-sm text-purple-200">{imageGenerationStatus || 'Görsel oluşturuluyor...'}</p>
                        </div>
                      </div>
                      <div className="w-full bg-purple-800 rounded-full h-2 mb-2">
                        <div className="bg-gradient-to-r from-purple-400 to-purple-500 h-2 rounded-full animate-pulse" style={{width: '85%'}}></div>
                      </div>
                      <div className="flex justify-between text-xs text-purple-300">
                        <span>OpenAI DALL-E ile görsel oluşturuluyor</span>
                        <span>Lütfen bekleyin...</span>
                      </div>
                    </div>
                  )}

                  {/* Gemini Görsel Oluşturma Durumu */}
                  {isGeneratingImageGemini && (
                    <div className="mb-4 p-4 bg-green-900/50 rounded-lg border border-green-700">
                      <div className="flex items-center gap-3 mb-3">
                        <Loader2 className="h-5 w-5 animate-spin text-green-400" />
                        <div>
                          <h4 className="font-medium text-white flex items-center">
                            <ImageIcon className="h-4 w-4 mr-2" />
                            Gemini Görsel Oluşturma
                          </h4>
                          <p className="text-sm text-green-200">{imageGenerationStatusGemini || 'Görsel oluşturuluyor...'}</p>
                        </div>
                      </div>
                      <div className="w-full bg-green-800 rounded-full h-2 mb-2">
                        <div className="bg-gradient-to-r from-green-400 to-green-500 h-2 rounded-full animate-pulse" style={{width: '85%'}}></div>
                      </div>
                      <div className="flex justify-between text-xs text-green-300">
                        <span>Gemini 2.0 Flash Preview ile görsel oluşturuluyor</span>
                        <span>Lütfen bekleyin...</span>
                      </div>
                    </div>
                  )}

                  <Textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    placeholder="İçerik metni"
                    className="bg-gray-800 border-gray-600 text-white min-h-[200px]"
                    rows={8}
                  />
                  <div className="mt-2 flex justify-between items-center">
                    <span className="text-xs text-gray-400">
                      {editContent.split(' ').filter(w => w).length} kelime
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleGetSuggestions()}
                      className="text-gray-400 hover:text-white"
                    >
                      <Type className="h-3 w-3 mr-1" />
                      Yazım Önerileri Al
                    </Button>
                  </div>
                  
                  {/* AI Önerileri */}
                  {aiSuggestions.length > 0 && (
                    <div className="mt-4 p-4 bg-gray-800 rounded-lg border border-gray-700">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-300 flex items-center">
                          <Type className="h-4 w-4 mr-2" />
                          AI Önerileri
                        </h4>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setAiSuggestions([])}
                          className="text-gray-400 hover:text-white h-6 w-6 p-0"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                      <ul className="space-y-2">
                        {aiSuggestions.map((suggestion, index) => (
                          <li key={index} className="text-xs text-gray-400 flex items-start">
                            <span className="text-red-500 mr-2">•</span>
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Medya URL */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Medya URL (İsteğe Bağlı)
                  </label>
                  <Input
                    value={editMediaUrl}
                    onChange={(e) => setEditMediaUrl(e.target.value)}
                    placeholder="Video/ses dosyası URL'si"
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>

                {/* Kapak Resmi */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Kapak Resmi URL (İsteğe Bağlı)
                  </label>
                  <Input
                    value={editCoverImage}
                    onChange={(e) => setEditCoverImage(e.target.value)}
                    placeholder="Kapak resmi URL'si"
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                  
                  {/* Kapak Resmi Önizlemesi */}
                  {editCoverImage && (
                    <div className="mt-3">
                      <p className="text-xs text-gray-400 mb-2">Kapak Resmi Önizlemesi:</p>
                      <div className="relative w-full max-w-md mx-auto">
                        <img
                          src={editCoverImage}
                          alt="Kapak resmi önizlemesi"
                          className="w-full h-32 object-cover rounded-lg border border-gray-600"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const fallback = target.nextElementSibling as HTMLElement;
                            if (fallback) {
                              fallback.style.display = 'flex';
                            }
                          }}
                          onLoad={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'block';
                            const fallback = target.nextElementSibling as HTMLElement;
                            if (fallback) {
                              fallback.style.display = 'none';
                            }
                          }}
                        />
                        <div className="w-full h-32 bg-gray-700 rounded-lg border border-gray-600 flex items-center justify-center" style={{display: 'none'}}>
                          <div className="text-center">
                            <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-xs text-gray-400">Görsel yüklenemedi</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Durum */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Yayın Durumu
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as 'draft' | 'review' | 'published')}
                    className="w-full bg-gray-800 border border-gray-600 text-white rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="draft">Taslak</option>
                    <option value="review">İncelemede</option>
                    <option value="published">Yayında</option>
                  </select>
                </div>

                {/* Butonlar */}
                <div className="flex justify-end gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setEditModalOpen(false)}
                    className="border-gray-600 text-gray-300 hover:bg-gray-800"
                  >
                    İptal
                  </Button>
                  <Button
                    onClick={handleSaveEdit}
                    disabled={editContentMutation.isPending}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    {editContentMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                        Kaydediliyor...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Kaydet
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default YazarPanel;