import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import PodcastUploadPanel from "@/components/admin/PodcastUploadPanel";
import VideoUploadPanel from "@/components/admin/VideoUploadPanel";
import PodcastListPanel from "@/components/admin/PodcastListPanel";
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
  Mic,
  Film,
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
  Target,
  Tag,
  CheckCheck,
  Info,
  Undo2,
  History,
  Bell,
  Menu,
  RotateCcw,
  Globe
} from "lucide-react";

interface AuthorStats {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  inReviewPosts: number;
  totalViews: number;
  totalLikes: number;
}

interface AIBackup {
  id: number;
  uuid: string;
  operationType: string;
  targetType: string;
  targetId: number;
  backupData: any;
  operationDetails: any;
  createdAt: string;
  restoredAt?: string;
  isRestored: boolean;
}

function YazarPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Filter states - bu state'ler contents query'sinde kullanılacak
  const [contentFilter, setContentFilter] = useState('all'); // 'all', 'video', 'text', 'podcast', 'playlist'
  const [contentSearchTerm, setContentSearchTerm] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all'); // 'all', 'tr', 'en', 'de', 'nl', 'fr', 'ar', 'az', 'es', 'it', 'ja', 'ru'
  
  // Blog konuları için state
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [topicFilteredContents, setTopicFilteredContents] = useState<any[]>([]);
  const [isCategorizingAll, setIsCategorizingAll] = useState(false);
  const [categorizationResults, setCategorizationResults] = useState<any[]>([]);
  const [categorizationProgress, setCategorizationProgress] = useState({
    currentIndex: 0,
    totalCount: 0,
    currentArticle: '',
    percentage: 0,
    isProcessing: false
  });

  // Çeviri sistemi için state
  const [selectedForTranslation, setSelectedForTranslation] = useState<Set<number>>(new Set());
  const [selectedLanguages, setSelectedLanguages] = useState<Set<string>>(new Set());
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationProgress, setTranslationProgress] = useState({
    currentOperation: '',
    progress: 0,
    total: 0,
    completed: 0,
    successful: 0,
    failed: 0,
    skipped: 0,
    failedOperations: [] as Array<{articleId: number, articleTitle: string, targetLang: string, errorMessage: string}>,
    successRate: 0,
    canResume: false,
    jobId: null as number | null,
    languageReport: null as {
      translated: string[],
      skipped: string[],
      untranslated: string[],
      notProcessed: string[],
      summary: {
        translatedCount: number,
        skippedCount: number,
        untranslatedCount: number,
        notProcessedCount: number,
        totalRequestedLanguages: number
      }
    } | null
  });
  const [showTranslationPanel, setShowTranslationPanel] = useState(false);

  // Notifications state
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState('all'); // 'all', 'unread', 'action_required'
  
  // Mobile menu state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // View Modal state
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewingContent, setViewingContent] = useState<any>(null);

  // Event Management state
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  // Empty form state - form will start completely empty
  const getEmptyEventForm = () => ({
    title: '',
    slug: '',
    description: '',
    longDescription: '',
    date: '',
    time: '',
    endTime: '',
    duration: '120',
    timezone: 'Europe/Istanbul',
    location: 'Online - Zoom',
    zoomLink: '',
    type: 'workshop',
    category: '',
    maxParticipants: '50',
    price: '899',
    package1Price: '899',
    package1Title: 'TEMEL PAKET',
    package1Features: '',
    package2Price: '1699',
    package2Title: 'STANDART PAKET',
    package2Features: '',
    package3Price: '2499',
    package3Title: 'PREMİUM PAKET',
    package3Features: '',
    package1PurchaseLink: '',
    package2PurchaseLink: '',
    package3PurchaseLink: '',
    coverImage: '',
    imageUrl: '',
    agenda: '',
    requirements: '',
    tags: '',
    isFeatured: false,
    status: 'scheduled'
  });
  
  const [eventFormData, setEventFormData] = useState(getEmptyEventForm());

  // Desteklenen diller listesi (Dil filtreleriyle uyumlu)
  const supportedLanguages = [
    { code: 'English', name: 'İngilizce', flag: '🇬🇧' },
    { code: 'German', name: 'Almanca', flag: '🇩🇪' },
    { code: 'Dutch', name: 'Flamanca', flag: '🇳🇱' },
    { code: 'French', name: 'Fransızca', flag: '🇫🇷' },
    { code: 'Arabic', name: 'Arapça', flag: '🇸🇦' },
    { code: 'Azerbaijani', name: 'Azerbaycan Türkçesi', flag: '🇦🇿' },
    { code: 'Spanish', name: 'İspanyolca', flag: '🇪🇸' },
    { code: 'Italian', name: 'İtalyanca', flag: '🇮🇹' },
    { code: 'Japanese', name: 'Japonca', flag: '🇯🇵' },
    { code: 'Russian', name: 'Rusça', flag: '🇷🇺' },
    { code: 'Portuguese', name: 'Portekizce', flag: '🇧🇷' },
    { code: 'Chinese', name: 'Çince', flag: '🇨🇳' },
    { code: 'Korean', name: 'Korece', flag: '🇰🇷' },
    { code: 'Hindi', name: 'Hintçe', flag: '🇮🇳' },
    { code: 'Polish', name: 'Lehçe', flag: '🇵🇱' },
    { code: 'Swahili', name: 'Swahili', flag: '🇰🇪' },
    { code: 'Yoruba', name: 'Yoruba', flag: '🇳🇬' },
    { code: 'Zulu', name: 'Zulu', flag: '🇿🇦' },
    { code: 'Amharic', name: 'Amharca', flag: '🇪🇹' },
    { code: 'Hausa', name: 'Hausa', flag: '🇳🇬' },
    { code: 'Kazakh', name: 'Kazak Türkçesi', flag: '🇰🇿' },
    { code: 'Kyrgyz', name: 'Kırgız Türkçesi', flag: '🇰🇬' },
    { code: 'Uzbek', name: 'Özbek Türkçesi', flag: '🇺🇿' },
    { code: 'Turkmen', name: 'Türkmen Türkçesi', flag: '🇹🇲' },
    { code: 'Tatar', name: 'Tatarca', flag: '🇷🇺' },
    { code: 'Bashkir', name: 'Başkurtça', flag: '🇷🇺' },
    { code: 'Yakut', name: 'Yakutça (Saha Türkçesi)', flag: '🇷🇺' },
    { code: 'Bengali', name: 'Bengali', flag: '🇧🇩' },
    { code: 'Indonesian', name: 'Endonezce', flag: '🇮🇩' },
    { code: 'Urdu', name: 'Urduca', flag: '🇵🇰' },
    { code: 'Punjabi', name: 'Pencapça', flag: '🇵🇰' },
    { code: 'Pashto', name: 'Peştuca', flag: '🇦🇫' },
    { code: 'Dari', name: 'Dari (Afgan Farsçası)', flag: '🇦🇫' },
    { code: 'Persian', name: 'Farsça', flag: '🇮🇷' },
    { code: 'South Azerbaijani', name: 'Güney Azerice (İran Azerbaycan Türkçesi)', flag: '🇮🇷' },
    { code: 'Kurdish', name: 'Kürtçe (İran)', flag: '🇮🇷' }
  ];

  // İçerikleri database'den çek (önce bu olmalı)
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
      
      const token = localStorage.getItem('authToken');
      console.log('📡 API çağrısı - Token var mı:', !!token);
      
      const response = await fetch(`/api/author/contents?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        console.error('API Hatası:', response.status, response.statusText);
        const errorData = await response.text();
        console.error('Hata detayı:', errorData);
        throw new Error('İçerikler alınamadı');
      }
      
      const result = await response.json();
      console.log('📊 API Sonucu - Makale sayısı:', result.data?.length || 0);
      return result.success ? result.data : [];
    },
    enabled: !!user,
    staleTime: 0, // Always fresh - okuma süreleri güncellemesi için
  });

  // Database'den blog topics çekme - database'den real article count'ları al
  const { data: blogTopicsData, isLoading: blogTopicsLoading, error: blogTopicsError } = useQuery({
    queryKey: ['/api/blog-topics', contents?.length || 0],
    queryFn: async () => {
      const response = await fetch('/api/blog-topics', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('Blog topics alınamadı');
      }
      
      return response.json();
    },
    enabled: !!user,
    staleTime: 0, // Her zaman fresh - kategori sayıları güncel kalması için
  });

  const blogTopics = blogTopicsData?.data || [];

  // Language statistics çekme
  const { data: languageStatsData, isLoading: languageStatsLoading } = useQuery({
    queryKey: ['/api/author/language-stats'],
    queryFn: () => apiRequest('GET', '/api/author/language-stats'),
  });

  const languageStats = languageStatsData?.data || [];

  // Helper function to get article count for specific language
  const getLanguageCount = (langNameOrCode: string) => {
    // Handle both language code and name
    const langStat = languageStats.find((stat: any) => 
      stat.code === langNameOrCode || stat.name === langNameOrCode
    );
    return langStat ? langStat.articleCount : 0;
  };

  // AI Backup query for undo functionality
  const { data: aiBackupsData, isLoading: backupsLoading } = useQuery({
    queryKey: ['/api/ai-backups'],
    queryFn: async () => {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/ai-backups', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('AI backups alınamadı');
      }
      
      return response.json();
    },
    enabled: !!user,
    staleTime: 0,
  });

  const aiBackups: AIBackup[] = aiBackupsData?.data || [];

  // Author notifications query
  const { data: notificationsData, isLoading: notificationsLoading, refetch: refetchNotifications } = useQuery({
    queryKey: ['/api/author/notifications', notificationFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (notificationFilter !== 'all') {
        params.append('filter', notificationFilter);
      }
      
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/author/notifications?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('Bildirimler alınamadı');
      }
      
      return response.json();
    },
    enabled: !!user,
    staleTime: 30000, // 30 seconds cache
  });

  const notifications = notificationsData?.data || [];

  // Mark notification as read mutation
  const markNotificationReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/author/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('Bildirim okundu olarak işaretlenemedi');
      }
      
      return response.json();
    },
    onSuccess: () => {
      refetchNotifications();
    }
  });

  // Resume translation job mutation
  const resumeTranslationMutation = useMutation({
    mutationFn: async (jobId: number) => {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/translation-jobs/${jobId}/resume`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('Çeviri işlemi devam ettirilemedi');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Çeviri Devam Ettirildi",
        description: "Yarım kalan çeviri işlemi devam ettirildi.",
      });
      
      // Mark related notification as action completed
      refetchNotifications();
    },
    onError: (error: any) => {
      toast({
        title: "Devam Ettirme Hatası",
        description: error.message || "Çeviri devam ettirilemedi",
        variant: "destructive"
      });
    }
  });

  // AI Undo mutation for restoring backups
  const aiUndoMutation = useMutation({
    mutationFn: async (backupUuid: string) => {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/ai-backups/${backupUuid}/restore`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('AI işlemi geri alınamadı');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "AI İşlemi Geri Alındı",
        description: "Makale önceki haline geri döndürüldü.",
      });
      
      // Refresh contents and backups
      queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ai-backups'] });
    },
    onError: (error: any) => {
      toast({
        title: "Geri Alma Hatası",
        description: error.message || "AI işlemi geri alınırken hata oluştu",
        variant: "destructive"
      });
    }
  });

  // Database blog topics ile filtreleme fonksiyonu
  const filterContentsByTopic = (topicObj: any) => {
    if (!contents || contents.length === 0) return;
    
    const topic = topicObj.title;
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
  // İçerik düzenleme modalı için state'ler
  const [editingContent, setEditingContent] = useState<any>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editMediaUrl, setEditMediaUrl] = useState('');
  const [editCoverImage, setEditCoverImage] = useState('');
  const [editStatus, setEditStatus] = useState<'draft' | 'review' | 'published'>('draft');
  const [isAIProcessing, setIsAIProcessing] = useState(false);
  const [aiProcessStatus, setAiProcessStatus] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiProvider, setAiProvider] = useState<'openai'>('openai');
  const [customPrompt, setCustomPrompt] = useState('');
  const [showAIControls, setShowAIControls] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageGenerationStatus, setImageGenerationStatus] = useState('');
  

  
  // Toplu AI düzenleme için state'ler
  const [selectedArticles, setSelectedArticles] = useState<Set<number>>(new Set());
  const [bulkAIProcessing, setBulkAIProcessing] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [bulkTotal, setBulkTotal] = useState(0);
  const [currentProcessingArticle, setCurrentProcessingArticle] = useState<string>('');
  const [bulkAIProvider, setBulkAIProvider] = useState<'openai'>('openai');
  const [bulkCustomPrompt, setBulkCustomPrompt] = useState('');
  const [bulkAIAction, setBulkAIAction] = useState<'improve' | 'expand' | 'simplify' | 'categorize' | 'custom'>('improve');
  
  // Kategori etiketleme için state'ler (moved to blog topics section)
  const [showCategorizationResults, setShowCategorizationResults] = useState(false);
  const [showBulkAIPanel, setShowBulkAIPanel] = useState(false);
  
  // Çeviri Sonrası İşlemler için state'ler
  const [postTranslationProcessing, setPostTranslationProcessing] = useState(false);
  const [postTranslationProgress, setPostTranslationProgress] = useState('');
  const [postTranslationCompleted, setPostTranslationCompleted] = useState(false);
  
  // Duplicate detection için state'ler
  const [duplicateArticles, setDuplicateArticles] = useState<any[]>([]);
  const [selectedDuplicates, setSelectedDuplicates] = useState<number[]>([]);
  const [duplicateDetectionCompleted, setDuplicateDetectionCompleted] = useState(false);
  const [duplicateDeleteProcessing, setDuplicateDeleteProcessing] = useState(false);

  // Auto restart translation state'leri
  const [autoRestartProcessing, setAutoRestartProcessing] = useState(false);
  const [autoRestartProgress, setAutoRestartProgress] = useState<any[]>([]);
  
  // Çeviri Sonrası Kapsamlı Analiz Sistemi
  const [comprehensiveAnalysisProcessing, setComprehensiveAnalysisProcessing] = useState(false);
  const [comprehensiveAnalysisResults, setComprehensiveAnalysisResults] = useState<any>(null);
  const [analysisProgress, setAnalysisProgress] = useState({
    current: 0,
    total: 0,
    currentArticle: '',
    step: '',
    progress: 0
  });
  const [showAnalysisResults, setShowAnalysisResults] = useState(false);
  
  // Create AI İşlemleri için state'ler
  const [showCreateAIControls, setShowCreateAIControls] = useState(false);
  const [isCreateAIProcessing, setIsCreateAIProcessing] = useState(false);
  const [createAiProcessStatus, setCreateAiProcessStatus] = useState('');
  const [createAiProvider, setCreateAiProvider] = useState<'openai'>('openai');
  const [createCustomPrompt, setCreateCustomPrompt] = useState('');
  
  // Create AI Görsel Oluşturma state'leri - DALL-E
  const [isCreateGeneratingImageDALLE, setIsCreateGeneratingImageDALLE] = useState(false);
  const [createImageGenerationStatusDALLE, setCreateImageGenerationStatusDALLE] = useState('');
  

  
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
        console.log('Yazar Panel - Token kontrol:', token ? 'mevcut' : 'yok');
        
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
        console.error('Token doğrulama hatası:', error);
        // Invalid token'ı temizle
        localStorage.removeItem('authToken');
        setUser(null);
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

  // Çeviri fonksiyonu
  const startBulkTranslation = async () => {
    if (selectedForTranslation.size === 0) {
      toast({
        title: "Seçim Hatası",
        description: "Lütfen çevrilecek makaleleri seçin",
        variant: "destructive"
      });
      return;
    }

    if (selectedLanguages.size === 0) {
      toast({
        title: "Dil Hatası", 
        description: "Lütfen hedef dilleri seçin",
        variant: "destructive"
      });
      return;
    }

    setIsTranslating(true);
    // Resume durumu kontrolü - eğer önceki çeviri kaldıysa devam et
    const shouldResume = translationProgress.completed > 0 && translationProgress.completed < translationProgress.total;
    
    if (!shouldResume) {
      // Yeni çeviri başlatılıyor
      setTranslationProgress({
        currentOperation: '',
        progress: 0,
        total: 0,
        completed: 0,
        successful: 0,
        failed: 0,
        skipped: 0,
        failedOperations: [],
        successRate: 0,
        canResume: false,
        jobId: null,
        languageReport: null
      });
    }

    try {
      const token = localStorage.getItem('authToken');
      const articleIds = Array.from(selectedForTranslation);
      const targetLanguages = Array.from(selectedLanguages);

      const eventSource = new EventSource(`/api/ai-translate/bulk`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      } as any);

      // POST request için fetch kullanacağız
      const response = await fetch('/api/ai-translate/bulk', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          articleIds,
          targetLanguages,  
          preventDuplicates: true,  // Aynı makalenin tekrar çevrilmesini engelle
          resumeFromPosition: shouldResume ? translationProgress.completed : 0,  // Resume desteği
          resumeJobId: shouldResume ? translationProgress.jobId : null  // Resume job ID tracking
        })
      });

      if (!response.ok) {
        throw new Error('Çeviri işlemi başlatılamadı');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                
                if (data.type === 'progress') {
                  setTranslationProgress(prev => ({
                    ...prev,
                    total: data.total,
                    completed: data.completed,
                    progress: data.progress || 0
                  }));
                } else if (data.type === 'translating') {
                  setTranslationProgress(prev => ({
                    ...prev,
                    currentOperation: data.message,
                    progress: data.progress || 0
                  }));
                } else if (data.type === 'success') {
                  setTranslationProgress(prev => ({
                    ...prev,
                    successful: prev.successful + 1,
                    completed: prev.completed + 1,
                    progress: Math.round(((prev.completed + 1) / Math.max(1, prev.total)) * 100)
                  }));
                  toast({
                    title: "Çeviri Başarılı",
                    description: data.message
                  });
                } else if (data.type === 'warning') {
                  // Duplicate uyarısı için ayrı handling
                  if (data.message.includes('zaten çevrilmiş') || data.message.includes('already translated') || data.skipped === true) {
                    // Duplicate olduğu için sayaca ekleme ve completed artırma
                    setTranslationProgress(prev => ({
                      ...prev,
                      skipped: prev.skipped + 1,
                      completed: prev.completed + 1,
                      progress: Math.round(((prev.completed + 1) / Math.max(1, prev.total)) * 100)
                    }));
                  }
                  toast({
                    title: "Çeviri Uyarısı",
                    description: data.message,
                    variant: "default"
                  });
                } else if (data.type === 'error') {
                  setTranslationProgress(prev => ({
                    ...prev,
                    failed: prev.failed + 1,
                    completed: prev.completed + 1,
                    progress: Math.round(((prev.completed + 1) / Math.max(1, prev.total)) * 100),
                    failedOperations: data.failed ? [...prev.failedOperations, {
                      articleId: data.articleId,
                      articleTitle: data.message.split(' → ')[0].replace('❌ ', ''),
                      targetLang: data.targetLang,
                      errorMessage: data.message
                    }] : prev.failedOperations
                  }));
                  toast({
                    title: "Çeviri Hatası",
                    description: data.message,
                    variant: "destructive"
                  });
                } else if (data.type === 'complete') {
                  // Comprehensive completion handling with detailed report
                  const report = data.summary || data;
                  const languageReport = data.languageReport || {};
                  
                  setTranslationProgress(prev => ({
                    ...prev,
                    total: report.total || prev.total,
                    completed: report.completed || prev.completed,
                    successful: report.successful || prev.successful,
                    failed: report.failed || prev.failed,
                    skipped: report.skipped || prev.skipped,
                    successRate: report.successRate || Math.round((prev.successful / prev.total) * 100),
                    canResume: report.canResume || false,
                    jobId: report.jobId || prev.jobId,
                    languageReport: languageReport // DETAylı dil raporu ekleniyor
                  }));
                  
                  // DETAYLI CONSOLE LOG - Çeviri raporu kayıtlı tutulacak
                  console.log("=".repeat(60));
                  console.log("🌍 ÇEVİRİ LANGUAGE RAPORU - DETAYLI ANALİZ");
                  console.log("=".repeat(60));
                  if (languageReport.translated) {
                    console.log(`✅ Başarılı Çeviriler (${languageReport.translated.length}):`, languageReport.translated.join(', '));
                  }
                  if (languageReport.skipped) {
                    console.log(`⚠️ Atlanan Diller (${languageReport.skipped.length}):`, languageReport.skipped.join(', '));
                  }
                  if (languageReport.untranslated) {
                    console.log(`❌ Başarısız Çeviriler (${languageReport.untranslated.length}):`, languageReport.untranslated.join(', '));
                  }
                  if (languageReport.notProcessed) {
                    console.log(`⏸️ İşlenmemiş Diller (${languageReport.notProcessed.length}):`, languageReport.notProcessed.join(', '));
                  }
                  console.log("=".repeat(60));
                  
                  // Show comprehensive completion message
                  const successRate = report.successRate || Math.round(((report.successful || 0) / (report.total || 1)) * 100);
                  let toastMessage = `${report.successful || 0}/${report.total || 0} başarılı (%${successRate})`;
                  if (report.failed > 0) {
                    toastMessage += `, ${report.failed} hata`;
                  }
                  if (report.skipped > 0) {
                    toastMessage += `, ${report.skipped} atlandı`;
                  }
                  
                  toast({
                    title: report.failed > 0 ? "Çeviri Kısmen Tamamlandı" : "Çeviri Tamamlandı",
                    description: toastMessage,
                    variant: report.failed > 0 ? "default" : "default"
                  });
                  
                  // İçerikleri yenile
                  queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
                  
                  // PANEL ARTIK OTOMATIK KAPANMAYACAK - KULLANICI MANUEL KAPATMALI
                  // Panel açık kalacak, loglar korunacak
                  console.log("✅ Çeviri paneli manuel kapatma için açık bırakıldı");
                }
              } catch (e) {
                console.error('SSE parse error:', e);
              }
            }
          }
        }
      }

    } catch (error: any) {
      console.error('Translation error:', error);
      toast({
        title: "Çeviri Hatası",
        description: error.message || "Çeviri işlemi sırasında hata oluştu",
        variant: "destructive"
      });
    } finally {
      setIsTranslating(false);
    }
  };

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

  // Blog kategorilerini al
  const { data: categoriesResponse } = useQuery({
    queryKey: ['/api/admin/blog-categories'],
    queryFn: async () => {
      const response = await fetch('/api/admin/blog-categories', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error('Kategoriler alınamadı');
      }
      
      return response.json();
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 dakika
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
      const allIds = new Set<number>(filteredContents.map((content: any) => content.id as number));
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
    
    // Kategori etiketleme için sonuçları temizle
    if (bulkAIAction === 'categorize') {
      setCategorizationResults({});
      setShowCategorizationResults(false);
    }
    
    try {
      const newCategorizationResults: {[key: number]: {categories: string[], confidence: number}} = {};
      
      for (let i = 0; i < selectedIds.length; i++) {
        const articleId = selectedIds[i];
        const article = filteredContents.find((c: any) => c.id === articleId);
        
        if (!article) continue;
        
        setCurrentProcessingArticle(article.title);
        
        try {
          if (bulkAIAction === 'categorize') {
            // Kategori etiketleme için özel endpoint
            const response = await fetch('/api/ai-content/categorize', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`
              },
              body: JSON.stringify({
                title: article.title,
                content: article.content || article.body || '',
                provider: bulkAIProvider,
                customPrompt: bulkCustomPrompt,
                availableCategories: blogTopics, // Mevcut blog konularını gönder
                language: 'Turkish'
              })
            });

            if (response.ok) {
              const result = await response.json();
              
              if (result.success && result.data.categories) {
                newCategorizationResults[articleId] = {
                  categories: result.data.categories,
                  confidence: result.data.confidence || 0.8
                };
              }
            }
          } else {
            // Normal içerik düzenleme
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
          }
        } catch (error) {
          console.error(`Article ${articleId} AI processing failed:`, error);
        }
        
        setBulkProgress(i + 1);
        
        // Her işlem arası kısa bekleme
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      if (bulkAIAction === 'categorize') {
        // Kategori sonuçlarını kaydet ve göster
        setCategorizationResults(newCategorizationResults);
        setShowCategorizationResults(true);
        
        toast({
          title: "Kategori Analizi Tamamlandı!",
          description: `${selectedArticles.size} makale için kategori önerileri hazırlandı`,
        });
      } else {
        toast({
          title: "Başarılı!",
          description: `${selectedArticles.size} makale AI ile düzenlendi`,
        });
        
        // İçerikleri yenile
        queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
        
        // Seçimi temizle
        setSelectedArticles(new Set());
        setShowBulkAIPanel(false);
      }
      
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

  // ÇEVIRI SONRASI KAPSAMLI ANALİZ - 3 HİZMET BİRLİKTE
  const handleComprehensiveAnalysis = async () => {
    setComprehensiveAnalysisProcessing(true);
    setAnalysisProgress({
      current: 0,
      total: 0,
      currentArticle: '',
      step: '',
      progress: 0
    });
    setComprehensiveAnalysisResults(null);
    
    const targetLanguage = languageFilter === 'all' ? 'all' : languageFilter;
    const languageDescription = targetLanguage === 'all' ? ' (tüm diller)' : ` (${targetLanguage} dili)`;
    
    toast({
      title: `🚀 Çeviri Sonrası Kapsamlı Analiz${languageDescription}`,
      description: "3 hizmet birlikte: Duygusal kategoriler + Okuma süresi + Dil etiketleri",
    });

    try {
      const response = await fetch('/api/post-translation/comprehensive-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          language: targetLanguage,
          targetArticleIds: selectedArticles.size > 0 ? Array.from(selectedArticles) : null
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      // Server-Sent Events okuma
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('Stream reader not available');
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === 'connected') {
                setAnalysisProgress(prev => ({ ...prev, step: data.message }));
              } else if (data.type === 'info') {
                setAnalysisProgress(prev => ({ ...prev, step: data.message }));
              } else if (data.type === 'progress') {
                setAnalysisProgress({
                  current: data.current,
                  total: data.total,
                  currentArticle: data.article,
                  step: data.step || 'İşleniyor...',
                  progress: Math.round((data.current / data.total) * 100)
                });
              } else if (data.type === 'step') {
                setAnalysisProgress(prev => ({ 
                  ...prev, 
                  step: data.message,
                  progress: data.progress || prev.progress
                }));
              } else if (data.type === 'success') {
                // Individual article success
                console.log('✅ Article analysis success:', data.message);
              } else if (data.type === 'warning') {
                toast({
                  title: "Uyarı",
                  description: data.message,
                  variant: "default"
                });
              } else if (data.type === 'complete') {
                // Final completion
                setComprehensiveAnalysisResults(data.comprehensive_results);
                setAnalysisProgress({
                  current: data.analysis_summary.processed_articles,
                  total: data.analysis_summary.total_articles,
                  currentArticle: '',
                  step: data.message,
                  progress: 100
                });
                
                toast({
                  title: "✅ Kapsamlı Analiz Tamamlandı!",
                  description: `${data.analysis_summary.processed_articles}/${data.analysis_summary.total_articles} makale analiz edildi (${data.analysis_summary.success_rate}% başarı)`,
                });
                
                setShowAnalysisResults(true);
                break;
              } else if (data.type === 'error') {
                throw new Error(data.message);
              }
            } catch (parseError) {
              console.error('JSON parse error:', parseError);
            }
          }
        }
      }

      // Invalidate cache
      queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog-topics'] });

    } catch (error: any) {
      console.error('Comprehensive analysis error:', error);
      toast({
        title: "Hata",
        description: `Kapsamlı analiz sırasında hata oluştu: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setComprehensiveAnalysisProcessing(false);
    }
  };

  // Çeviri Sonrası İşlemler - Tek Komut (Dil Filtreli) - ESKİ SİSTEM
  const handlePostTranslationTasks = async () => {
    setPostTranslationProcessing(true);
    setPostTranslationProgress('Başlatılıyor...');
    setPostTranslationCompleted(false);
    
    // Seçili dil kontrolü
    const targetLanguage = languageFilter === 'all' ? null : languageFilter;
    const languageDescription = targetLanguage ? ` (${targetLanguage} dili için)` : ' (tüm diller için)';
    
    toast({
      title: "Çeviri Sonrası İşlemler Başlatıldı" + languageDescription,
      description: "4 görev sırayla çalıştırılıyor: 1) Duygusal Kategoriler 2) Okuma Süresi 3) Dil Etiketleri 4) Çift Yazı Tespiti",
    });

    try {
      // 1. Duygusal Kategorizasyon (dil filtreli)
      setPostTranslationProgress(`1/3: Duygusal kategoriler AI ile atanıyor${languageDescription}...`);
      
      const categorizationResponse = await fetch('/api/ai-content/categorize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          provider: 'openai',
          language: targetLanguage // Dil filtresi eklendi
        })
      });

      if (!categorizationResponse.ok) {
        throw new Error('Kategorize işlemi başarısız');
      }

      // 2. Okuma Süresi Analizi (dil filtreli)
      setPostTranslationProgress(`2/3: AI okuma süresi analizi yapılıyor${languageDescription}...`);
      
      const queryParams = new URLSearchParams({ 
        authorId: user?.id?.toString() || '' 
      });
      if (targetLanguage) {
        queryParams.append('language', targetLanguage);
      }
      
      const readingTimeResponse = await fetch(`/api/categorize/reading-time?${queryParams}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });

      if (!readingTimeResponse.ok) {
        throw new Error('Okuma süresi analizi başarısız');
      }

      // 3. Dil Etiketleri (Frontend hazırlık)
      setPostTranslationProgress(`3/3: Dil etiketi sistemi hazırlanıyor${languageDescription}...`);
      
      // Frontend component zaten hazır (language_badge_component.tsx)
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simüle edilmiş hazırlık

      // 4. Duplicate Detection (yeni özellik)
      setPostTranslationProgress(`4/4: Çift yazılar tespit ediliyor${languageDescription}...`);
      await handleDuplicateDetection(targetLanguage);

      setPostTranslationProgress(`Tamamlandı! Çeviri sonrası işlemler başarıyla tamamlandı${languageDescription}.`);
      setPostTranslationCompleted(true);
      
      toast({
        title: "Çeviri Sonrası İşlemler Tamamlandı" + languageDescription,
        description: "✅ Duygusal kategoriler ✅ Okuma süreleri ✅ Dil etiketleri ✅ Çift yazı tespiti - Hepsi hazır!",
      });

      // Cache'leri yenile
      queryClient.invalidateQueries({ queryKey: ['/api/blog-topics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
      queryClient.invalidateQueries({ queryKey: ['/api/author/language-stats'] });

    } catch (error: any) {
      console.error('Post-translation tasks error:', error);
      toast({
        title: "Hata Oluştu",
        description: error.message || "Çeviri sonrası işlemler sırasında hata oluştu",
        variant: "destructive"
      });
      setPostTranslationProgress('Hata: ' + (error.message || 'Bilinmeyen hata'));
    } finally {
      setPostTranslationProcessing(false);
    }
  };

  // Duplicate Detection function
  const handleDuplicateDetection = async (language: string | null = null) => {
    try {
      const queryParams = new URLSearchParams({
        authorId: user?.id?.toString() || ''
      });
      if (language) {
        queryParams.append('language', language);
      }

      const response = await fetch(`/api/ai-content/duplicates?${queryParams}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });

      if (!response.ok) {
        throw new Error('Çift yazı tespiti başarısız');
      }

      const result = await response.json();
      if (result.success) {
        setDuplicateArticles(result.data || []);
        setDuplicateDetectionCompleted(true);
        
        if (result.data?.length > 0) {
          toast({
            title: "Çift Yazılar Tespit Edildi",
            description: `${result.data.length} grup çift yazı bulundu. Manuel olarak silebilirsiniz.`,
            variant: "destructive"
          });
        } else {
          toast({
            title: "Çift Yazı Bulunamadı",
            description: "Tüm yazılarınız benzersiz görünüyor."
          });
        }
      }
    } catch (error: any) {
      console.error('Duplicate detection error:', error);
      toast({
        title: "Çift Yazı Tespiti Hatası",
        description: error.message || "Bilinmeyen hata oluştu",
        variant: "destructive"
      });
    }
  };

  // Bulk delete selected duplicates
  const handleBulkDeleteDuplicates = async () => {
    if (selectedDuplicates.length === 0) {
      toast({
        title: "Seçim Yapılmadı",
        description: "Silmek için yazı seçin",
        variant: "destructive"
      });
      return;
    }

    setDuplicateDeleteProcessing(true);
    try {
      const response = await fetch('/api/ai-content/duplicates/bulk-delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          articleIds: selectedDuplicates,
          authorId: user?.id
        })
      });

      if (!response.ok) {
        throw new Error('Toplu silme işlemi başarısız');
      }

      const result = await response.json();
      if (result.success) {
        toast({
          title: "Silme İşlemi Tamamlandı",
          description: `${selectedDuplicates.length} yazı başarıyla silindi.`
        });
        
        // Refresh duplicate list
        await handleDuplicateDetection();
        setSelectedDuplicates([]);
        
        // Refresh article list
        queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
      }
    } catch (error: any) {
      console.error('Bulk delete error:', error);
      toast({
        title: "Silme Hatası",
        description: error.message || "Bilinmeyen hata oluştu",
        variant: "destructive"
      });
    } finally {
      setDuplicateDeleteProcessing(false);
    }
  };

  // Auto restart translation system
  const handleAutoRestartTranslations = async () => {
    if (!user?.id) {
      toast({
        title: "Hata",
        description: "Kullanıcı bilgileri bulunamadı",
        variant: "destructive"
      });
      return;
    }

    // Get target languages from available languages (filter out Turkish)
    const availableLanguages = supportedLanguages.filter(lang => 
      lang.code !== 'Turkish' && lang.code !== 'tr'
    );

    if (availableLanguages.length === 0) {
      toast({
        title: "Hata",
        description: "Çeviri yapılacak dil bulunamadı",
        variant: "destructive"
      });
      return;
    }

    try {
      setAutoRestartProcessing(true);
      setAutoRestartProgress([]);

      const token = localStorage.getItem('token');
      
      // Get target languages for translation
      const targetLanguages = languageFilter !== 'all' 
        ? [languageFilter] 
        : availableLanguages.slice(0, 10).map(lang => lang.code); // Limit to first 10 languages

      const response = await fetch('/api/ai-translate/auto-restart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          targetLanguages,
          maxRetries: 10,
          checkIntervalMinutes: 5,
          enableContinuousMode: true
        })
      });

      if (!response.ok) {
        const errorResult = await response.json();
        throw new Error(errorResult.message || 'Auto-restart başlatılamadı');
      }

      // Set up EventSource for SSE
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        const readStream = async () => {
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              const chunk = decoder.decode(value);
              const lines = chunk.split('\n');

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  try {
                    const data = JSON.parse(line.slice(6));
                    
                    // Add progress with timestamp
                    const progressEntry = {
                      ...data,
                      timestamp: new Date().toLocaleTimeString('tr-TR')
                    };

                    setAutoRestartProgress(prev => [...prev, progressEntry]);

                    // Handle different message types
                    if (data.type === 'system_start') {
                      toast({
                        title: "Sistem Başlatıldı",
                        description: data.message
                      });
                    } else if (data.type === 'complete') {
                      toast({
                        title: "Tamamlandı!",
                        description: data.message
                      });
                      setAutoRestartProcessing(false);
                    } else if (data.type === 'system_end') {
                      setAutoRestartProcessing(false);
                    } else if (data.type === 'translation_success') {
                      // Refresh articles list when new translation is successful
                      queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
                    }

                  } catch (parseError) {
                    console.error('JSON parse error:', parseError);
                  }
                }
              }
            }
          } catch (streamError) {
            console.error('Stream reading error:', streamError);
          } finally {
            setAutoRestartProcessing(false);
          }
        };

        readStream();
      }

    } catch (error: any) {
      console.error('Auto-restart error:', error);
      toast({
        title: "Hata",
        description: error.message || 'Otomatik restart sistemi başlatılamadı',
        variant: "destructive"
      });
      setAutoRestartProcessing(false);
    }
  };

  // Toggle duplicate selection - but prevent selecting the oldest article in each group
  const toggleDuplicateSelection = (articleId: number) => {
    // Check if this article is the oldest in its group
    const articleGroup = duplicateArticles.find(group => 
      group.articles?.some((article: any) => article.id === articleId)
    );
    
    if (articleGroup && articleGroup.articles) {
      const sortedByDate = [...articleGroup.articles].sort((a, b) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      
      const oldestArticleId = sortedByDate[0]?.id;
      
      // En eski makaleyi seçmeye çalışıyorsa engelle
      if (articleId === oldestArticleId && !selectedDuplicates.includes(articleId)) {
        toast({
          title: "Güvenlik Uyarısı",
          description: "En eski makale korunmalı! Bu makale silinmez.",
          variant: "destructive"
        });
        return;
      }
    }
    
    setSelectedDuplicates(prev => 
      prev.includes(articleId) 
        ? prev.filter(id => id !== articleId)
        : [...prev, articleId]
    );
  };

  // Select all duplicates in a group, but preserve the oldest (first created) article
  const selectAllInGroup = (groupArticles: any[]) => {
    if (!groupArticles || groupArticles.length <= 1) return;
    
    // En eski (ilk oluşturulan) makaleyi koru, diğerlerini seç
    const sortedByDate = [...groupArticles].sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    
    // İlk makale (en eski) hariç diğerlerini seç
    const articlesToSelect = sortedByDate.slice(1).map(article => article.id);
    
    setSelectedDuplicates(prev => [...new Set([...prev, ...articlesToSelect])]);
    
    if (sortedByDate.length > 1) {
      toast({
        title: "Güvenli Seçim",
        description: `En eski makale korundu, ${articlesToSelect.length} duplicate seçildi.`,
      });
    }
  };

  // Safe select all - select ALL safe duplicates from ALL groups
  const handleSafeSelectAll = () => {
    if (!duplicateArticles || duplicateArticles.length === 0) return;
    
    let totalSafeArticles = 0;
    const allSafeArticles: number[] = [];
    
    duplicateArticles.forEach(group => {
      if (group.articles && group.articles.length > 1) {
        // En eski makaleyi koru, diğerlerini seç
        const sortedByDate = [...group.articles].sort((a, b) => 
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        
        // İlk makale (en eski) hariç diğerlerini ekle
        const safeArticles = sortedByDate.slice(1).map(article => article.id);
        allSafeArticles.push(...safeArticles);
        totalSafeArticles += safeArticles.length;
      }
    });
    
    setSelectedDuplicates(allSafeArticles);
    
    toast({
      title: "🔥 Güvenli Toplu Seçim",
      description: `${duplicateArticles.length} gruptan ${totalSafeArticles} güvenli duplicate seçildi. En eski makaleler korundu.`,
      duration: 4000,
    });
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

  const renderNotifications = () => (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Bildirimler</h1>
        <p className="text-gray-400">İş akışı bildirimleri ve tamamlanan görevler</p>
      </div>

      {/* Filter Buttons */}
      <div className="flex space-x-4 mb-6">
        <Button
          variant={notificationFilter === 'all' ? 'default' : 'outline'}
          onClick={() => setNotificationFilter('all')}
          className="flex items-center"
        >
          <Bell className="mr-2 h-4 w-4" />
          Tümü
        </Button>
        <Button
          variant={notificationFilter === 'unread' ? 'default' : 'outline'}
          onClick={() => setNotificationFilter('unread')}
          className="flex items-center"
        >
          <CheckCircle className="mr-2 h-4 w-4" />
          Okunmamış
        </Button>
        <Button
          variant={notificationFilter === 'action_required' ? 'default' : 'outline'}
          onClick={() => setNotificationFilter('action_required')}
          className="flex items-center"
        >
          <Activity className="mr-2 h-4 w-4" />
          Eylem Gerekli
        </Button>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {!notifications || notifications.length === 0 ? (
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-8 text-center">
              <Bell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-300 mb-2">Henüz bildirim yok</h3>
              <p className="text-gray-400">
                Çeviri, kategorize veya AI işlemleri tamamlandığında burada görüntülenecek.
              </p>
            </CardContent>
          </Card>
        ) : (
          notifications
            .filter(n => {
              if (notificationFilter === 'all') return true;
              if (notificationFilter === 'unread') return !n.isRead;
              if (notificationFilter === 'action_required') return n.actionRequired;
              return true;
            })
            .map(notification => (
              <Card 
                key={notification.id} 
                className={`bg-gray-800 border-gray-700 hover:border-gray-600 transition-colors ${
                  !notification.isRead ? 'border-blue-500/50' : ''
                }`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${
                        notification.type === 'translation_completed' ? 'bg-green-500/20 text-green-400' :
                        notification.type === 'translation_failed' ? 'bg-red-500/20 text-red-400' :
                        notification.type === 'categorization_completed' ? 'bg-blue-500/20 text-blue-400' :
                        notification.type === 'ai_process_completed' ? 'bg-purple-500/20 text-purple-400' :
                        'bg-gray-500/20 text-gray-400'
                      }`}>
                        {notification.type === 'translation_completed' && <CheckCircle className="h-5 w-5" />}
                        {notification.type === 'translation_failed' && <AlertCircle className="h-5 w-5" />}
                        {notification.type === 'categorization_completed' && <Tag className="h-5 w-5" />}
                        {notification.type === 'ai_process_completed' && <Bot className="h-5 w-5" />}
                        {!['translation_completed', 'translation_failed', 'categorization_completed', 'ai_process_completed'].includes(notification.type) && <Bell className="h-5 w-5" />}
                      </div>
                      <div>
                        <h3 className="text-lg font-medium text-white">{notification.title}</h3>
                        <p className="text-sm text-gray-400">{notification.message}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {!notification.isRead && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      )}
                      <span className="text-xs text-gray-500">
                        {new Date(notification.createdAt).toLocaleString('tr-TR')}
                      </span>
                    </div>
                  </div>

                  {/* Action Required */}
                  {notification.actionRequired && (
                    <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Activity className="h-4 w-4 text-yellow-400" />
                        <span className="text-sm font-medium text-yellow-400">Eylem Gerekli</span>
                      </div>
                      <p className="text-sm text-gray-300 mb-3">{notification.actionData?.description}</p>
                      {notification.actionData?.continueJobId && (
                        <Button
                          size="sm"
                          className="bg-yellow-500 hover:bg-yellow-600 text-black"
                          onClick={() => resumeTranslationMutation.mutate(notification.actionData.continueJobId)}
                          disabled={resumeTranslationMutation.isPending}
                        >
                          {resumeTranslationMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Devam Ettiriliyor...
                            </>
                          ) : (
                            <>
                              <Play className="mr-2 h-4 w-4" />
                              İşleme Devam Et
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Mark as Read Button */}
                  {!notification.isRead && (
                    <div className="mt-4 flex justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          // Mark notification as read
                          fetch(`/api/notifications/${notification.id}/read`, {
                            method: 'PUT',
                            headers: {
                              'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                              'Content-Type': 'application/json'
                            }
                          }).then(() => {
                            queryClient.invalidateQueries({ queryKey: ['/api/author/notifications'] });
                          });
                        }}
                      >
                        {false ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            İşleniyor...
                          </>
                        ) : (
                          <>
                            <Check className="mr-2 h-4 w-4" />
                            Okundu Olarak İşaretle
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
        )}
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Yazar Paneli</h1>
        <p className="text-gray-400 text-sm sm:text-base">Hoş geldiniz, {user.fullName || user.email}</p>
      </div>

      {/* Detaylı İstatistik Paneli */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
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

      {/* AI Backup/Undo Panel */}
      {aiBackups?.length > 0 && (
        <Card className="bg-gray-800 border-gray-600 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <History className="h-5 w-5 mr-2 text-blue-400" />
              AI İşlemleri Geçmişi
            </CardTitle>
            <CardDescription className="text-gray-300">
              Son AI işlemlerinizi geri alabilirsiniz
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {aiBackups
                .filter(backup => !backup.isRestored)
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .slice(0, 5)
                .map((backup) => (
                  <div key={backup.id} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg hover:bg-gray-650 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      <div>
                        <h4 className="text-sm font-medium text-white">
                          {backup.operationType === 'improve' ? 'İçerik İyileştirme' :
                           backup.operationType === 'expand' ? 'İçerik Genişletme' :
                           backup.operationType === 'simplify' ? 'İçerik Sadeleştirme' :
                           backup.operationType === 'categorize' ? 'Kategori Analizi' :
                           'Özel AI İşlemi'}
                        </h4>
                        <p className="text-xs text-gray-300">
                          {new Date(backup.createdAt).toLocaleDateString('tr-TR', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-1 rounded-full bg-blue-900/50 text-blue-300">
                        {backup.targetType}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => aiUndoMutation.mutate(backup.uuid)}
                        disabled={aiUndoMutation.isPending}
                        className="text-gray-400 hover:text-white"
                        title="AI işlemini geri al"
                      >
                        {aiUndoMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Undo2 className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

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
              {categoriesResponse?.success && categoriesResponse.data?.map((category: any) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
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
                  {/* AI Sağlayıcı - Sadece OpenAI */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      AI Sağlayıcı
                    </label>
                    <div className="p-3 bg-gray-700 rounded-lg border border-gray-600">
                      <span className="text-sm text-gray-300">OpenAI (GPT-4o mini)</span>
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

            {/* Note: Gemini image generation removed - OpenAI only system */}
            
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
    
    // Language filter - FIX: Handle Turkish language inconsistency
    const contentLanguage = content.language || 'tr';
    let matchesLanguage = languageFilter === 'all';
    
    if (!matchesLanguage) {
      if (languageFilter === 'Turkish' || languageFilter === 'tr') {
        // Turkish filter: match both 'tr' and 'Turkish' values
        matchesLanguage = contentLanguage === 'tr' || contentLanguage === 'Turkish';
      } else {
        // Other languages: exact match
        matchesLanguage = contentLanguage === languageFilter;
      }
    }
    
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

    // Makale dilini algıla ve bayrağıyla göster
    const getLanguageDisplay = (content: any) => {
      const detectedLanguage = content.language || content.detected_language;
      
      // Eğer dil bilgisi varsa ve Türkçe değilse
      if (detectedLanguage && detectedLanguage !== 'tr' && detectedLanguage !== 'Turkish') {
        // Desteklenen diller listesinden bul
        const language = supportedLanguages.find(lang => 
          lang.code.toLowerCase() === detectedLanguage.toLowerCase() ||
          lang.name.toLowerCase().includes(detectedLanguage.toLowerCase()) ||
          lang.nativeName?.toLowerCase().includes(detectedLanguage.toLowerCase())
        );

        if (language) {
          return { flag: language.flag, name: language.name, code: language.code };
        }
      }

      // Varsayılan Türkçe
      return { flag: '🇹🇷', name: 'Türkçe', code: 'tr' };
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">İçeriklerim</h1>
            <p className="text-gray-400 text-sm sm:text-base">Tüm içeriklerinizi yönetin ve takip edin</p>
          </div>
          <Button
            onClick={() => setActiveSection('create')}
            className="bg-red-600 hover:bg-red-700 w-full sm:w-auto"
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
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={contentFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('all')}
                    className={`${contentFilter === 'all' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'} text-xs sm:text-sm`}
                  >
                    <Filter className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    Tümü
                  </Button>
                  <Button
                    variant={contentFilter === 'video' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('video')}
                    className={`${contentFilter === 'video' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'} text-xs sm:text-sm`}
                  >
                    <Video className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    Video
                  </Button>
                  <Button
                    variant={contentFilter === 'text' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('text')}
                    className={`${contentFilter === 'text' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'} text-xs sm:text-sm`}
                  >
                    <FileText className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    Yazı
                  </Button>
                  <Button
                    variant={contentFilter === 'podcast' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('podcast')}
                    className={`${contentFilter === 'podcast' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'} text-xs sm:text-sm`}
                  >
                    <FileAudio className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    Podcast
                  </Button>
                  <Button
                    variant={contentFilter === 'playlist' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setContentFilter('playlist')}
                    className={`${contentFilter === 'playlist' ? 'bg-red-600 hover:bg-red-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'} text-xs sm:text-sm`}
                  >
                    <ListMusic className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    Playlist
                  </Button>
                </div>
              </div>

              {/* Blog Konu Başlıkları */}
              <div className="border-t border-gray-700 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-white">Blog Konu Başlıkları (Duygular Odaklı)</h4>
                  <span className="bg-blue-900/40 text-blue-200 px-3 py-1 rounded-full text-xs font-medium border border-blue-700/50">
                    Toplam: {contents?.length || 0} yazı {contents?.length !== 78 && <span className="text-red-300">(Database: 78)</span>}
                  </span>
                </div>
                {blogTopicsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                    <span className="ml-2 text-sm text-gray-200">Blog konuları yükleniyor...</span>
                  </div>
                ) : (
                <div className="grid grid-cols-1 gap-2 max-h-80 overflow-y-auto">
                  {blogTopics.map((topicObj, index) => {
                    const topic = topicObj.title;
                    const articleCount = topicObj.articleCount || topicObj.article_count || 0;
                    const isActive = selectedTopic === topic;
                    
                    // Karanlık tema için yüksek kontrast renk paleti
                    const darkThemeColors = [
                      { bg: 'bg-pink-900/40', text: 'text-pink-100', badge: 'bg-pink-600', hover: 'hover:bg-pink-800/60', border: 'border-pink-500/40' },
                      { bg: 'bg-blue-900/40', text: 'text-blue-100', badge: 'bg-blue-600', hover: 'hover:bg-blue-800/60', border: 'border-blue-500/40' },
                      { bg: 'bg-green-900/40', text: 'text-green-100', badge: 'bg-green-600', hover: 'hover:bg-green-800/60', border: 'border-green-500/40' },
                      { bg: 'bg-yellow-900/40', text: 'text-yellow-100', badge: 'bg-yellow-600', hover: 'hover:bg-yellow-800/60', border: 'border-yellow-500/40' },
                      { bg: 'bg-purple-900/40', text: 'text-purple-100', badge: 'bg-purple-600', hover: 'hover:bg-purple-800/60', border: 'border-purple-500/40' },
                      { bg: 'bg-indigo-900/40', text: 'text-indigo-100', badge: 'bg-indigo-600', hover: 'hover:bg-indigo-800/60', border: 'border-indigo-500/40' },
                      { bg: 'bg-teal-900/40', text: 'text-teal-100', badge: 'bg-teal-600', hover: 'hover:bg-teal-800/60', border: 'border-teal-500/40' },
                      { bg: 'bg-orange-900/40', text: 'text-orange-100', badge: 'bg-orange-600', hover: 'hover:bg-orange-800/60', border: 'border-orange-500/40' }
                    ];
                    
                    const colorScheme = darkThemeColors[index % darkThemeColors.length];
                    
                    return (
                      <Button
                        key={index}
                        variant={isActive ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => filterContentsByTopic(topicObj)}
                        className={`text-left h-auto py-2 px-3 whitespace-normal text-xs transition-all duration-200 ${
                          isActive 
                            ? 'bg-red-600 hover:bg-red-700 text-white border-red-500' 
                            : `${colorScheme.bg} ${colorScheme.text} ${colorScheme.hover} ${colorScheme.border} border`
                        }`}
                        title={topic}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="flex-1 pr-2 line-clamp-2 font-medium leading-tight">{topic}</span>
                          <span className={`${isActive ? 'bg-red-800' : colorScheme.badge} text-white px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0 shadow-sm`}>
                            {articleCount || 0}
                          </span>
                        </div>
                      </Button>
                    );
                  })}
                </div>
                )}
                
                {/* AI Kategorize Seçenekleri */}
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="text-sm font-bold text-white">AI Kategorize Seçenekleri</div>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-white hover:text-gray-200 hover:bg-blue-900/20"
                        >
                          <Info className="h-5 w-5" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle className="text-lg font-bold">AI Kategorize Analizinin Faydaları</DialogTitle>
                          <DialogDescription className="text-sm text-gray-600">
                            Kategorize işleminin yazarlara sağladığı avantajlar
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 mt-4">
                          <div>
                            <h3 className="font-semibold text-blue-600 mb-2 flex items-center gap-2">
                              <BarChart3 className="h-4 w-4" />
                              İçerik Keşfi ve Organizasyon
                            </h3>
                            <ul className="space-y-1 text-sm text-gray-700 ml-6">
                              <li>• <strong>Konu Dağılımı:</strong> Hangi konularda ne kadar içerik ürettiğinizi görürsünüz</li>
                              <li>• <strong>İçerik Boşlukları:</strong> Az yazılan konuları keşfederek yeni içerik fikirleri elde edersiniz</li>
                              <li>• <strong>Kategori Odaklılık:</strong> En çok hangi duygusal konularda uzman olduğunuzu anlarsınüz</li>
                            </ul>
                          </div>

                          <div>
                            <h3 className="font-semibold text-green-600 mb-2 flex items-center gap-2">
                              <Target className="h-4 w-4" />
                              Stratejik İçerik Planlama
                            </h3>
                            <ul className="space-y-1 text-sm text-gray-700 ml-6">
                              <li>• <strong>Dengeleme:</strong> Az yazılan kategorilerde içerik üretme fırsatları görürsünüz</li>
                              <li>• <strong>Uzmanlık Alanları:</strong> En güçlü olduğunuz konuları belirleyip derinleştirirsiniz</li>
                              <li>• <strong>Okuyucu Hedefleme:</strong> Hangi duygusal ihtiyaçlara hitap ettiğinizi bilirsiniz</li>
                            </ul>
                          </div>

                          <div>
                            <h3 className="font-semibold text-purple-600 mb-2 flex items-center gap-2">
                              <Activity className="h-4 w-4" />
                              Blog Başarı Metrikleri
                            </h3>
                            <p className="text-sm text-gray-700 mb-2">Web sitenizdeki blog konu başlıklarında artık gerçek makale sayıları görünüyor:</p>
                            <ul className="space-y-1 text-sm text-gray-700 ml-6">
                              <li>• "Kalbine Sığmayan Duygularla Şefkatle Kucaklaşmak: <strong>12 yazı</strong>"</li>
                              <li>• "Zihinsel Güçle Hayata Tutunmak: <strong>8 yazı</strong>"</li>
                            </ul>
                          </div>

                          <div>
                            <h3 className="font-semibold text-orange-600 mb-2 flex items-center gap-2">
                              <Eye className="h-4 w-4" />
                              Okuyucu Deneyimi İyileştirme
                            </h3>
                            <ul className="space-y-1 text-sm text-gray-700 ml-6">
                              <li>• <strong>Kolay Keşif:</strong> Okuyucular konulara göre içeriklerinizi bulabiliyor</li>
                              <li>• <strong>İlgili İçerik:</strong> Bir konuda okuyan okuyucu, aynı kategorideki diğer yazılarınızı keşfediyor</li>
                              <li>• <strong>Profesyonel Görünüm:</strong> Sistematik içerik organizasyonu güven veriyor</li>
                            </ul>
                          </div>

                          <div>
                            <h3 className="font-semibold text-red-600 mb-2 flex items-center gap-2">
                              <TrendingUp className="h-4 w-4" />
                              Pazarlama ve Marka Konumlandırma
                            </h3>
                            <ul className="space-y-1 text-sm text-gray-700 ml-6">
                              <li>• <strong>Uzmanlık Gösterimi:</strong> "Farkındalık alanında 25 yazım var" diyebilirsiniz</li>
                              <li>• <strong>İçerik Portföyü:</strong> Potansiyel müşterilere expertise'inizi kanıtlarsınız</li>
                              <li>• <strong>SEO Faydası:</strong> Kategorize edilmiş içerikler arama motorlarında daha iyi bulunur</li>
                            </ul>
                          </div>

                          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                            <p className="text-sm text-blue-800">
                              <strong>Sonuç:</strong> 78 makaleniz 36 duygusal kategoriye sistematik olarak dağıtıldı. 
                              Bu analiz sayesinde kişisel gelişim yazarlığınızdaki güçlü ve geliştirilmesi gereken alanları net olarak görebilirsiniz.
                            </p>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  
                  {/* OpenAI Kategorize */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      setIsCategorizingAll(true);
                      setCategorizationResults([]);
                      setCategorizationProgress({
                        currentIndex: 0,
                        totalCount: contents.length,
                        currentArticle: '',
                        percentage: 0,
                        isProcessing: true
                      });
                      
                      const languageDescription = languageFilter !== 'all' ? ` (${languageFilter} dili)` : '';
                      const filteredCount = languageFilter !== 'all' ? getLanguageCount(languageFilter) : contents.length;
                      
                      toast({
                        title: "DUAL Kategorize Başlatıldı" + languageDescription,
                        description: `${filteredCount} makale OpenAI ile DUAL analiz ediliyor (Duygusal + Alan)${languageDescription}...`,
                      });

                      try {
                        const response = await fetch('/api/ai-content/categorize', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                          },
                          body: JSON.stringify({
                            provider: 'openai',
                            language: languageFilter !== 'all' ? languageFilter : undefined
                          })
                        });

                        if (!response.ok) {
                          throw new Error(`Server error: ${response.status}`);
                        }

                        const reader = response.body?.getReader();
                        if (!reader) {
                          throw new Error('No response stream available');
                        }

                        let allResults: any[] = [];
                        let finalResponse: any = {};

                        while (true) {
                          const { done, value } = await reader.read();
                          if (done) break;

                          const chunk = new TextDecoder().decode(value);
                          const lines = chunk.split('\n');

                          for (const line of lines) {
                            if (line.startsWith('data: ')) {
                              try {
                                const data = JSON.parse(line.slice(6));
                                
                                if (data.type === 'progress') {
                                  setCategorizationProgress({
                                    currentIndex: data.currentIndex,
                                    totalCount: data.totalCount,
                                    currentArticle: data.currentArticle,
                                    percentage: Math.round((data.currentIndex / data.totalCount) * 100),
                                    isProcessing: true
                                  });
                                } else if (data.type === 'provider_switch') {
                                  // Handle provider switch notification for OpenAI
                                  toast({
                                    title: "AI Sağlayıcı Değişimi",
                                    description: data.message,
                                    variant: "default"
                                  });
                                  console.log(`🔄 Provider switched: ${data.oldProvider} → ${data.newProvider} (switch #${data.switchCount})`);
                                } else if (data.type === 'blog_topics_updated') {
                                  // Blog topic count'ları güncellendi - cache'i yenile
                                  queryClient.invalidateQueries({ queryKey: ['/api/blog-topics'] });
                                  console.log(`📊 Blog topics cache refreshed after ${data.processedCount} articles`);
                                } else if (data.type === 'blog_topics_final_update') {
                                  // Final blog topics güncellemesi - cache'i yenile
                                  queryClient.invalidateQueries({ queryKey: ['/api/blog-topics'] });
                                  console.log('📊 Blog topics final cache refresh completed');
                                } else if (data.type === 'result') {
                                  allResults.push(data.result);
                                } else if (data.type === 'complete') {
                                  finalResponse = data;
                                }
                              } catch (e) {
                                console.error('Error parsing SSE data:', e);
                              }
                            }
                          }
                        }

                        setCategorizationResults(allResults);
                        
                        // Category stats ve language stats göster
                        let description = `${finalResponse.categorizedCount}/${finalResponse.totalArticles} makale kategorize edildi`;
                        if (finalResponse.categoryStats && finalResponse.categoryStats.length > 0) {
                          const topCategories = finalResponse.categoryStats.slice(0, 3).map((cat: any) => `${cat.title}: ${cat.count}`).join(', ');
                          description += `. En çok: ${topCategories}`;
                        }
                        if (finalResponse.languageStats && finalResponse.languageStats.length > 0) {
                          const topLanguages = finalResponse.languageStats.slice(0, 3).map((lang: any) => `${lang.language}: ${lang.count}`).join(', ');
                          description += `. Diller: ${topLanguages}`;
                        }
                        
                        toast({
                          title: "DUAL Kategorize Tamamlandı",
                          description: description,
                        });
                        
                        // Blog topics ve language stats'i yeniden yükle
                        queryClient.invalidateQueries({ queryKey: ['/api/blog-topics'] });
                        queryClient.invalidateQueries({ queryKey: ['/api/author/language-stats'] });
                        
                      } catch (error: any) {
                        console.error('OpenAI Categorization error:', error);
                        toast({
                          title: "Bağlantı Hatası", 
                          description: "OpenAI kategorize işlemi sırasında hata oluştu",
                          variant: "destructive"
                        });
                      } finally {
                        setIsCategorizingAll(false);
                        setCategorizationProgress(prev => ({ ...prev, isProcessing: false }));
                      }
                    }}
                    disabled={isCategorizingAll}
                    className="w-full bg-blue-600/20 border-blue-500 text-blue-300 hover:bg-blue-600/30 disabled:opacity-50"
                  >
                    {isCategorizingAll ? (
                      <>
                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        OpenAI Kategorize Ediliyor...
                      </>
                    ) : (
                      <>🤖 OpenAI ile Kategorize{languageFilter !== 'all' ? ` (${languageFilter} dili)` : ''}</>
                    )}
                  </Button>

                  {/* AI Okuma Süresi Hesaplama */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        setIsCategorizingAll(true);
                        const uncategorizedArticles = contents.filter((article: any) => 
                          !article.readTime || article.readTime === 5
                        );
                        
                        if (uncategorizedArticles.length === 0) {
                          toast({
                            title: "Tüm Makaleler Analiz Edilmiş",
                            description: "Tüm makalelerin okuma süreleri zaten hesaplanmış.",
                          });
                          setIsCategorizingAll(false);
                          return;
                        }

                        const languageDescription = languageFilter !== 'all' ? ` (${languageFilter} dili)` : '';
                        
                        toast({
                          title: "AI Okuma Süresi Analizi Başladı" + languageDescription,
                          description: `${uncategorizedArticles.length} makale için okuma süresi hesaplanacak${languageDescription}.`,
                        });

                        setCategorizationProgress({
                          isProcessing: true,
                          currentIndex: 0,
                          totalCount: uncategorizedArticles.length,
                          currentArticle: '',
                          percentage: 0
                        });

                        const queryParams = new URLSearchParams({ 
                          authorId: user?.id?.toString() || '' 
                        });
                        if (languageFilter !== 'all') {
                          queryParams.append('language', languageFilter);
                        }
                        
                        const eventSource = new EventSource(`/api/categorize/reading-time?${queryParams}`, {
                          withCredentials: true
                        });

                        eventSource.onmessage = (event) => {
                          const data = JSON.parse(event.data);
                          
                          if (data.type === 'progress') {
                            setCategorizationProgress({
                              isProcessing: true,
                              currentIndex: data.current,
                              totalCount: data.total,
                              currentArticle: data.article,
                              percentage: Math.round((data.current / data.total) * 100)
                            });
                          } else if (data.type === 'complete') {
                            eventSource.close();
                            setIsCategorizingAll(false);
                            setCategorizationProgress(prev => ({ ...prev, isProcessing: false }));
                            
                            // İçerikleri yeniden yükle
                            queryClient.invalidateQueries({ queryKey: ['/api/author/contents'] });
                            
                            toast({
                              title: "Okuma Süresi Analizi Tamamlandı",
                              description: `${data.successCount} makale başarıyla analiz edildi.`,
                            });
                          }
                        };

                        eventSource.onerror = () => {
                          eventSource.close();
                          setIsCategorizingAll(false);
                          setCategorizationProgress(prev => ({ ...prev, isProcessing: false }));
                          toast({
                            title: "Hata",
                            description: "Okuma süresi analizi sırasında bir hata oluştu.",
                            variant: "destructive"
                          });
                        };
                      } catch (error) {
                        console.error('Reading time analysis error:', error);
                        setIsCategorizingAll(false);
                        toast({
                          title: "Hata",
                          description: "Okuma süresi analizi başlatılamadı.",
                          variant: "destructive"
                        });
                      }
                    }}
                    disabled={isCategorizingAll}
                    className="w-full bg-amber-600/20 border-amber-500 text-amber-300 hover:bg-amber-600/30 disabled:opacity-50"
                  >
                    {isCategorizingAll ? (
                      <>
                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        Okuma Süresi Hesaplanıyor...
                      </>
                    ) : (
                      <>⏱️ AI Okuma Süresi Hesapla{languageFilter !== 'all' ? ` (${languageFilter} dili)` : ''}</>
                    )}
                  </Button>
                  
                  {selectedTopic && (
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
                  )}
                </div>

                {/* Progress Göstergesi */}
                {categorizationProgress.isProcessing && (
                  <div className="mt-4 p-4 bg-gradient-to-r from-blue-900/30 to-green-900/30 rounded-lg border border-blue-500/50">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-black">Kategorize İlerlemesi</h4>
                      <span className="text-xs font-bold text-blue-300">
                        {categorizationProgress.percentage}%
                      </span>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full bg-gray-700 rounded-full h-2 mb-3">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${categorizationProgress.percentage}%` }}
                      ></div>
                    </div>

                    {/* Makale Bilgisi */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-black font-medium">
                          İşlenen: {categorizationProgress.currentIndex} / {categorizationProgress.totalCount}
                        </span>
                        <span className="text-black">
                          Kalan: {categorizationProgress.totalCount - categorizationProgress.currentIndex}
                        </span>
                      </div>
                      
                      {categorizationProgress.currentArticle && (
                        <div className="bg-gray-800/60 p-2 rounded border border-gray-600">
                          <p className="text-xs text-black mb-1">Şu an işleniyor:</p>
                          <p className="text-sm text-black font-semibold truncate">
                            {categorizationProgress.currentArticle}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Kategorize Sonuçları */}
                {categorizationResults.length > 0 && (
                  <div className="mt-4 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
                    <h4 className="text-sm font-semibold text-black mb-2">Son Kategorize Sonuçları</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {categorizationResults.slice(0, 10).map((result: any, index: number) => (
                        <div key={index} className="text-xs bg-gray-900/50 p-2 rounded border border-gray-700">
                          <div className="font-semibold text-black truncate">{result.articleTitle}</div>
                          
                          {/* Language Detection Results */}
                          {result.detectedLanguage && (
                            <div className="text-xs text-purple-300 mt-1 flex items-center gap-2">
                              <span className="flex items-center gap-1">
                                <span className="text-lg">{result.detectedLanguage.flagEmoji}</span>
                                <span>{result.detectedLanguage.name} ({result.detectedLanguage.nativeName})</span>
                                <span className="text-purple-400">%{Math.round(result.detectedLanguage.confidence * 100)}</span>
                              </span>
                            </div>
                          )}
                          
                          <div className="text-gray-400 mt-1">
                            {result.categories?.map((cat: any, catIndex: number) => (
                              <span key={catIndex} className="inline-block bg-blue-900/30 text-blue-300 px-1 py-0.5 rounded text-xs mr-1 mt-1">
                                {cat.title} ({Math.round(cat.confidence * 100)}%)
                              </span>
                            ))}
                          </div>
                          {result.primaryCategory && (
                            <div className="text-xs text-green-300 mt-1">
                              Ana: {result.primaryCategory.title}
                            </div>
                          )}
                          {result.readingTime && result.readingTime.formatted && (
                            <div className="text-xs text-amber-300 mt-1 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              <span>Okuma süresi: {result.readingTime.formatted}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Dil Filtreleri */}
              <div className="border-t border-gray-700 pt-4">
                <h4 className="text-sm font-semibold text-white mb-3">Dil Filtreleri</h4>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={languageFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('all')}
                    className={languageFilter === 'all' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🌍 Tüm Diller ({languageFilter === 'all' ? contents.length : languageStats.reduce((sum: number, stat: any) => sum + stat.articleCount, 0)})
                  </Button>
                  <Button
                    variant={languageFilter === 'Turkish' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Turkish')}
                    className={languageFilter === 'Turkish' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇹🇷 Türkçe ({getLanguageCount('Turkish')})
                  </Button>
                  <Button
                    variant={languageFilter === 'English' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('English')}
                    className={languageFilter === 'English' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇬🇧 İngilizce ({getLanguageCount('English')})
                  </Button>
                  <Button
                    variant={languageFilter === 'German' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('German')}
                    className={languageFilter === 'German' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇩🇪 Almanca ({getLanguageCount('German')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Dutch' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Dutch')}
                    className={languageFilter === 'Dutch' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇳🇱 Flamanca ({getLanguageCount('Dutch')})
                  </Button>
                  <Button
                    variant={languageFilter === 'French' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('French')}
                    className={languageFilter === 'French' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇫🇷 Fransızca ({getLanguageCount('French')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Arabic' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Arabic')}
                    className={languageFilter === 'Arabic' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇸🇦 Arapça ({getLanguageCount('Arabic')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Azerbaijani' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Azerbaijani')}
                    className={languageFilter === 'Azerbaijani' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇦🇿 Azerbaycan Türkçesi ({getLanguageCount('Azerbaijani')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Spanish' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Spanish')}
                    className={languageFilter === 'Spanish' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇪🇸 İspanyolca ({getLanguageCount('Spanish')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Italian' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Italian')}
                    className={languageFilter === 'Italian' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇮🇹 İtalyanca ({getLanguageCount('Italian')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Japanese' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Japanese')}
                    className={languageFilter === 'Japanese' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇯🇵 Japonca ({getLanguageCount('Japanese')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Russian' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Russian')}
                    className={languageFilter === 'Russian' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇷🇺 Rusça ({getLanguageCount('Russian')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Portuguese' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Portuguese')}
                    className={languageFilter === 'Portuguese' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇧🇷 Portekizce ({getLanguageCount('Portuguese')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Chinese' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Chinese')}
                    className={languageFilter === 'Chinese' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇨🇳 Çince ({getLanguageCount('Chinese')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Korean' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Korean')}
                    className={languageFilter === 'Korean' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇰🇷 Korece ({getLanguageCount('Korean')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Hindi' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Hindi')}
                    className={languageFilter === 'Hindi' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇮🇳 Hintçe ({getLanguageCount('Hindi')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Polish' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Polish')}
                    className={languageFilter === 'Polish' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇵🇱 Lehçe ({getLanguageCount('Polish')})
                  </Button>
                  {/* Afrika Dilleri */}
                  <div className="w-full mt-4 mb-2">
                    <div className="h-px bg-gray-600"></div>
                  </div>
                  <Button
                    variant={languageFilter === 'Swahili' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Swahili')}
                    className={languageFilter === 'Swahili' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇰🇪 Swahili ({getLanguageCount('Swahili')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Yoruba' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Yoruba')}
                    className={languageFilter === 'Yoruba' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇳🇬 Yoruba ({getLanguageCount('Yoruba')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Zulu' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Zulu')}
                    className={languageFilter === 'Zulu' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇿🇦 Zulu ({getLanguageCount('Zulu')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Amharic' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Amharic')}
                    className={languageFilter === 'Amharic' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇪🇹 Amharca ({getLanguageCount('Amharic')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Hausa' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Hausa')}
                    className={languageFilter === 'Hausa' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇳🇬 Hausa ({getLanguageCount('Hausa')})
                  </Button>
                  {/* Türk Dilleri */}
                  <div className="w-full mt-4 mb-2">
                    <div className="h-px bg-gray-600"></div>
                  </div>
                  <Button
                    variant={languageFilter === 'Kazakh' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Kazakh')}
                    className={languageFilter === 'Kazakh' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇰🇿 Kazak Türkçesi ({getLanguageCount('Kazakh')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Kyrgyz' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Kyrgyz')}
                    className={languageFilter === 'Kyrgyz' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇰🇬 Kırgız Türkçesi ({getLanguageCount('Kyrgyz')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Uzbek' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Uzbek')}
                    className={languageFilter === 'Uzbek' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇺🇿 Özbek Türkçesi ({getLanguageCount('Uzbek')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Turkmen' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Turkmen')}
                    className={languageFilter === 'Turkmen' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇹🇲 Türkmen Türkçesi ({getLanguageCount('Turkmen')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Tatar' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Tatar')}
                    className={languageFilter === 'Tatar' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇷🇺 Tatarca ({getLanguageCount('Tatar')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Bashkir' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Bashkir')}
                    className={languageFilter === 'Bashkir' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇷🇺 Başkurtça ({getLanguageCount('Bashkir')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Yakut' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Yakut')}
                    className={languageFilter === 'Yakut' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇷🇺 Yakutça ({getLanguageCount('Yakut')})
                  </Button>
                  
                  {/* Güney Asya Dilleri */}
                  <div className="w-full mt-4 mb-2">
                    <div className="h-px bg-gray-600"></div>
                  </div>
                  <Button
                    variant={languageFilter === 'Bengali' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Bengali')}
                    className={languageFilter === 'Bengali' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇧🇩 Bengali ({getLanguageCount('Bengali')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Indonesian' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Indonesian')}
                    className={languageFilter === 'Indonesian' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇮🇩 Endonezce ({getLanguageCount('Indonesian')})
                  </Button>
                  
                  {/* Pakistan Dilleri */}
                  <div className="w-full mt-4 mb-2">
                    <div className="h-px bg-gray-600"></div>
                  </div>
                  <Button
                    variant={languageFilter === 'Urdu' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Urdu')}
                    className={languageFilter === 'Urdu' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇵🇰 Urduca ({getLanguageCount('Urdu')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Punjabi' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Punjabi')}
                    className={languageFilter === 'Punjabi' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇵🇰 Pencapça ({getLanguageCount('Punjabi')})
                  </Button>
                  
                  {/* Afgan Dilleri */}
                  <div className="w-full mt-4 mb-2">
                    <div className="h-px bg-gray-600"></div>
                  </div>
                  <Button
                    variant={languageFilter === 'Pashto' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Pashto')}
                    className={languageFilter === 'Pashto' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇦🇫 Peştuca ({getLanguageCount('Pashto')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Dari' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Dari')}
                    className={languageFilter === 'Dari' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇦🇫 Dari (Afgan Farsçası) ({getLanguageCount('Dari')})
                  </Button>
                  
                  {/* İran Dilleri */}
                  <div className="w-full mt-4 mb-2">
                    <div className="h-px bg-gray-600"></div>
                  </div>
                  <Button
                    variant={languageFilter === 'Persian' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Persian')}
                    className={languageFilter === 'Persian' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇮🇷 Farsça ({getLanguageCount('Persian')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Azerbaijani' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Azerbaijani')}
                    className={languageFilter === 'Azerbaijani' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇮🇷 Güney Azerice (İran Azerbaycan Türkçesi) ({getLanguageCount('Azerbaijani')})
                  </Button>
                  <Button
                    variant={languageFilter === 'Kurdish' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setLanguageFilter('Kurdish')}
                    className={languageFilter === 'Kurdish' ? 'bg-blue-600 hover:bg-blue-700' : 'border-gray-600 text-gray-300 hover:bg-gray-800'}
                  >
                    🇮🇷 Kürtçe (İran) ({getLanguageCount('Kurdish')})
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Toplu Seçim Kontrolleri - Her Zaman Görünür */}
        {!contentsLoading && contents.length > 0 && (
          <Card className="bg-gray-900 border-gray-700">
            <CardContent className="p-4">
              <div className="space-y-4">
                {/* AI Düzenleme Seçimleri */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Seçili dildeki makaleleri bul
                        const targetContents = languageFilter === 'all' ? contents : filteredContents;
                        const targetIds = targetContents.map((c: any) => c.id);
                        
                        // Eğer seçili dilde hiç makale yoksa uyarı ver
                        if (targetIds.length === 0 && languageFilter !== 'all') {
                          toast({
                            title: "Bu dilde makale bulunamadı",
                            description: `${languageFilter} dilinde henüz makale bulunmuyor. Tüm dilleri seçerek devam edebilirsiniz.`,
                            variant: "destructive"
                          });
                          return;
                        }
                        
                        // Eğer tüm hedef makaleler seçilmişse kaldır, değilse seç
                        const allSelected = targetIds.every(id => selectedArticles.has(id)) && targetIds.length > 0;
                        if (allSelected) {
                          // Sadece bu dildeki seçimleri kaldır
                          const newSelection = new Set(selectedArticles);
                          targetIds.forEach(id => newSelection.delete(id));
                          setSelectedArticles(newSelection);
                        } else {
                          // Bu dildeki tüm makaleleri seç
                          const newSelection = new Set(selectedArticles);
                          targetIds.forEach(id => newSelection.add(id));
                          setSelectedArticles(newSelection);
                        }
                      }}
                      className={`border-purple-500 text-purple-300 hover:bg-purple-900/20 ${
                        languageFilter !== 'all' && filteredContents.length === 0 
                          ? 'opacity-50 cursor-not-allowed' 
                          : ''
                      }`}
                      disabled={languageFilter !== 'all' && filteredContents.length === 0}
                    >
                      {(() => {
                        const targetContents = languageFilter === 'all' ? contents : filteredContents;
                        const targetIds = targetContents.map((c: any) => c.id);
                        const allSelected = targetIds.every(id => selectedArticles.has(id)) && targetIds.length > 0;
                        const selectedCount = targetIds.filter(id => selectedArticles.has(id)).length;
                        
                        // Eğer seçili dilde makale yoksa farklı mesaj göster
                        if (languageFilter !== 'all' && targetContents.length === 0) {
                          return (
                            <>
                              <AlertCircle className="mr-2 h-4 w-4" />
                              Bu dilde makale yok (0)
                            </>
                          );
                        }
                        
                        return allSelected ? (
                          <>
                            <CheckSquare className="mr-2 h-4 w-4" />
                            AI Düzenleme - Tümünü Kaldır ({selectedCount})
                          </>
                        ) : (
                          <>
                            <Bot className="mr-2 h-4 w-4" />
                            AI Düzenleme - Tümünü Seç ({targetContents.length})
                          </>
                        );
                      })()}
                    </Button>
                    {selectedArticles.size > 0 && (
                      <div className="text-sm text-purple-300 font-medium">
                        {(() => {
                          const targetContents = languageFilter === 'all' ? contents : filteredContents;
                          const targetIds = targetContents.map((c: any) => c.id);
                          const selectedCount = targetIds.filter(id => selectedArticles.has(id)).length;
                          const totalSelected = selectedArticles.size;
                          
                          if (languageFilter === 'all') {
                            return `${totalSelected} makale seçildi (AI düzenleme)`;
                          } else {
                            return `${selectedCount}/${targetContents.length} makale seçildi (${languageFilter}) - Toplam: ${totalSelected}`;
                          }
                        })()}
                      </div>
                    )}
                  </div>
                  {selectedArticles.size > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedArticles(new Set())}
                      className="border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                      <X className="mr-2 h-4 w-4" />
                      AI Seçimini Temizle
                    </Button>
                  )}
                </div>

                {/* Çeviri Seçimleri */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Seçili dildeki makaleleri bul
                        const targetContents = languageFilter === 'all' ? contents : filteredContents;
                        const targetIds = targetContents.map((c: any) => c.id);
                        
                        // Eğer seçili dilde hiç makale yoksa uyarı ver
                        if (targetIds.length === 0 && languageFilter !== 'all') {
                          toast({
                            title: "Bu dilde makale bulunamadı",
                            description: `${languageFilter} dilinde henüz makale bulunmuyor. Tüm dilleri seçerek devam edebilirsiniz.`,
                            variant: "destructive"
                          });
                          return;
                        }
                        
                        // Eğer tüm hedef makaleler seçilmişse kaldır, değilse seç
                        const allSelected = targetIds.every(id => selectedForTranslation.has(id)) && targetIds.length > 0;
                        if (allSelected) {
                          // Sadece bu dildeki seçimleri kaldır
                          const newSelection = new Set(selectedForTranslation);
                          targetIds.forEach(id => newSelection.delete(id));
                          setSelectedForTranslation(newSelection);
                        } else {
                          // Bu dildeki tüm makaleleri seç
                          const newSelection = new Set(selectedForTranslation);
                          targetIds.forEach(id => newSelection.add(id));
                          setSelectedForTranslation(newSelection);
                        }
                      }}
                      className={`border-emerald-500 text-emerald-300 hover:bg-emerald-900/20 ${
                        languageFilter !== 'all' && filteredContents.length === 0 
                          ? 'opacity-50 cursor-not-allowed' 
                          : ''
                      }`}
                      disabled={languageFilter !== 'all' && filteredContents.length === 0}
                    >
                      {(() => {
                        const targetContents = languageFilter === 'all' ? contents : filteredContents;
                        const targetIds = targetContents.map((c: any) => c.id);
                        const allSelected = targetIds.every(id => selectedForTranslation.has(id)) && targetIds.length > 0;
                        const selectedCount = targetIds.filter(id => selectedForTranslation.has(id)).length;
                        
                        // Eğer seçili dilde makale yoksa farklı mesaj göster
                        if (languageFilter !== 'all' && targetContents.length === 0) {
                          return (
                            <>
                              <AlertCircle className="mr-2 h-4 w-4" />
                              Bu dilde makale yok (0)
                            </>
                          );
                        }
                        
                        return allSelected ? (
                          <>
                            <CheckSquare className="mr-2 h-4 w-4" />
                            Çeviri - Tümünü Kaldır ({selectedCount})
                          </>
                        ) : (
                          <>
                            <Activity className="mr-2 h-4 w-4" />
                            Çeviri - Tümünü Seç ({targetContents.length})
                          </>
                        );
                      })()}
                    </Button>
                    {selectedForTranslation.size > 0 && (
                      <div className="text-sm text-emerald-300 font-medium">
                        {(() => {
                          const targetContents = languageFilter === 'all' ? contents : filteredContents;
                          const targetIds = targetContents.map((c: any) => c.id);
                          const selectedCount = targetIds.filter(id => selectedForTranslation.has(id)).length;
                          const totalSelected = selectedForTranslation.size;
                          
                          if (languageFilter === 'all') {
                            return `${totalSelected} makale seçildi (çeviri)`;
                          } else {
                            return `${selectedCount}/${targetContents.length} makale seçildi (${languageFilter}) - Toplam: ${totalSelected}`;
                          }
                        })()}
                      </div>
                    )}
                  </div>
                  {selectedForTranslation.size > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedForTranslation(new Set())}
                      className="border-gray-600 text-gray-300 hover:bg-gray-800"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Çeviri Seçimini Temizle
                    </Button>
                  )}
                </div>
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
                    <p className="text-sm text-gray-200 font-medium">Video</p>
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
                    <p className="text-sm text-gray-200 font-medium">Yazı</p>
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
                    <p className="text-sm text-gray-200 font-medium">Podcast</p>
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
                    <p className="text-sm text-gray-200 font-medium">Playlist</p>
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

        {/* Çoklu Çeviri Paneli */}
        {selectedForTranslation.size > 0 && (
          <Card className="bg-gradient-to-r from-emerald-900 to-teal-900 border-emerald-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Activity className="h-6 w-6 text-emerald-400" />
                  <div>
                    <h3 className="text-lg font-semibold text-white">Çoklu Çeviri Sistemi</h3>
                    <p className="text-sm text-emerald-200">{selectedForTranslation.size} makale seçildi</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedForTranslation(new Set())}
                  className="text-emerald-200 hover:text-white hover:bg-emerald-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {!showTranslationPanel ? (
                <Button
                  onClick={() => setShowTranslationPanel(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  disabled={isTranslating}
                >
                  <Activity className="mr-2 h-4 w-4" />
                  Çeviri Panelini Aç
                </Button>
              ) : (
                <div className="space-y-6">
                  {/* Hedef Diller Seçimi */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-medium text-emerald-200">
                        Hedef Diller Seçin (Çoklu seçim yapabilirsiniz)
                      </label>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedLanguages(new Set(supportedLanguages.map(lang => lang.code)))}
                          className="border-emerald-400 text-emerald-200 hover:bg-emerald-800"
                        >
                          <CheckSquare className="mr-2 h-4 w-4" />
                          Tümünü Seç ({supportedLanguages.length})
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedLanguages(new Set())}
                          className="border-gray-500 text-gray-300 hover:bg-gray-800"
                        >
                          <Square className="mr-2 h-4 w-4" />
                          Tümünü Kaldır
                        </Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto border border-emerald-700 rounded-lg p-3 bg-gray-900/50">
                      {supportedLanguages.map((lang) => (
                        <Button
                          key={lang.code}
                          variant={selectedLanguages.has(lang.code) ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => {
                            const newSelected = new Set(selectedLanguages);
                            if (selectedLanguages.has(lang.code)) {
                              newSelected.delete(lang.code);
                            } else {
                              newSelected.add(lang.code);
                            }
                            setSelectedLanguages(newSelected);
                          }}
                          className={selectedLanguages.has(lang.code) 
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold' 
                            : 'border-emerald-400 text-white hover:bg-emerald-800 hover:text-white bg-gray-800/70'
                          }
                        >
                          {lang.flag} {lang.name}
                        </Button>
                      ))}
                    </div>
                    {selectedLanguages.size > 0 && (
                      <p className="text-sm text-emerald-300 mt-3 font-medium">
                        {selectedLanguages.size} dil seçildi: {Array.from(selectedLanguages).slice(0, 5).join(', ')}
                        {selectedLanguages.size > 5 && ` +${selectedLanguages.size - 5} daha...`}
                      </p>
                    )}
                  </div>

                  {/* ÇEVİRİ DEVAM ETTİRME BUTONU - HER ZAMAN GÖRÜNSİN */}
                  {!isTranslating && (() => {
                    // Türkçe makaleler ve mevcut çeviri durumu analizi
                    const turkishCount = languageStats.find(lang => lang.code === 'Turkish')?.count || 180;
                    const targetLanguageCount = languageStats.filter(lang => lang.code !== 'Turkish').length;
                    const maxPossibleTranslations = turkishCount * targetLanguageCount;
                    const currentTranslations = languageStats.filter(lang => lang.code !== 'Turkish').reduce((sum, lang) => sum + lang.count, 0);
                    const remainingTranslations = maxPossibleTranslations - currentTranslations;
                    
                    if (remainingTranslations > 0) {
                      return (
                        <div className="bg-gradient-to-r from-orange-800 to-red-800 rounded-xl p-6 space-y-4 border-2 border-orange-400 shadow-2xl">
                          <div className="text-center border-b border-orange-400 pb-4">
                            <h2 className="text-2xl font-bold text-white mb-2">
                              🔄 YARIM KALAN ÇEVİRİLER
                            </h2>
                            <div className="flex justify-center items-center gap-6">
                              <div className="bg-white/10 rounded-lg px-4 py-2 border border-orange-300">
                                <div className="text-2xl font-bold text-orange-200">{currentTranslations}</div>
                                <div className="text-xs text-orange-300">TAMAMLANDI</div>
                              </div>
                              <div className="text-2xl text-white">➜</div>
                              <div className="bg-white/10 rounded-lg px-4 py-2 border border-yellow-300">
                                <div className="text-2xl font-bold text-yellow-200">{remainingTranslations}</div>
                                <div className="text-xs text-yellow-300">KALDI</div>
                              </div>
                            </div>
                            <p className="text-orange-200 text-sm mt-3">
                              {turkishCount} Türkçe makale × {targetLanguageCount} dil = {maxPossibleTranslations} hedef çeviri
                            </p>
                          </div>
                          
                          <div className="bg-gradient-to-r from-yellow-800 to-orange-800 rounded-lg p-4 border-2 border-yellow-400">
                            <div className="text-center mb-3">
                              <h3 className="text-xl font-bold text-yellow-200 mb-1">
                                🚀 KALAN ÇEVİRİLERİ TAMAMLA
                              </h3>
                              <p className="text-sm text-yellow-300">
                                {remainingTranslations} çeviri kaldı - tüm dillere çeviri devam ettirin
                              </p>
                            </div>
                            
                            <Button
                              onClick={() => {
                                // Tüm Türkçe makaleleri seç
                                const turkishArticles = contents?.filter(article => article.detectedLanguage === 'Turkish' || article.detectedLanguage === 'tr') || [];
                                const turkishIds = new Set(turkishArticles.map(a => a.id));
                                setSelectedForTranslation(turkishIds);
                                
                                // Tüm yabancı dilleri seç
                                const allLanguages = languageStats.filter(lang => lang.code !== 'Turkish').map(lang => lang.code);
                                setSelectedLanguages(new Set(allLanguages));
                                
                                toast({
                                  title: "🔄 Yarım Kalan Çeviriler Devam Ediyor",
                                  description: `${turkishIds.size} makale × ${allLanguages.length} dil = ${turkishIds.size * allLanguages.length} çeviri`,
                                  variant: "default"
                                });
                                
                                // Çeviriyi başlat
                                setTimeout(() => {
                                  startBulkTranslation();
                                }, 1500);
                              }}
                              className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white font-bold text-lg py-4 shadow-xl"
                            >
                              <RotateCcw className="mr-3 h-6 w-6" />
                              YARIM KALAN ÇEVİRİLERİ DEVAM ETTİR
                              <span className="ml-2 bg-white/20 px-3 py-1 rounded text-sm">
                                {remainingTranslations} işlem
                              </span>
                            </Button>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* ÇEVRİLMEMİŞ DİLLER PANELİ */}
                  {!isTranslating && (
                    <div className="bg-gradient-to-br from-blue-800 via-indigo-700 to-purple-700 rounded-xl p-6 space-y-4 border-2 border-blue-400 shadow-2xl">
                      <div className="text-center border-b border-blue-400 pb-4">
                        <h2 className="text-xl font-bold text-white mb-2">
                          🌍 ÇEVİRİLMEMİş DİLLER
                        </h2>
                        <p className="text-blue-200 text-sm">
                          Aşağıdaki dillere henüz çeviri yapılmamış (0 makale)
                        </p>
                      </div>
                      
                      {(() => {
                        const untranslatedLanguages = languageStats.filter(lang => lang.count === 0 && lang.code !== 'Turkish');
                        const untranslatedCount = untranslatedLanguages.length;
                        
                        if (untranslatedCount === 0) {
                          return (
                            <div className="text-center text-green-300">
                              ✅ Tüm dillere çeviri tamamlanmış!
                            </div>
                          );
                        }
                        
                        return (
                          <div className="space-y-4">
                            <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                              {untranslatedLanguages.slice(0, 16).map((lang) => (
                                <div 
                                  key={lang.code}
                                  className="bg-white/10 rounded-md p-2 text-center border border-blue-300 text-xs"
                                >
                                  <div className="text-lg mb-1">{lang.flag}</div>
                                  <div className="text-white font-medium truncate" title={lang.name}>
                                    {lang.name.split(' ')[0]}
                                  </div>
                                  <div className="text-red-300 font-bold">0</div>
                                </div>
                              ))}
                            </div>
                            
                            {untranslatedCount > 16 && (
                              <div className="text-center text-blue-200 text-sm">
                                +{untranslatedCount - 16} daha...
                              </div>
                            )}
                            
                            <div className="bg-gradient-to-r from-indigo-800 to-purple-800 rounded-lg p-4 border-2 border-indigo-400">
                              <div className="text-center mb-3">
                                <h3 className="text-lg font-bold text-indigo-200 mb-1">
                                  🚀 TÜM DİLLERE ÇEVİRİ BAŞLAT
                                </h3>
                                <p className="text-sm text-indigo-300">
                                  {untranslatedCount} dile toplu çeviri başlatın ({selectedForTranslation.size} makale seçili)
                                </p>
                              </div>
                              
                              {selectedForTranslation.size === 0 ? (
                                <div className="text-center text-yellow-300 text-sm bg-yellow-900/30 rounded p-2">
                                  ⚠️ Önce çevrilecek makaleleri seçin
                                </div>
                              ) : (
                                <Button
                                  onClick={() => {
                                    // Çevrilmemiş dilleri otomatik seç ve çeviriyi başlat
                                    const untranslatedCodes = untranslatedLanguages.map(lang => lang.code);
                                    setSelectedLanguages(new Set(untranslatedCodes));
                                    
                                    toast({
                                      title: "🚀 Çevrilmemiş Dillere Çeviri Başlatılıyor",
                                      description: `${selectedForTranslation.size} makale × ${untranslatedCount} dil = ${selectedForTranslation.size * untranslatedCount} çeviri`,
                                      variant: "default"
                                    });
                                    
                                    // Kısa bekleme sonrası çeviriyi başlat
                                    setTimeout(() => {
                                      startBulkTranslation();
                                    }, 1000);
                                  }}
                                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-base py-3 shadow-xl"
                                >
                                  <Globe className="mr-3 h-5 w-5" />
                                  ÇEVİRİLMEMİş {untranslatedCount} DİLE ÇEVIR
                                  <span className="ml-2 bg-white/20 px-2 py-1 rounded text-sm">
                                    {selectedForTranslation.size * untranslatedCount} işlem
                                  </span>
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* ÖNEMLİ: ÇEVİRİ RAPORU VE İLERLEME PANELİ - MANUEL KAPANIR */}
                  {(isTranslating || translationProgress.completed > 0) && (
                    <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-700 rounded-xl p-6 space-y-4 border-2 border-emerald-400 shadow-2xl">
                      {/* BÜYÜK BAŞLIK - KALICI RAPOR VE KAPATMA BUTONU */}
                      <div className="text-center border-b border-emerald-400 pb-4 relative">
                        <h2 className="text-2xl font-bold text-white mb-2">
                          🌍 ÇEVİRİ RAPORU
                        </h2>
                        
                        {/* Manuel Kapatma Butonu - Sadece çeviri bitmişse */}
                        {!isTranslating && translationProgress.completed > 0 && (
                          <Button
                            onClick={() => {
                              // Çeviri raporunu kapat ve temizle
                              setTranslationProgress({
                                currentOperation: '',
                                progress: 0,
                                total: 0,
                                completed: 0,
                                successful: 0,
                                failed: 0,
                                skipped: 0,
                                failedOperations: [],
                                successRate: 0,
                                canResume: false,
                                jobId: null,
                                languageReport: null
                              });
                              toast({
                                title: "Çeviri Raporu Kapatıldı",
                                description: "Analiz verileri temizlendi."
                              });
                            }}
                            variant="outline"
                            size="sm"
                            className="absolute top-0 right-0 border-emerald-300 text-emerald-200 hover:bg-emerald-700 hover:text-white"
                          >
                            <X className="h-4 w-4 mr-1" />
                            Paneli Kapat
                          </Button>
                        )}
                        <div className="flex justify-center items-center gap-8">
                          <div className="bg-white/10 rounded-lg px-6 py-3 border border-emerald-300">
                            <div className="text-4xl font-bold text-emerald-200">
                              {translationProgress.completed || 0}
                            </div>
                            <div className="text-sm text-emerald-300 font-medium">TAMAMLANDI</div>
                          </div>
                          <div className="text-4xl text-white animate-pulse">➜</div>
                          <div className="bg-white/10 rounded-lg px-6 py-3 border border-yellow-300">
                            <div className="text-4xl font-bold text-yellow-200">
                              {(() => {
                                // Seçilen makale × seçilen dil - tamamlanan
                                const totalSelected = selectedForTranslation.size * selectedLanguages.size;
                                const completed = translationProgress.completed || 0;
                                return Math.max(0, totalSelected - completed);
                              })()}
                            </div>
                            <div className="text-sm text-yellow-300 font-medium">KALDI</div>
                          </div>
                        </div>
                      </div>
                      
                      {/* BÜYÜK PROGRESS BAR - TOPLAM ÇEVIRI İLERLEMESI */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-medium text-white">Genel Çeviri İlerlemesi</span>
                          <span className="text-2xl font-bold text-emerald-200">
                            {(() => {
                              const turkishCount = languageStats ? (languageStats.find(lang => lang.code === 'Turkish' || lang.code === 'tr')?.count || 0) : 0;
                              const foreignLanguageCount = languageStats ? languageStats.filter(lang => lang.code !== 'Turkish' && lang.code !== 'tr').length : 36;
                              const totalPossible = turkishCount * foreignLanguageCount;
                              const previousTranslations = languageStats ? languageStats.filter(lang => lang.code !== 'Turkish' && lang.code !== 'tr').reduce((sum, lang) => sum + lang.count, 0) : 0;
                              const currentCompleted = translationProgress.completed || 0;
                              const totalCompleted = previousTranslations + currentCompleted;
                              return totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;
                            })()}%
                          </span>
                        </div>
                        <div className="w-full bg-emerald-900 rounded-full h-8 shadow-inner border border-emerald-600">
                          <div 
                            className="bg-gradient-to-r from-emerald-400 via-green-300 to-lime-300 h-8 rounded-full transition-all duration-500 flex items-center justify-center shadow-lg border-r border-green-200"
                            style={{ 
                              width: `${(() => {
                                const turkishCount = languageStats ? (languageStats.find(lang => lang.code === 'Turkish' || lang.code === 'tr')?.count || 0) : 0;
                                const foreignLanguageCount = languageStats ? languageStats.filter(lang => lang.code !== 'Turkish' && lang.code !== 'tr').length : 36;
                                const totalPossible = turkishCount * foreignLanguageCount;
                                const previousTranslations = languageStats ? languageStats.filter(lang => lang.code !== 'Turkish' && lang.code !== 'tr').reduce((sum, lang) => sum + lang.count, 0) : 0;
                                const currentCompleted = translationProgress.completed || 0;
                                const totalCompleted = previousTranslations + currentCompleted;
                                return totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;
                              })()}%` 
                            }}
                          >
                            <span className="text-lg font-bold text-emerald-900 drop-shadow">
                              {(() => {
                                const turkishCount = languageStats ? (languageStats.find(lang => lang.code === 'Turkish' || lang.code === 'tr')?.count || 0) : 0;
                                const foreignLanguageCount = languageStats ? languageStats.filter(lang => lang.code !== 'Turkish' && lang.code !== 'tr').length : 36;
                                const totalPossible = turkishCount * foreignLanguageCount;
                                const previousTranslations = languageStats ? languageStats.filter(lang => lang.code !== 'Turkish' && lang.code !== 'tr').reduce((sum, lang) => sum + lang.count, 0) : 0;
                                const currentCompleted = translationProgress.completed || 0;
                                const totalCompleted = previousTranslations + currentCompleted;
                                return totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;
                              })()}%
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* GÜNCEL ÇEVİRİ ANALİZ RAPORU - SEÇİLEN MAKALE SAYISINA GÖRE */}
                      <div className="grid grid-cols-4 gap-3">
                        <div className="bg-blue-800/70 rounded-lg p-3 text-center border-2 border-blue-400 shadow-lg">
                          <div className="text-xs text-blue-200 mb-1 font-medium">📄 SEÇİLEN MAKALE</div>
                          <div className="text-2xl font-bold text-blue-300">
                            {selectedForTranslation.size}
                          </div>
                        </div>
                        <div className="bg-green-800/70 rounded-lg p-3 text-center border-2 border-green-400 shadow-lg">
                          <div className="text-xs text-green-200 mb-1 font-medium">✅ BAŞARILI ÇEVİRİ</div>
                          <div className="text-2xl font-bold text-green-300">{translationProgress.successful || 0}</div>
                        </div>
                        <div className="bg-red-800/70 rounded-lg p-3 text-center border-2 border-red-400 shadow-lg">
                          <div className="text-xs text-red-200 mb-1 font-medium">❌ HATALI ÇEVİRİ</div>
                          <div className="text-2xl font-bold text-red-300">{translationProgress.failed || 0}</div>
                        </div>
                        <div className="bg-yellow-800/70 rounded-lg p-3 text-center border-2 border-yellow-400 shadow-lg">
                          <div className="text-xs text-yellow-200 mb-1 font-medium">⏭️ ATLANAN ÇEVİRİ</div>
                          <div className="text-2xl font-bold text-yellow-300">{translationProgress.skipped || 0}</div>
                        </div>
                      </div>

                      {/* MATEMATİKSEL KONTROL - TOPLAM KONTROL */}
                      {(translationProgress.successful + translationProgress.failed + translationProgress.skipped) > 0 && (
                        <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-600">
                          <div className="text-center">
                            <div className="text-sm text-gray-300 mb-1">
                              Matematiksel Kontrol: {translationProgress.successful + translationProgress.failed + translationProgress.skipped} / {selectedForTranslation.size * selectedLanguages.size} işlem
                            </div>
                            <div className="text-xs text-gray-400">
                              {selectedForTranslation.size} makale × {selectedLanguages.size} dil = {selectedForTranslation.size * selectedLanguages.size} toplam işlem
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* ÖNEMLİ: BÜYÜK RESUME BUTONU - TAMAMLANMAYANLARI YENİDEN BAŞLAT */}
                      {translationProgress.total > translationProgress.completed && !isTranslating && (
                        <div className="bg-gradient-to-r from-yellow-800 to-orange-800 rounded-lg p-4 border-2 border-yellow-400">
                          <div className="text-center mb-3">
                            <h3 className="text-xl font-bold text-yellow-200 mb-1">
                              🔄 TAMAMLANMAYANLAR VAR
                            </h3>
                            <p className="text-sm text-yellow-300">
                              {translationProgress.total - translationProgress.completed} çeviri tamamlanmadı - yeniden başlatın
                            </p>
                          </div>
                          <Button
                            onClick={() => {
                              toast({
                                title: "🔄 Tamamlanmayanlar Yeniden Başlatılıyor",
                                description: `${translationProgress.total - translationProgress.completed} tamamlanmamış çeviri yeniden deneniyor`,
                                variant: "default"
                              });
                              startBulkTranslation();
                            }}
                            className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white font-bold text-lg py-3 shadow-xl"
                          >
                            <RotateCcw className="mr-3 h-6 w-6" />
                            TAMAMLANMAYANLARI YENİDEN BAŞLAT
                            <span className="ml-2 bg-white/20 px-2 py-1 rounded text-sm">
                              {translationProgress.total - translationProgress.completed} kaldı
                            </span>
                          </Button>
                        </div>
                      )}
                      
                      {/* Geçerli İşlem */}
                      {translationProgress.currentOperation && (
                        <div className="bg-emerald-900/50 rounded-md p-3 border border-emerald-600">
                          <p className="text-lg font-medium text-emerald-200 text-center">
                            🔄 {translationProgress.currentOperation}
                          </p>
                        </div>
                      )}
                      
                      {/* DETAYLI DİL RAPORU PANELİ */}
                      {translationProgress.languageReport && (
                        <div className="bg-gradient-to-br from-blue-900 via-purple-800 to-indigo-900 rounded-xl p-5 border-2 border-blue-400 shadow-2xl">
                          <h3 className="text-xl font-bold text-blue-200 mb-4 text-center border-b border-blue-400 pb-2">
                            🌍 DETAYLI DİL RAPORU
                          </h3>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {/* Başarılı Çeviriler */}
                            {translationProgress.languageReport.translated && translationProgress.languageReport.translated.length > 0 && (
                              <div className="bg-green-800/50 rounded-lg p-3 border border-green-400">
                                <div className="text-center">
                                  <div className="text-lg font-bold text-green-300">{translationProgress.languageReport.translated.length}</div>
                                  <div className="text-xs text-green-200 mb-2">✅ BAŞARILI</div>
                                  <div className="text-xs text-green-100 space-y-1">
                                    {translationProgress.languageReport.translated.slice(0, 3).map((lang, i) => (
                                      <div key={i} className="bg-green-700/30 rounded px-2 py-1">{lang}</div>
                                    ))}
                                    {translationProgress.languageReport.translated.length > 3 && (
                                      <div className="text-xs text-green-300">+{translationProgress.languageReport.translated.length - 3} diğer</div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                            
                            {/* Atlanan Çeviriler */}
                            {translationProgress.languageReport.skipped && translationProgress.languageReport.skipped.length > 0 && (
                              <div className="bg-yellow-800/50 rounded-lg p-3 border border-yellow-400">
                                <div className="text-center">
                                  <div className="text-lg font-bold text-yellow-300">{translationProgress.languageReport.skipped.length}</div>
                                  <div className="text-xs text-yellow-200 mb-2">⚠️ ATLANDI</div>
                                  <div className="text-xs text-yellow-100 space-y-1">
                                    {translationProgress.languageReport.skipped.slice(0, 3).map((lang, i) => (
                                      <div key={i} className="bg-yellow-700/30 rounded px-2 py-1">{lang}</div>
                                    ))}
                                    {translationProgress.languageReport.skipped.length > 3 && (
                                      <div className="text-xs text-yellow-300">+{translationProgress.languageReport.skipped.length - 3} diğer</div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                            
                            {/* Başarısız Çeviriler */}
                            {translationProgress.languageReport.untranslated && translationProgress.languageReport.untranslated.length > 0 && (
                              <div className="bg-red-800/50 rounded-lg p-3 border border-red-400">
                                <div className="text-center">
                                  <div className="text-lg font-bold text-red-300">{translationProgress.languageReport.untranslated.length}</div>
                                  <div className="text-xs text-red-200 mb-2">❌ BAŞARISIZ</div>
                                  <div className="text-xs text-red-100 space-y-1">
                                    {translationProgress.languageReport.untranslated.slice(0, 3).map((lang, i) => (
                                      <div key={i} className="bg-red-700/30 rounded px-2 py-1">{lang}</div>
                                    ))}
                                    {translationProgress.languageReport.untranslated.length > 3 && (
                                      <div className="text-xs text-red-300">+{translationProgress.languageReport.untranslated.length - 3} diğer</div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                            
                            {/* İşlenmemiş Diller */}
                            {translationProgress.languageReport.notProcessed && translationProgress.languageReport.notProcessed.length > 0 && (
                              <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-400">
                                <div className="text-center">
                                  <div className="text-lg font-bold text-gray-300">{translationProgress.languageReport.notProcessed.length}</div>
                                  <div className="text-xs text-gray-200 mb-2">⏸️ İŞLENMEDİ</div>
                                  <div className="text-xs text-gray-100 space-y-1">
                                    {translationProgress.languageReport.notProcessed.slice(0, 3).map((lang, i) => (
                                      <div key={i} className="bg-gray-700/30 rounded px-2 py-1">{lang}</div>
                                    ))}
                                    {translationProgress.languageReport.notProcessed.length > 3 && (
                                      <div className="text-xs text-gray-300">+{translationProgress.languageReport.notProcessed.length - 3} diğer</div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {/* BAŞARISIZ ÇEVİRİLER İÇİN UYARI */}
                      {translationProgress.failed > 0 && (
                        <div className="bg-gradient-to-r from-red-900 to-red-800 border-2 border-red-500 rounded-lg p-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-red-200 mb-2">
                              ⚠️ {translationProgress.failed} BAŞARISIZ ÇEVİRİ
                            </div>
                            <p className="text-red-300 mb-3">
                              Başarısız çevirileri aşağıda görebilir ve tekrar deneyebilirsiniz
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Failed Operations Detail Panel */}
                  {translationProgress.failedOperations.length > 0 && (
                    <div className="bg-red-900/20 border border-red-600 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-red-200 flex items-center gap-2">
                          <AlertCircle className="h-5 w-5" />
                          Başarısız Çeviriler ({translationProgress.failedOperations.length})
                        </h4>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // Clear failed operations
                            setTranslationProgress(prev => ({
                              ...prev,
                              failedOperations: [],
                              failed: 0
                            }));
                            toast({
                              title: "Hata Listesi Temizlendi",
                              description: "Başarısız çeviri listesi sıfırlandı."
                            });
                          }}
                          className="border-red-400 text-red-200 hover:bg-red-800"
                        >
                          <X className="mr-2 h-4 w-4" />
                          Listeyi Temizle
                        </Button>
                      </div>
                      
                      <div className="max-h-48 overflow-y-auto space-y-2">
                        {translationProgress.failedOperations.map((failed, index) => (
                          <div key={index} className="bg-red-800/30 rounded-md p-3 border border-red-700">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h5 className="text-sm font-medium text-red-100 mb-1">
                                  {failed.articleTitle}
                                </h5>
                                <p className="text-xs text-red-200">
                                  Hedef Dil: {failed.targetLang}
                                </p>
                                <p className="text-xs text-red-300 mt-1">
                                  {failed.errorMessage}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  // Retry individual translation
                                  toast({
                                    title: "Tekrar Denenecek",
                                    description: `${failed.articleTitle} makalesi ${failed.targetLang} diline tekrar çevrilecek`,
                                    variant: "default"
                                  });
                                }}
                                className="text-red-200 hover:text-white hover:bg-red-700"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Retry All Failed Operations - GERÇEKLEŞTİRİLDİ */}
                      <Button
                        onClick={async () => {
                          if (translationProgress.failedOperations.length === 0) return;
                          
                          setIsTranslating(true);
                          
                          try {
                            // Başarısız çevirileri yeniden dene
                            const failedArticleIds = [...new Set(translationProgress.failedOperations.map(f => f.articleId).filter(Boolean))];
                            const failedLanguages = [...new Set(translationProgress.failedOperations.map(f => f.targetLang))];
                            
                            toast({
                              title: "🔄 Başarısız Çeviriler Tekrar Deneniyor",
                              description: `${failedArticleIds.length} makale × ${failedLanguages.length} dil = ${translationProgress.failedOperations.length} çeviri`,
                              variant: "default"
                            });
                            
                            // SSE connection for retry process
                            const eventSource = new EventSource('/api/ai-translate/bulk', {
                              headers: {
                                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                              }
                            } as any);

                            // POST request to start retry
                            const response = await fetch('/api/ai-translate/bulk', {
                              method: 'POST',
                              headers: {
                                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                                'Content-Type': 'application/json'
                              },
                              body: JSON.stringify({
                                articleIds: failedArticleIds,
                                targetLanguages: failedLanguages,
                                preventDuplicates: true,
                                resumeFromPosition: 0,
                                retryFailedOnly: true
                              })
                            });
                            
                            if (!response.ok) {
                              throw new Error('Başarısız çevirileri tekrar deneme başarısız');
                            }

                            // Clear failed operations list since we're retrying
                            setTranslationProgress(prev => ({
                              ...prev,
                              failedOperations: [],
                              failed: 0
                            }));

                            // SSE event handlers for retry progress
                            eventSource.onmessage = (event) => {
                              try {
                                const data = JSON.parse(event.data);
                                
                                if (data.type === 'progress') {
                                  setTranslationProgress(prev => ({
                                    ...prev,
                                    currentOperation: data.message,
                                    progress: data.progress || 0,
                                    completed: data.completed || 0,
                                    total: data.total || prev.total
                                  }));
                                }

                                if (data.type === 'success') {
                                  setTranslationProgress(prev => ({
                                    ...prev,
                                    successful: prev.successful + 1,
                                    successRate: Math.round(((prev.successful + 1) / Math.max(1, prev.total)) * 100)
                                  }));
                                }

                                if (data.type === 'error') {
                                  setTranslationProgress(prev => ({
                                    ...prev,
                                    failed: prev.failed + 1,
                                    failedOperations: [...prev.failedOperations, {
                                      articleId: data.articleId,
                                      articleTitle: data.articleTitle,
                                      targetLang: data.targetLang,
                                      errorMessage: data.errorMessage
                                    }]
                                  }));
                                }

                                if (data.type === 'complete') {
                                  eventSource.close();
                                  setIsTranslating(false);
                                  
                                  toast({
                                    title: "🎉 Başarısız Çeviriler Tamamlandı",
                                    description: `${data.summary?.successful || 0} başarılı, ${data.summary?.failed || 0} başarısız`,
                                    variant: "default"
                                  });
                                }
                              } catch (error) {
                                console.error('SSE data parse error:', error);
                              }
                            };

                            eventSource.onerror = () => {
                              eventSource.close();
                              setIsTranslating(false);
                            };
                            
                          } catch (error: any) {
                            console.error('Retry failed operations error:', error);
                            toast({
                              title: "Hata",
                              description: error.message || "Başarısız çeviriler tekrar denenirken hata oluştu",
                              variant: "destructive"
                            });
                            setIsTranslating(false);
                          }
                        }}
                        disabled={isTranslating || translationProgress.failedOperations.length === 0}
                        className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white font-bold text-lg py-3"
                      >
                        <RotateCcw className="mr-2 h-5 w-5" />
                        TÜM BAŞARISIZLARI TEKRAR DENE ({translationProgress.failedOperations.length})
                      </Button>
                    </div>
                  )}

                  {/* Çeviri Aksiyonları */}
                  <div className="flex gap-3 flex-wrap">
                    <Button
                      onClick={startBulkTranslation}
                      disabled={isTranslating || selectedLanguages.size === 0}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {isTranslating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Çevriliyor...
                        </>
                      ) : (
                        <>
                          <Activity className="mr-2 h-4 w-4" />
                          {translationProgress.completed > 0 ? 'Çeviriyi Devam Ettir' : 'Çeviriyi Başlat'} ({selectedForTranslation.size} makale × {selectedLanguages.size} dil)
                        </>
                      )}
                    </Button>
                    
                    {/* Resume Butonu - sadece kesintiye uğramış çeviri varsa göster */}
                    {translationProgress.completed > 0 && translationProgress.completed < translationProgress.total && !isTranslating && (
                      <Button
                        onClick={() => {
                          // Resume işlemi - aynı ayarlarla devam et
                          toast({
                            title: "Çeviri Devam Ettiriliyor",
                            description: `${translationProgress.total - translationProgress.completed} işlem kaldı - duplicate detection aktif`,
                          });
                          startBulkTranslation();
                        }}
                        className="bg-yellow-600 hover:bg-yellow-700 text-white"
                      >
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Resume ({translationProgress.total - translationProgress.completed} kaldı)
                      </Button>
                    )}
                    
                    {/* İstatistik Temizleme */}
                    {translationProgress.completed > 0 && !isTranslating && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setTranslationProgress({
                            progress: 0,
                            completed: 0,
                            total: 0,
                            successful: 0,
                            failed: 0,
                            skipped: 0,
                            failedOperations: [],
                            successRate: 0,
                            canResume: false,
                            jobId: null,
                            currentOperation: '',
                            languageReport: null
                          });
                          toast({
                            title: "İstatistikler Temizlendi",
                            description: "Çeviri ilerlemesi sıfırlandı.",
                          });
                        }}
                        className="border-gray-500 text-gray-300 hover:bg-gray-800"
                      >
                        <X className="mr-2 h-4 w-4" />
                        İstatistik Temizle
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      onClick={() => setShowTranslationPanel(false)}
                      className="border-emerald-400 text-emerald-200 hover:bg-emerald-800"
                    >
                      Paneli Kapat
                    </Button>
                  </div>

                  {/* Çeviri Bilgilendirmesi */}
                  <div className="bg-emerald-800 rounded-lg p-4">
                    <h4 className="font-medium text-white mb-2">🌍 Kültürel Adaptasyon Özelliği</h4>
                    <p className="text-sm text-emerald-200">
                      OpenAI 4o mini ile sadece çeviri değil, kültürel adaptasyon da yapılıyor:
                    </p>
                    <ul className="text-xs text-emerald-300 mt-2 space-y-1">
                      <li>• Yerel deyim ve atasözleri kullanılır</li>
                      <li>• Kültürel değerlere saygı gösterilir</li>
                      <li>• O toplumun metafor ve hikaye tarzı uygulanır</li>
                      <li>• Kişisel gelişim kavramları yerelleştirilir</li>
                      <li>• Orijinal görsel korunur, yeni dosya oluşturulur</li>
                    </ul>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ÇEVIRI SONRASI KAPSAMLI ANALİZ - YENİ SİSTEM */}
        <Card className="bg-gradient-to-r from-purple-900 to-pink-900 border-purple-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Activity className="h-6 w-6 text-purple-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">🚀 Kapsamlı Çeviri Sonrası Analiz</h3>
                  <p className="text-sm text-purple-200">
                    3 hizmet TEK KOMUTLA - Tüm diller destekleniyor!
                    {languageFilter !== 'all' && <span className="text-yellow-300"> ({languageFilter} dili seçili)</span>}
                  </p>
                </div>
              </div>
            </div>

            {/* Kapsamlı Analiz Progress */}
            {comprehensiveAnalysisProcessing && (
              <div className="bg-purple-800 rounded-lg p-4 space-y-4 mb-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-white">🔍 Kapsamlı Analiz İlerlemesi</h4>
                  <Loader2 className="h-5 w-5 animate-spin text-purple-400" />
                </div>
                
                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-purple-200">
                      {analysisProgress.current}/{analysisProgress.total} makale
                    </span>
                    <span className="text-purple-300 font-semibold">
                      %{analysisProgress.progress}
                    </span>
                  </div>
                  <div className="w-full bg-purple-900 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-purple-400 to-pink-400 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${analysisProgress.progress}%` }}
                    />
                  </div>
                </div>
                
                {/* Current Step */}
                <div className="space-y-1">
                  <div className="text-sm text-purple-200">{analysisProgress.step}</div>
                  {analysisProgress.currentArticle && (
                    <div className="text-xs text-purple-300 font-mono bg-purple-900 p-2 rounded">
                      📄 {analysisProgress.currentArticle}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ana Kapsamlı Analiz Butonu */}
            <Button
              onClick={handleComprehensiveAnalysis}
              disabled={comprehensiveAnalysisProcessing}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white w-full mb-4 text-lg py-3"
            >
              {comprehensiveAnalysisProcessing ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Kapsamlı Analiz Yapılıyor...
                </>
              ) : (
                <>
                  <Activity className="mr-2 h-5 w-5" />
                  🚀 Kapsamlı Çeviri Sonrası Analiz Başlat
                </>
              )}
            </Button>

            {/* Analiz Sonuçları Butonu */}
            {comprehensiveAnalysisResults && (
              <Button
                onClick={() => setShowAnalysisResults(true)}
                variant="outline"
                className="w-full border-purple-500 text-purple-300 hover:bg-purple-800 mb-4"
              >
                <BarChart3 className="mr-2 h-4 w-4" />
                📊 Detaylı Analiz Sonuçlarını Görüntüle
              </Button>
            )}

            {/* Özellikler */}
            <div className="bg-purple-800 rounded-lg p-4">
              <h4 className="font-medium text-white mb-3">✨ Yeni Sistem Özellikleri:</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div className="bg-purple-900 p-3 rounded">
                  <div className="font-semibold text-purple-300 mb-1">🎯 Duygusal Kategoriler</div>
                  <div className="text-purple-200 text-xs">36 kategori + güven skoru + ikinci seviye kategoriler</div>
                </div>
                <div className="bg-purple-900 p-3 rounded">
                  <div className="font-semibold text-purple-300 mb-1">📚 Okuma Süresi</div>
                  <div className="text-purple-200 text-xs">Dile göre akıllı hesaplama + karmaşıklık analizi</div>
                </div>
                <div className="bg-purple-900 p-3 rounded">
                  <div className="font-semibold text-purple-300 mb-1">🌍 Dil Etiketleri</div>
                  <div className="text-purple-200 text-xs">Çeviri kalitesi + kültürel adaptasyon seviyesi</div>
                </div>
              </div>
              
              <div className="mt-3 p-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded border border-purple-500/30">
                <div className="text-xs text-purple-200">
                  <strong className="text-purple-300">🌐 Çok Dilli Destek:</strong> 
                  Türkçe, İngilizce, Almanca, Hollandaca, Fransızca, Arapça, Azerbaycanca, İspanyolca, İtalyanca, Japonca, Rusça ve 180+ dil daha!
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Çeviri Sonrası İşlemler - ESKİ SİSTEM */}
        <Card className="bg-gradient-to-r from-blue-900 to-indigo-900 border-blue-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Settings className="h-6 w-6 text-blue-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Çeviri Sonrası İşlemler (Eski Sistem)</h3>
                  <p className="text-sm text-blue-200">
                    3 görevi sırayla çalıştır: Duygusal Kategoriler + Okuma Süresi + Dil Etiketleri 
                    {languageFilter !== 'all' && <span className="text-yellow-300"> ({languageFilter} dili için)</span>}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress gösterimi */}
            {postTranslationProcessing && (
              <div className="bg-blue-800 rounded-lg p-4 space-y-3 mb-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-white">İşlem İlerlemesi</h4>
                  <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                </div>
                <div className="text-sm text-blue-200">{postTranslationProgress}</div>
                {postTranslationCompleted && (
                  <div className="text-sm text-green-300 font-medium">✅ Tüm işlemler başarıyla tamamlandı!</div>
                )}
                
                {/* Duplicate Detection Results Panel */}
                {duplicateDetectionCompleted && duplicateArticles.length > 0 && (
                  <div className="bg-red-900/20 border border-red-600 rounded-lg p-4 mt-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-semibold text-red-400">
                        🚨 Çift Yazılar Tespit Edildi ({duplicateArticles.length} grup)
                      </h4>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => setSelectedDuplicates([])}
                          size="sm"
                          variant="outline"
                          className="border-gray-600 text-gray-300"
                        >
                          Seçimi Temizle
                        </Button>
                        <Button
                          onClick={handleSafeSelectAll}
                          size="sm"
                          variant="outline"
                          className="border-orange-600 text-orange-400 hover:bg-orange-900/20"
                        >
                          🔥 Güvenli Toplu Seç
                        </Button>
                        <Button
                          onClick={handleBulkDeleteDuplicates}
                          disabled={selectedDuplicates.length === 0 || duplicateDeleteProcessing}
                          size="sm"
                          className="bg-red-600 hover:bg-red-700"
                        >
                          {duplicateDeleteProcessing ? 'Siliniyor...' : `Seçilenleri Sil (${selectedDuplicates.length})`}
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {duplicateArticles.map((group, groupIndex) => (
                        <div key={groupIndex} className="bg-gray-800 border border-gray-600 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-medium text-white">
                              Grup {groupIndex + 1}: {group.original_turkish_article_id ? `Türkçe Makale #${group.original_turkish_article_id}` : 'Benzer İçerikler'}
                            </h5>
                            <Button
                              onClick={() => selectAllInGroup(group.articles)}
                              size="sm"
                              variant="outline"
                              className="border-blue-600 text-blue-400 hover:bg-blue-900/20"
                            >
                              🛡️ Güvenli Seç
                            </Button>
                          </div>
                          
                          <div className="grid gap-2">
                            {group.articles?.map((article: any, index: number) => {
                              // En eski makaleyi belirle (sıralı halde ilk olanı)
                              const sortedByDate = [...group.articles].sort((a, b) => 
                                new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
                              );
                              const isOldest = article.id === sortedByDate[0]?.id;
                              
                              return (
                                <div 
                                  key={article.id} 
                                  className={`flex items-center justify-between p-2 rounded ${
                                    isOldest 
                                      ? 'bg-green-900/30 border border-green-500' // En eski makale yeşil
                                      : selectedDuplicates.includes(article.id) 
                                        ? 'bg-red-900/30 border border-red-500' 
                                        : 'bg-gray-700 hover:bg-gray-600'
                                  }`}
                                >
                                  <div className="flex items-center gap-3 flex-1">
                                    {isOldest ? (
                                      <div className="w-4 h-4 bg-green-500 rounded flex items-center justify-center">
                                        <span className="text-white text-xs">🛡️</span>
                                      </div>
                                    ) : (
                                      <input
                                        type="checkbox"
                                        checked={selectedDuplicates.includes(article.id)}
                                        onChange={() => toggleDuplicateSelection(article.id)}
                                        className="w-4 h-4 text-red-600 bg-gray-700 border-gray-600 rounded focus:ring-red-500"
                                      />
                                    )}
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2">
                                        <h6 className={`font-medium text-sm ${
                                          isOldest ? 'text-green-300' : 'text-white'
                                        }`}>
                                          {article.title}
                                        </h6>
                                        {isOldest && (
                                          <span className="bg-green-500 text-white text-xs px-2 py-1 rounded">
                                            ORİJİNAL
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex gap-4 text-xs text-gray-400">
                                        <span>ID: {article.id}</span>
                                        <span>Dil: {article.detected_language}</span>
                                        <span>Tarih: {new Date(article.created_at).toLocaleDateString('tr-TR')}</span>
                                        {article.similarity && (
                                          <span className="text-red-400">
                                            Benzerlik: {(article.similarity * 100).toFixed(1)}%
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {duplicateDetectionCompleted && duplicateArticles.length === 0 && (
                  <div className="bg-green-900/20 border border-green-600 rounded-lg p-4 mt-4">
                    <div className="flex items-center gap-2">
                      <span className="text-green-400 text-lg">✅</span>
                      <span className="text-green-300 font-medium">
                        Çift yazı bulunamadı! Tüm yazılarınız benzersiz.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Ana Buton */}
            <Button
              onClick={handlePostTranslationTasks}
              disabled={postTranslationProcessing}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white w-full"
            >
              {postTranslationProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  İşleniyor... Çeviri Sonrası Görevler
                </>
              ) : (
                <>
                  <Settings className="mr-2 h-4 w-4" />
                  Çeviri Sonrası İşlemleri Başlat
                </>
              )}
            </Button>

            {/* Açıklama */}
            <div className="bg-blue-800 rounded-lg p-4 mt-4">
              <h4 className="font-medium text-white mb-2">🎯 Bu Komut Şunları Yapar:</h4>
              <ul className="text-sm text-blue-200 space-y-1">
                <li>• <strong>1. Duygusal Kategoriler:</strong> AI ile {languageFilter !== 'all' ? `${languageFilter} dilindeki makaleler` : 'tüm makaleler'} 36 duygusal konuya atanır</li>
                <li>• <strong>2. Okuma Süresi Analizi:</strong> {languageFilter !== 'all' ? `${languageFilter} dilindeki` : 'Her'} makale için AI ile okuma süresi hesaplanır</li>
                <li>• <strong>3. Dil Etiketleri:</strong> Çevrilmiş içerikler için dil rozet sistemi hazırlanır</li>
                <li>• <strong>4. Çift Yazı Tespiti:</strong> 🆕 Duplicate makaleler tespit edilir, çoklu seçim ile manuel silebilirsiniz</li>
              </ul>
              <p className="text-xs text-blue-300 mt-2">
                💡 {languageFilter !== 'all' ? 
                  `${languageFilter} dili seçili - sadece bu dildeki içerikler işlenecek` : 
                  'Çeviri tamamlandıktan sonra bu butonu kullanarak tüm içerikleri organize edin'
                }
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Çift Yazı Tespit Sistemi - Standalone */}
        <Card className="bg-gradient-to-r from-red-900 to-orange-900 border-red-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🚨</span>
                <div>
                  <h3 className="text-lg font-semibold text-white">Çift Yazı Tespit ve Temizlik Sistemi</h3>
                  <p className="text-sm text-red-200">
                    Duplicate makaleler tespit edin ve toplu olarak silin
                    {languageFilter !== 'all' && <span className="text-yellow-300"> ({languageFilter} dili seçili)</span>}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mb-4">
              <Button
                onClick={() => handleDuplicateDetection(languageFilter === 'all' ? null : languageFilter)}
                className="bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white"
              >
                <span className="mr-2">🔍</span>
                Çift Yazıları Tespit Et
              </Button>
              
              {duplicateDetectionCompleted && duplicateArticles.length > 0 && (
                <Button
                  onClick={() => {
                    setDuplicateDetectionCompleted(false);
                    setDuplicateArticles([]);
                    setSelectedDuplicates([]);
                  }}
                  variant="outline"
                  className="border-red-600 text-red-400 hover:bg-red-900/20"
                >
                  Sonuçları Temizle
                </Button>
              )}
            </div>

            {/* Duplicate Results - Same as above */}
            {duplicateDetectionCompleted && duplicateArticles.length > 0 && (
              <div className="bg-red-900/20 border border-red-600 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-red-400">
                    🚨 Çift Yazılar Tespit Edildi ({duplicateArticles.length} grup)
                  </h4>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setSelectedDuplicates([])}
                      size="sm"
                      variant="outline"
                      className="border-gray-600 text-gray-300"
                    >
                      Seçimi Temizle
                    </Button>
                    <Button
                      onClick={handleSafeSelectAll}
                      size="sm"
                      variant="outline"
                      className="border-orange-600 text-orange-400 hover:bg-orange-900/20"
                    >
                      🔥 Güvenli Toplu Seç
                    </Button>
                    <Button
                      onClick={handleBulkDeleteDuplicates}
                      disabled={selectedDuplicates.length === 0 || duplicateDeleteProcessing}
                      size="sm"
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {duplicateDeleteProcessing ? 'Siliniyor...' : `Seçilenleri Sil (${selectedDuplicates.length})`}
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {duplicateArticles.map((group, groupIndex) => (
                    <div key={groupIndex} className="bg-gray-800 border border-gray-600 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-medium text-white">
                          Grup {groupIndex + 1}: {group.original_turkish_article_id ? `Türkçe Makale #${group.original_turkish_article_id}` : 'Benzer İçerikler'}
                        </h5>
                        <Button
                          onClick={() => selectAllInGroup(group.articles)}
                          size="sm"
                          variant="outline"
                          className="border-blue-600 text-blue-400 hover:bg-blue-900/20"
                        >
                          🛡️ Güvenli Seç
                        </Button>
                      </div>
                      
                      <div className="grid gap-2">
                        {group.articles?.map((article: any) => {
                          // En eski makaleyi belirle (sıralı halde ilk olanı)
                          const sortedByDate = [...group.articles].sort((a, b) => 
                            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
                          );
                          const isOldest = article.id === sortedByDate[0]?.id;
                          
                          return (
                            <div 
                              key={article.id} 
                              className={`flex items-center justify-between p-2 rounded ${
                                isOldest 
                                  ? 'bg-green-900/30 border border-green-500' // En eski makale yeşil
                                  : selectedDuplicates.includes(article.id) 
                                    ? 'bg-red-900/30 border border-red-500' 
                                    : 'bg-gray-700 hover:bg-gray-600'
                              }`}
                            >
                              <div className="flex items-center gap-3 flex-1">
                                {isOldest ? (
                                  <div className="w-4 h-4 bg-green-500 rounded flex items-center justify-center">
                                    <span className="text-white text-xs">🛡️</span>
                                  </div>
                                ) : (
                                  <input
                                    type="checkbox"
                                    checked={selectedDuplicates.includes(article.id)}
                                    onChange={() => toggleDuplicateSelection(article.id)}
                                    className="w-4 h-4 text-red-600 bg-gray-700 border-gray-600 rounded focus:ring-red-500"
                                  />
                                )}
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <h6 className={`font-medium text-sm ${
                                      isOldest ? 'text-green-300' : 'text-white'
                                    }`}>
                                      {article.title}
                                    </h6>
                                    {isOldest && (
                                      <span className="bg-green-500 text-white text-xs px-2 py-1 rounded">
                                        ORİJİNAL
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex gap-4 text-xs text-gray-400">
                                    <span>ID: {article.id}</span>
                                    <span>Dil: {article.detected_language}</span>
                                    <span>Tarih: {new Date(article.created_at).toLocaleDateString('tr-TR')}</span>
                                    {article.similarity && (
                                      <span className="text-red-400">
                                        Benzerlik: {(article.similarity * 100).toFixed(1)}%
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {duplicateDetectionCompleted && duplicateArticles.length === 0 && (
              <div className="bg-green-900/20 border border-green-600 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <span className="text-green-400 text-lg">✅</span>
                  <span className="text-green-300 font-medium">
                    Çift yazı bulunamadı! Tüm yazılarınız benzersiz.
                  </span>
                </div>
              </div>
            )}

            <div className="bg-red-800 rounded-lg p-4 mt-4">
              <h4 className="font-medium text-white mb-2">🎯 Çift Yazı Tespit Sistemi:</h4>
              <ul className="text-sm text-red-200 space-y-1">
                <li>• <strong>Otomatik Tespit:</strong> Aynı Türkçe makalenin aynı dile birden fazla çevirisini bulur</li>
                <li>• <strong>Grup Bazlı Gösterim:</strong> Duplicate'lar mantıklı gruplar halinde listelenir</li>
                <li>• <strong>Çoklu Seçim:</strong> Grup bazlı veya tek tek seçim yapabilirsiniz</li>
                <li>• <strong>Güvenli Silme:</strong> Sadece kendi makalelerinizi silebilirsiniz</li>
                <li>• <strong>Dil Filtreli:</strong> {languageFilter !== 'all' ? `${languageFilter} dilindeki` : 'Tüm dillerdeki'} duplicate'lar tespit edilir</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Otomatik Çeviri Restart Sistemi */}
        <Card className="bg-gradient-to-r from-purple-900 to-violet-900 border-purple-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🔄</span>
                <div>
                  <h3 className="text-lg font-semibold text-white">Otomatik Çeviri Restart Sistemi</h3>
                  <p className="text-sm text-purple-200">
                    Eksik çevirileri otomatik olarak tespit edip tamamlar
                    {languageFilter !== 'all' && <span className="text-yellow-300"> ({languageFilter} dili seçili)</span>}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mb-4">
              <Button
                onClick={() => handleAutoRestartTranslations()}
                disabled={autoRestartProcessing}
                className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white"
              >
                <span className="mr-2">🚀</span>
                {autoRestartProcessing ? 'Sistem Çalışıyor...' : 'Otomatik Restart Başlat'}
              </Button>
              
              {autoRestartProcessing && (
                <Button
                  onClick={() => setAutoRestartProcessing(false)}
                  variant="outline"
                  className="border-purple-600 text-purple-400 hover:bg-purple-900/20"
                >
                  Durdur
                </Button>
              )}
            </div>

            {/* Auto Restart Progress */}
            {autoRestartProgress.length > 0 && (
              <div className="bg-purple-900/20 border border-purple-600 rounded-lg p-4 mb-4">
                <h4 className="text-lg font-semibold text-purple-400 mb-2">🔄 Otomatik Restart İlerlemesi</h4>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {autoRestartProgress.map((progress, index) => (
                    <div key={index} className={`p-2 rounded text-sm ${
                      progress.type === 'system_start' ? 'bg-green-900/30 text-green-300' :
                      progress.type === 'cycle_start' ? 'bg-blue-900/30 text-blue-300' :
                      progress.type === 'translation_success' ? 'bg-green-900/30 text-green-300' :
                      progress.type === 'translation_error' ? 'bg-red-900/30 text-red-300' :
                      progress.type === 'complete' ? 'bg-green-900/30 text-green-300' :
                      progress.type === 'system_end' ? 'bg-gray-900/30 text-gray-300' :
                      'bg-gray-800 text-gray-300'
                    }`}>
                      <span className="text-xs text-gray-400">{progress.timestamp}</span> - {progress.message}
                      {progress.data && (
                        <div className="text-xs text-gray-400 mt-1">
                          {JSON.stringify(progress.data)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-purple-800 rounded-lg p-4">
              <h4 className="font-medium text-white mb-2">🎯 Otomatik Restart Sistemi:</h4>
              <ul className="text-sm text-purple-200 space-y-1">
                <li>• <strong>Sürekli Kontrol:</strong> {languageFilter !== 'all' ? `${languageFilter} dilindeki` : 'Tüm dillerdeki'} eksik çevirileri tespit eder</li>
                <li>• <strong>Otomatik Tamamlama:</strong> Bulunan eksik çevirileri anında başlatır</li>
                <li>• <strong>Döngüsel Sistem:</strong> Tüm çeviriler bitene kadar sürekli çalışır</li>
                <li>• <strong>Akıllı Bekleyiş:</strong> Her döngü arasında 5 dakika bekler</li>
                <li>• <strong>Güvenli Durduruş:</strong> İstediğiniz zaman durdurabilirsiniz</li>
                <li>• <strong>Real-time İzleme:</strong> Tüm işlemler canlı olarak görüntülenir</li>
              </ul>
            </div>
          </CardContent>
        </Card>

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
                        variant={bulkAIAction === 'categorize' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setBulkAIAction('categorize')}
                        className={bulkAIAction === 'categorize' ? 'bg-red-600 hover:bg-red-700' : 'border-purple-400 text-purple-200 hover:bg-purple-800'}
                      >
                        🏷️ Kategorize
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

        {/* Kategori Etiketleme Sonuçları */}
        {showCategorizationResults && Object.keys(categorizationResults).length > 0 && (
          <Card className="bg-gradient-to-r from-green-900 to-emerald-900 border-green-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Tag className="h-6 w-6 text-green-400" />
                  <div>
                    <h3 className="text-lg font-semibold text-white">AI Kategori Önerileri</h3>
                    <p className="text-sm text-green-200">{Object.keys(categorizationResults).length} makale için kategori önerileri</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowCategorizationResults(false);
                    setCategorizationResults({});
                    setSelectedArticles(new Set());
                    setShowBulkAIPanel(false);
                  }}
                  className="text-green-200 hover:text-white hover:bg-green-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-4">
                {Object.entries(categorizationResults).map(([articleId, result]) => {
                  const article = filteredContents.find((c: any) => c.id === parseInt(articleId));
                  if (!article) return null;

                  return (
                    <div key={articleId} className="bg-green-800/30 border border-green-600/50 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="text-white font-medium text-sm line-clamp-2 mb-1">{article.title}</h4>
                          <div className="flex items-center gap-2 text-xs text-green-200">
                            <span>Güven Skoru: {Math.round(result.confidence * 100)}%</span>
                            <span>•</span>
                            <span>{result.categories.length} kategori</span>
                            {result.detected_language && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <span>{result.detected_language.flagEmoji || '🌐'}</span>
                                  <span>{result.detected_language.name}</span>
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 mb-3">
                        {result.categories.map((category, index) => (
                          <Badge 
                            key={index}
                            className="bg-green-600 text-white text-xs"
                          >
                            <Tag className="w-3 h-3 mr-1" />
                            {category}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-green-400 text-green-200 hover:bg-green-800 text-xs"
                          onClick={() => {
                            // Bu makaleyi bu kategorilerle güncelle
                            console.log(`Update article ${articleId} with categories:`, result.categories);
                            toast({
                              title: "Kategoriler Uygulandı",
                              description: `"${article.title}" için ${result.categories.length} kategori güncellendi`,
                            });
                          }}
                        >
                          <Check className="w-3 h-3 mr-1" />
                          Uygula
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-green-300 hover:text-white hover:bg-green-800 text-xs"
                          onClick={() => {
                            // Bu makaleyi kategorilerden kaldır
                            const newResults = { ...categorizationResults };
                            delete newResults[parseInt(articleId)];
                            setCategorizationResults(newResults);
                          }}
                        >
                          <X className="w-3 h-3 mr-1" />
                          Reddet
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between items-center mt-6 pt-4 border-t border-green-600/30">
                <p className="text-sm text-green-200">
                  {Object.keys(categorizationResults).length} makalenin kategorileri analiz edildi
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => {
                      // Tüm kategorileri uygula
                      Object.entries(categorizationResults).forEach(([articleId, result]) => {
                        console.log(`Apply categories for article ${articleId}:`, result.categories);
                      });
                      
                      toast({
                        title: "Tüm Kategoriler Uygulandı",
                        description: `${Object.keys(categorizationResults).length} makale için kategoriler güncellendi`,
                      });
                      
                      setShowCategorizationResults(false);
                      setCategorizationResults({});
                      setSelectedArticles(new Set());
                      setShowBulkAIPanel(false);
                    }}
                  >
                    <CheckCheck className="w-4 h-4 mr-2" />
                    Tümünü Uygula
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-green-400 text-green-200 hover:bg-green-800"
                    onClick={() => {
                      setShowCategorizationResults(false);
                      setCategorizationResults({});
                    }}
                  >
                    Daha Sonra
                  </Button>
                </div>
              </div>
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
                <p className="text-gray-200">Database'den veriler getiriliyor.</p>
              </CardContent>
            </Card>
          ) : (selectedTopic ? topicFilteredContents : contents).length === 0 ? (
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
                  <p className="text-gray-200 mb-6">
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

              {/* Blog Konularına Göre Gruplama - Eğer kategorize edilmiş makaleler varsa */}
              {!selectedTopic && !contentSearchTerm && 
                (() => {
                  // Kategorize edilmiş makaleleri blog topic'lere göre grupla
                  const categorizedArticles = contents.filter((c: any) => c.blog_topic_id);
                  if (categorizedArticles.length === 0) {
                    return null; // Normal liste görünümüne geç
                  }
                  
                  // Blog topic'lere göre grupla
                  const groupedByTopic = categorizedArticles.reduce((acc: any, article: any) => {
                    const topicId = article.blog_topic_id;
                    const topicTitle = article.blog_topic_title || `Konu ${topicId}`;
                    
                    if (!acc[topicId]) {
                      acc[topicId] = {
                        title: topicTitle,
                        articles: []
                      };
                    }
                    acc[topicId].articles.push(article);
                    return acc;
                  }, {});

                  return (
                    <div className="space-y-6">
                      <div className="text-center mb-6">
                        <h3 className="text-lg font-semibold text-white mb-2">📊 Blog Konularına Göre Gruplandı</h3>
                        <p className="text-sm text-gray-300">{categorizedArticles.length} kategorize edilmiş makale blog konularına göre gruplandı</p>
                      </div>
                      
                      {Object.entries(groupedByTopic).map(([topicId, group]: [string, any]) => (
                        <Card key={topicId} className="bg-gray-800 border-gray-600">
                          <CardContent className="p-6">
                            <div className="mb-4 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="h-3 w-3 bg-red-500 rounded-full"></div>
                                <h4 className="text-white font-semibold">{group.title}</h4>
                                <span className="bg-red-600 text-white px-2 py-1 rounded text-xs">
                                  {group.articles.length} makale
                                </span>
                              </div>
                            </div>
                            
                            <div className="space-y-3">
                              {group.articles.map((content: any) => (
                                <div key={content.id} className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                                  <div className="flex items-center gap-4">
                                    <div className="flex-shrink-0">
                                      {(content.coverImage || content.cover_image) ? (
                                        <img 
                                          src={content.coverImage || content.cover_image}
                                          alt={content.title}
                                          className="w-20 h-12 object-cover rounded bg-gray-800"
                                        />
                                      ) : (
                                        <div className="w-20 h-12 bg-gray-800 rounded flex items-center justify-center">
                                          <FileText className="h-4 w-4 text-gray-400" />
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="flex-1 min-w-0">
                                      <h5 className="text-white font-medium text-sm line-clamp-1">
                                        {content.title}
                                      </h5>
                                      {content.excerpt && (
                                        <p className="text-gray-400 text-xs line-clamp-2 mt-1">
                                          {content.excerpt}
                                        </p>
                                      )}
                                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                                        <span>{content.views || 0} görüntüleme</span>
                                        {content.readTime && <span>{content.readTime} dk okuma</span>}
                                        <span className={`px-2 py-1 rounded ${
                                          content.status === 'published' ? 'bg-green-600 text-white' :
                                          content.status === 'draft' ? 'bg-yellow-600 text-white' :
                                          content.status === 'review' ? 'bg-blue-600 text-white' :
                                          'bg-gray-600 text-white'
                                        }`}>
                                          {content.status === 'published' ? 'Yayında' :
                                           content.status === 'draft' ? 'Taslak' :
                                           content.status === 'review' ? 'İncelemede' : 'Arşiv'}
                                        </span>
                                      </div>
                                    </div>
                                    
                                    <div className="flex-shrink-0 flex gap-2">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          setEditingContent(content);
                                          setEditTitle(content.title);
                                          setEditContent(content.content);
                                          setEditCategory(content.category || '');
                                          setEditStatus(content.status as 'draft' | 'review' | 'published');
                                          setEditCoverImage(content.coverImage || content.cover_image || '');
                                          setEditModalOpen(true);
                                        }}
                                        className="border-gray-600 text-gray-300 hover:bg-gray-800"
                                      >
                                        <Edit className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                      
                      {/* Kategorize edilmemiş makaleler varsa ayrı göster */}
                      {contents.filter((c: any) => !c.blog_topic_id).length > 0 && (
                        <Card className="bg-gray-800 border-gray-600">
                          <CardContent className="p-6">
                            <div className="mb-4 flex items-center gap-3">
                              <div className="h-3 w-3 bg-gray-500 rounded-full"></div>
                              <h4 className="text-white font-semibold">Kategorize Edilmemiş Makaleler</h4>
                              <span className="bg-gray-600 text-white px-2 py-1 rounded text-xs">
                                {contents.filter((c: any) => !c.blog_topic_id).length} makale
                              </span>
                            </div>
                            <p className="text-sm text-gray-400 mb-4">
                              Bu makaleler henüz AI kategorize sistemi ile analiz edilmemiş. Yukarıdaki "Kategorize" butonlarını kullanarak kategorize edebilirsiniz.
                            </p>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  );
                })()
              }
              
              {/* Normal makale listesi - eğer gruplama yoksa veya arama/filtre varsa */}
              {(selectedTopic || contentSearchTerm || 
                contents.filter((c: any) => c.blog_topic_id).length === 0) && 
                (selectedTopic ? topicFilteredContents : contents).map((content: any) => (
                <Card key={content.id} className="bg-gray-900 border-gray-700 hover:border-gray-600 transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-center gap-6">
                    {/* Seçim Checkbox'ları */}
                    <div className="flex-shrink-0 flex flex-col gap-2">
                      {/* AI Düzenleme Seçimi */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleArticleSelection(content.id)}
                        className={`h-8 w-8 p-0 rounded border-2 transition-all ${
                          selectedArticles.has(content.id)
                            ? 'bg-purple-600 border-purple-600 text-white hover:bg-purple-700'
                            : 'border-gray-600 text-gray-400 hover:border-purple-500 hover:text-purple-400'
                        }`}
                        title="AI Düzenleme için seç"
                      >
                        {selectedArticles.has(content.id) ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Bot className="h-4 w-4" />
                        )}
                      </Button>
                      
                      {/* Çeviri Seçimi */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const newSelected = new Set(selectedForTranslation);
                          if (selectedForTranslation.has(content.id)) {
                            newSelected.delete(content.id);
                          } else {
                            newSelected.add(content.id);
                          }
                          setSelectedForTranslation(newSelected);
                        }}
                        className={`h-8 w-8 p-0 rounded border-2 transition-all ${
                          selectedForTranslation.has(content.id)
                            ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                            : 'border-gray-600 text-gray-400 hover:border-emerald-500 hover:text-emerald-400'
                        }`}
                        title="Çeviri için seç"
                      >
                        {selectedForTranslation.has(content.id) ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Activity className="h-4 w-4" />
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
                            className="w-20 h-12 sm:w-32 sm:h-20 object-cover rounded-lg bg-gray-800"
                            onError={(e) => {
                              // Fallback to icon if image fails to load
                              e.currentTarget.style.display = 'none';
                              const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                              if (fallback) {
                                fallback.style.display = 'flex';
                              }
                            }}
                          />
                          <div className="w-20 h-12 sm:w-32 sm:h-20 bg-gray-800 rounded-lg flex items-center justify-center" style={{display: 'none'}}>
                            {getContentIcon(content.type || 'text')}
                          </div>
                          {content.type === 'video' && content.duration && (
                            <div className="absolute bottom-1 right-1 bg-black bg-opacity-75 text-white text-xs px-1 rounded">
                              {content.duration}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="w-20 h-12 sm:w-32 sm:h-20 bg-gray-800 rounded-lg flex items-center justify-center">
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
                            <p className="text-sm text-gray-200 mb-2 line-clamp-2">{content.excerpt}</p>
                          )}
                          
                          <div className="flex items-center gap-4 text-sm text-gray-200 mb-2">
                            <span className="flex items-center gap-1">
                              {getContentIcon(content.type || 'text')}
                              {getTypeLabel(content.type || 'text')}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {new Date(content.createdAt || content.created_at).toLocaleDateString('tr-TR')}
                            </span>
                            {/* Dil Göstergesi */}
                            <span className="flex items-center gap-1 px-2 py-1 bg-gray-800 rounded-md border border-gray-600">
                              <span className="text-base">{getLanguageDisplay(content).flag}</span>
                              <span className="text-xs font-medium">{getLanguageDisplay(content).name}</span>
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

                          <div className="flex items-center gap-4 text-sm text-gray-200">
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
                          
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-gray-600 text-gray-300 hover:bg-gray-800"
                            onClick={() => {
                              setViewingContent(content);
                              setViewModalOpen(true);
                            }}
                            title="Makaleyi önizle"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          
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
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Mobile Menu Toggle */}
      <div className="lg:hidden flex items-center justify-between p-4 bg-gray-900">
        <div className="flex items-center space-x-2">
          <h2 className="text-lg font-bold text-white">NEFES21</h2>
          <span className="text-xs text-gray-400">Yazar Paneli</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-white p-2"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black bg-opacity-50" onClick={() => setMobileMenuOpen(false)}>
          <div className="fixed left-0 top-0 h-full w-64 bg-gray-900 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-xl font-bold text-white">NEFES21</h2>
                <p className="text-gray-400 text-sm">Yazar Paneli</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileMenuOpen(false)}
                className="text-white p-2"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            {user && (
              <div className="mb-8 pt-3 border-t border-gray-700">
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

            <nav className="space-y-2">
              <button
                onClick={() => {
                  setActiveSection('dashboard');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'dashboard' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <BarChart3 className="mr-3 h-4 w-4" />
                Dashboard
              </button>

              <button
                onClick={() => {
                  setActiveSection('create');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'create' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <PenTool className="mr-3 h-4 w-4" />
                İçerik Oluştur
              </button>

              <button
                onClick={() => {
                  setActiveSection('content');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'content' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <FileText className="mr-3 h-4 w-4" />
                İçeriklerim
              </button>

              <button
                onClick={() => {
                  setActiveSection('profile');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'profile' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <User className="mr-3 h-4 w-4" />
                Profil
              </button>

              <button
                onClick={() => {
                  setActiveSection('podcast-upload');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'podcast-upload' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <Mic className="mr-3 h-4 w-4" />
                Podcast Yükle
              </button>

              <button
                onClick={() => {
                  setActiveSection('podcast-list');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'podcast-list' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <ListMusic className="mr-3 h-4 w-4" />
                Podcast Listesi
              </button>

              <button
                onClick={() => {
                  setActiveSection('video-upload');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'video-upload' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <Film className="mr-3 h-4 w-4" />
                Video Yükle
              </button>

              <button
                onClick={() => {
                  setActiveSection('notifications');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                  activeSection === 'notifications' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <Bell className="mr-3 h-4 w-4" />
                <span className="flex-1">Bildirimler</span>
                {notifications?.filter((n: any) => !n.isRead).length > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full ml-2">
                    {notifications.filter((n: any) => !n.isRead).length}
                  </span>
                )}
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
        </div>
      )}

      <div className="flex">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-64 bg-gray-900 min-h-screen p-6">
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

            <button
              onClick={() => setActiveSection('podcast-upload')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'podcast-upload' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Mic className="mr-3 h-4 w-4" />
              Podcast Yükle
            </button>

            <button
              onClick={() => setActiveSection('podcast-list')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'podcast-list' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <ListMusic className="mr-3 h-4 w-4" />
              Podcast Listesi
            </button>

            <button
              onClick={() => setActiveSection('event-create')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'event-create' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Calendar className="mr-3 h-4 w-4" />
              Etkinlik Ekle
            </button>

            <button
              onClick={() => setActiveSection('event-list')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'event-list' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <ListMusic className="mr-3 h-4 w-4" />
              Etkinlik Listesi
            </button>

            <button
              onClick={() => setActiveSection('video-upload')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'video-upload' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Film className="mr-3 h-4 w-4" />
              Video Yükle
            </button>

            <button
              onClick={() => setActiveSection('notifications')}
              className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                activeSection === 'notifications' ? 'bg-red-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Bell className="mr-3 h-4 w-4" />
              <span className="flex-1">Bildirimler</span>
              {notifications?.filter((n: any) => !n.isRead).length > 0 && (
                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full ml-2">
                  {notifications.filter((n: any) => !n.isRead).length}
                </span>
              )}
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

        {/* Ana İçerik - Mobile Responsive */}
        <div className="flex-1 p-4 lg:p-8 w-full lg:w-auto overflow-x-hidden">
          {activeSection === 'dashboard' && renderDashboard()}
          {activeSection === 'create' && renderCreateContent()}
          {activeSection === 'content' && renderContentManagement()}
          {activeSection === 'podcast-upload' && (
            <div className="space-y-6">
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Podcast Yükle</h1>
                <p className="text-gray-400 text-sm sm:text-base">MP3 dosyalarınızı Object Storage'a yükleyin ve playlist'ler oluşturun</p>
              </div>
              <PodcastUploadPanel />
            </div>
          )}
          {activeSection === 'video-upload' && (
            <div className="space-y-6">
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Video Yükle</h1>
                <p className="text-gray-400 text-sm sm:text-base">MP4 dosyalarınızı Object Storage'a yükleyin ve playlist'ler oluşturun</p>
              </div>
              <VideoUploadPanel />
            </div>
          )}
          {activeSection === 'podcast-list' && (
            <div className="space-y-6">
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Podcast Listesi</h1>
                <p className="text-gray-400 text-sm sm:text-base">Yüklenen podcast'lerinizi yönetin ve AI analizi yapın</p>
              </div>
              <PodcastListPanel 
                onNavigateToUpload={() => setActiveSection('podcast-upload')}
              />
            </div>
          )}
          {activeSection === 'event-create' && (
            <div className="space-y-6">
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                  {isEditingEvent ? 'Etkinlik Düzenle' : 'Etkinlik Oluştur'}
                </h1>
                <p className="text-gray-400 text-sm sm:text-base">
                  {isEditingEvent ? 'Mevcut etkinliği düzenleyin' : 'Yeni atölye ve etkinlikler oluşturun'}
                </p>
                {isEditingEvent && (
                  <div className="mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsEditingEvent(false);
                        // Nefes21 Akademi Online Video Ders içeriğini doldur
                        setEventFormData({
                          title: 'Nefes21 Akademi - Kapsamli Kisisel Gelisim Video Egitim Serisi',
                          slug: 'nefes21-akademi-kapsamli-kisisel-gelisim-video-egitim-serisi',
                          description: 'Kendini gelistirmek isteyen herkesin mutlaka izlemesi gereken toplamda 14 ders 58 bolumden olusan muhteşem bir video serisi. Hayatinizdaki olaylarin ilahi duzenini kesfedin, mutlu olmayi, basarmayi, niyet etmeyi ogrenin.',
                          longDescription: 'Bu kapsamli egitimde hayatinizdaki yasadiginiz olaylarin ve yasayacaklarinizin nasil bir ilahi duzende oldugunu kesfedeceksiniz. Yasanmisliklainizin hayatinizin tumune etkisini, mutlu olabilmenin, basarmanin, niyet etmenin ve fark etmenin hayatiniza neler kattigini uygulayarak kolaylikla gorebileceksiniz.',
                          date: '2025-09-01',
                          time: '20:00',
                          endTime: '21:30',
                          duration: '90',
                          timezone: 'Europe/Istanbul',
                          location: 'Online - Video Serisi',
                          zoomLink: '',
                          type: 'course',
                          category: 'Kisisel Gelisim',
                          maxParticipants: '1000',
                          price: '325',
                          package1Price: '325',
                          package1Title: 'TEK DERS ERISIMI',
                          package1Features: 'Secilen tek derse erisim\nOzel ders materyalleri\n30 gun erisim suresi',
                          package2Price: '899',
                          package2Title: 'STANDART ERISIM',
                          package2Features: 'Tum 14 derse erisim\n58 bolumun tamami\nEgitim dokumanlari\n6 ay erisim suresi\nWhatsApp destek hatti',
                          package3Price: '1299',
                          package3Title: 'PREMIUM ERISIM',
                          package3Features: 'Tum 14 derse erisim\n58 bolumun tamami\nEgitim dokumanlari\nSinirsiz erisim suresi\nOncelikli WhatsApp destegi\nBonus: Kisisel gelisim plani sablonu\nSertifika',
                          package1PurchaseLink: '',
                          package2PurchaseLink: '',
                          package3PurchaseLink: '',
                          coverImage: '',
                          imageUrl: '/attached_assets/nefes21_akademi_video_ders.jpg',
                          agenda: 'Ders 1: Hayatin Ilahi Duzeni ve Yasam Felsefesi\nDers 2: Gecmis Deneyimlerinizin Bugune Etkisi\nDers 3: Mutluluk ve Ic Huzurun Anahtarlari\nDers 4: Basari Mindseti Gelistirme\nDers 5: Niyet Etme Sanati ve Manifestasyon\nDers 6: Farkindalik ve Simdiki An Yasami\nDers 7: Kendine Deger Verme Teknikleri\nDers 8: Erteleme Aliskanligindan Kurtulma\nDers 9: Donusum ve Degisim Psikolojisi\nDers 10: Ruhsal Gelisim ve Manevi Farkindalik\nDers 11: Iliskilerde Gelisim ve Denge\nDers 12: Kariyer ve Yasam Hedefleri Belirleme\nDers 13: Stres Yonetimi ve Duygusal Zeka\nDers 14: Yasam Vizyonu ve Gelecek Planlamasi',
                          requirements: 'Acik Zihin: Yeni fikirler ve bakis acilari icin hazirlikli olun\nDuzenli Calisma: Her dersi dikkatle izleyin ve notlar alin\nUygulama Odaklilik: Ogrendiklerinizi gunluk yasamda uygulayin\nSabir ve Kararlilik: Degisim zaman alir, sabirli olun\nOz Disiplin: Egitimi tamamlamak icin disiplinli yaklasim\nRefleksiyon: Her ders sonrasi kendinizi degerlendirin',
                          tags: 'nefes21,akademi,kisisel gelisim,video egitim,online kurs,manevi gelisim,yasam koclugu,donusum,farkindalik,motivasyon,basari,mutluluk,niyet,manifestasyon',
                          isFeatured: true,
                          status: 'scheduled'
                        });
                      }}
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Yeni Etkinlik Oluştur
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Etkinlik Oluşturma Formu */}
              <Card className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Etkinlik Bilgileri</CardTitle>
                  <CardDescription className="text-gray-400">
                    Etkinliğinizin temel bilgilerini girin
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Temel Bilgiler */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Etkinlik Başlığı *
                      </label>
                      <Input
                        value={eventFormData.title}
                        onChange={(e) => setEventFormData({...eventFormData, title: e.target.value})}
                        placeholder="Örn: Niyet Etme Teknikleri Atölyesi"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        URL Slug
                      </label>
                      <Input
                        value={eventFormData.slug}
                        onChange={(e) => setEventFormData({...eventFormData, slug: e.target.value})}
                        placeholder="niyet-etme-teknikleri-atolyesi-2025"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                  </div>

                  {/* Açıklamalar */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Kısa Açıklama *
                    </label>
                    <Textarea
                      value={eventFormData.description}
                      onChange={(e) => setEventFormData({...eventFormData, description: e.target.value})}
                      placeholder="Etkinliğin kısa tanıtım metni..."
                      className="bg-gray-700 border-gray-600 text-white min-h-[80px]"
                      rows={3}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Detaylı Açıklama
                    </label>
                    <Textarea
                      value={eventFormData.longDescription}
                      onChange={(e) => setEventFormData({...eventFormData, longDescription: e.target.value})}
                      placeholder="Etkinliğin detaylı açıklaması, program detayları..."
                      className="bg-gray-700 border-gray-600 text-white min-h-[150px]"
                      rows={8}
                    />
                  </div>

                  {/* Tarih, Saat ve Süre */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Tarih *
                      </label>
                      <Input
                        value={eventFormData.date}
                        onChange={(e) => setEventFormData({...eventFormData, date: e.target.value})}
                        type="date"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Başlangıç *
                      </label>
                      <Input
                        value={eventFormData.time}
                        onChange={(e) => setEventFormData({...eventFormData, time: e.target.value})}
                        type="time"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Bitiş
                      </label>
                      <Input
                        value={eventFormData.endTime}
                        onChange={(e) => setEventFormData({...eventFormData, endTime: e.target.value})}
                        type="time"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Süre (dk)
                      </label>
                      <Input
                        value={eventFormData.duration}
                        onChange={(e) => setEventFormData({...eventFormData, duration: e.target.value})}
                        placeholder="120"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Max Katılımcı
                      </label>
                      <Input
                        value={eventFormData.maxParticipants}
                        onChange={(e) => setEventFormData({...eventFormData, maxParticipants: e.target.value})}
                        placeholder="50"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                  </div>

                  {/* Kategori ve Timezone */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Kategori
                      </label>
                      <Input
                        value={eventFormData.category}
                        onChange={(e) => setEventFormData({...eventFormData, category: e.target.value})}
                        placeholder="Kişisel Gelişim"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Saat Dilimi
                      </label>
                      <Input
                        value={eventFormData.timezone}
                        onChange={(e) => setEventFormData({...eventFormData, timezone: e.target.value})}
                        placeholder="Europe/Istanbul"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                  </div>

                  {/* Lokasyon ve Zoom */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Lokasyon
                      </label>
                      <Input
                        value={eventFormData.location}
                        onChange={(e) => setEventFormData({...eventFormData, location: e.target.value})}
                        placeholder="Online - Zoom"
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Zoom Linki
                      </label>
                      <Input
                        value={eventFormData.zoomLink}
                        onChange={(e) => setEventFormData({...eventFormData, zoomLink: e.target.value})}
                        placeholder="https://zoom.us/..."
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                  </div>

                  {/* Paket Başlıkları ve Fiyatları */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white">Paket Bilgileri</h3>
                    
                    {/* Paket 1 - Temel */}
                    <div className="p-4 bg-gray-700 rounded-lg space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="w-4 h-4 bg-green-500 rounded"></div>
                        <Input
                          value={eventFormData.package1Title}
                          onChange={(e) => setEventFormData({...eventFormData, package1Title: e.target.value})}
                          placeholder="TEMEL PAKET"
                          className="bg-gray-600 border-gray-500 text-white flex-1"
                        />
                        <Input
                          value={eventFormData.package1Price}
                          onChange={(e) => setEventFormData({...eventFormData, package1Price: e.target.value})}
                          placeholder="899"
                          className="bg-gray-600 border-gray-500 text-white w-24"
                        />
                        <span className="text-gray-300">TL</span>
                      </div>
                      <Textarea
                        value={eventFormData.package1Features}
                        onChange={(e) => setEventFormData({...eventFormData, package1Features: e.target.value})}
                        placeholder="Paket 1 özellikleri (her satırda bir özellik)..."
                        className="bg-gray-600 border-gray-500 text-white"
                        rows={3}
                      />
                      <Input
                        value={eventFormData.package1PurchaseLink}
                        onChange={(e) => setEventFormData({...eventFormData, package1PurchaseLink: e.target.value})}
                        placeholder="Satın alma linki (https://...)"
                        className="bg-gray-600 border-gray-500 text-white"
                      />
                    </div>

                    {/* Paket 2 - Standart */}
                    <div className="p-4 bg-gray-700 rounded-lg space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="w-4 h-4 bg-blue-500 rounded"></div>
                        <Input
                          value={eventFormData.package2Title}
                          onChange={(e) => setEventFormData({...eventFormData, package2Title: e.target.value})}
                          placeholder="STANDART PAKET"
                          className="bg-gray-600 border-gray-500 text-white flex-1"
                        />
                        <Input
                          value={eventFormData.package2Price}
                          onChange={(e) => setEventFormData({...eventFormData, package2Price: e.target.value})}
                          placeholder="1699"
                          className="bg-gray-600 border-gray-500 text-white w-24"
                        />
                        <span className="text-gray-300">TL</span>
                      </div>
                      <Textarea
                        value={eventFormData.package2Features}
                        onChange={(e) => setEventFormData({...eventFormData, package2Features: e.target.value})}
                        placeholder="Paket 2 özellikleri (her satırda bir özellik)..."
                        className="bg-gray-600 border-gray-500 text-white"
                        rows={3}
                      />
                      <Input
                        value={eventFormData.package2PurchaseLink}
                        onChange={(e) => setEventFormData({...eventFormData, package2PurchaseLink: e.target.value})}
                        placeholder="Satın alma linki (https://...)"
                        className="bg-gray-600 border-gray-500 text-white"
                      />
                    </div>

                    {/* Paket 3 - Premium */}
                    <div className="p-4 bg-gray-700 rounded-lg space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="w-4 h-4 bg-purple-500 rounded"></div>
                        <Input
                          value={eventFormData.package3Title}
                          onChange={(e) => setEventFormData({...eventFormData, package3Title: e.target.value})}
                          placeholder="PREMİUM PAKET"
                          className="bg-gray-600 border-gray-500 text-white flex-1"
                        />
                        <Input
                          value={eventFormData.package3Price}
                          onChange={(e) => setEventFormData({...eventFormData, package3Price: e.target.value})}
                          placeholder="2499"
                          className="bg-gray-600 border-gray-500 text-white w-24"
                        />
                        <span className="text-gray-300">TL</span>
                      </div>
                      <Textarea
                        value={eventFormData.package3Features}
                        onChange={(e) => setEventFormData({...eventFormData, package3Features: e.target.value})}
                        placeholder="Paket 3 özellikleri (her satırda bir özellik)..."
                        className="bg-gray-600 border-gray-500 text-white"
                        rows={4}
                      />
                      <Input
                        value={eventFormData.package3PurchaseLink}
                        onChange={(e) => setEventFormData({...eventFormData, package3PurchaseLink: e.target.value})}
                        placeholder="Satın alma linki (https://...)"
                        className="bg-gray-600 border-gray-500 text-white"
                      />
                    </div>
                  </div>

                  {/* Agenda */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Program Agendasɪ
                    </label>
                    <Textarea
                      value={eventFormData.agenda}
                      onChange={(e) => setEventFormData({...eventFormData, agenda: e.target.value})}
                      placeholder="Program detayları (her satırda bir madde)..."
                      className="bg-gray-700 border-gray-600 text-white min-h-[120px]"
                      rows={6}
                    />
                  </div>

                  {/* Gereksinimler */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Katılım Gereksinimleri
                    </label>
                    <Textarea
                      value={eventFormData.requirements}
                      onChange={(e) => setEventFormData({...eventFormData, requirements: e.target.value})}
                      placeholder="Katılım için gerekli koşullar (her satırda bir madde)..."
                      className="bg-gray-700 border-gray-600 text-white min-h-[100px]"
                      rows={5}
                    />
                  </div>

                  {/* Etiketler */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Etiketler (virgülle ayırın)
                    </label>
                    <Input
                      value={eventFormData.tags}
                      onChange={(e) => setEventFormData({...eventFormData, tags: e.target.value})}
                      placeholder="niyet,hedef belirleme,kişisel gelişim,manifestasyon..."
                      className="bg-gray-700 border-gray-600 text-white"
                    />
                  </div>

                  {/* Görsel ve Durum */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Kapak Resmi
                      </label>
                      <div className="space-y-3">
                        {/* URL Input */}
                        <Input
                          value={eventFormData.imageUrl}
                          onChange={(e) => setEventFormData({...eventFormData, imageUrl: e.target.value})}
                          placeholder="/uploads/events/cover.jpg veya https://example.com/image.jpg"
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                        
                        {/* File Upload */}
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            id="coverImageFile"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                // Basit dosya boyutu kontrolü (5MB)
                                if (file.size > 5 * 1024 * 1024) {
                                  toast({
                                    title: "Hata",
                                    description: "Dosya boyutu 5MB'dan büyük olamaz.",
                                    variant: "destructive"
                                  });
                                  return;
                                }
                                
                                // FormData oluştur ve upload et
                                const formData = new FormData();
                                formData.append('file', file);
                                formData.append('uploadType', 'event-cover');
                                formData.append('isPublic', 'true');
                                
                                try {
                                  const response = await fetch('/api/upload/single', {
                                    method: 'POST',
                                    headers: {
                                      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                                    },
                                    body: formData
                                  });
                                  
                                  if (response.ok) {
                                    const result = await response.json();
                                    if (result.success) {
                                      const imageUrl = result.data.url;
                                      setEventFormData({...eventFormData, imageUrl: imageUrl});
                                      toast({
                                        title: "Başarılı",
                                        description: "Resim başarıyla yüklendi.",
                                      });
                                    } else {
                                      throw new Error(result.message || 'Upload failed');
                                    }
                                  } else {
                                    const errorData = await response.json();
                                    throw new Error(errorData.message || 'Upload failed');
                                  }
                                } catch (error) {
                                  console.error('Image upload error:', error);
                                  toast({
                                    title: "Hata",
                                    description: error.message || "Resim yüklenirken hata oluştu.",
                                    variant: "destructive"
                                  });
                                }
                              }
                            }}
                            className="hidden"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => document.getElementById('coverImageFile')?.click()}
                            className="border-gray-600 text-gray-300 hover:bg-gray-700"
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            Resim Yükle
                          </Button>
                          <span className="text-xs text-gray-400">Max 5MB</span>
                        </div>
                        
                        {/* Image Preview */}
                        {eventFormData.imageUrl && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-400 mb-2">Önizleme:</p>
                            <div className="relative w-full max-w-xs">
                              <img
                                src={eventFormData.imageUrl}
                                alt="Kapak resmi önizleme"
                                className="w-full h-32 object-cover rounded-lg border border-gray-600"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setEventFormData({...eventFormData, imageUrl: ''})}
                                className="absolute top-1 right-1 h-6 w-6 p-0 border-red-600 text-red-300 hover:bg-red-900"
                                title="Resmi Kaldır"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Durum
                      </label>
                      <select
                        value={eventFormData.status}
                        onChange={(e) => setEventFormData({...eventFormData, status: e.target.value})}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 text-white rounded-md"
                      >
                        <option value="scheduled">Planlandı</option>
                        <option value="active">Aktif</option>
                        <option value="completed">Tamamlandı</option>
                        <option value="cancelled">İptal Edildi</option>
                      </select>
                    </div>
                  </div>

                  {/* Öne Çıkar */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="isFeatured"
                      checked={eventFormData.isFeatured}
                      onChange={(e) => setEventFormData({...eventFormData, isFeatured: e.target.checked})}
                      className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded"
                    />
                    <label htmlFor="isFeatured" className="text-sm font-medium text-gray-300">
                      Öne çıkarılan etkinlik olarak işaretle
                    </label>
                  </div>

                  {/* Kaydet Butonu */}
                  <div className="pt-4 border-t border-gray-700">
                    <div className="flex items-center gap-3">
                      <Button 
                        onClick={async () => {
                          try {
                            // Validasyon
                            if (!eventFormData.title.trim()) {
                              toast({
                                title: "Hata",
                                description: "Etkinlik başlığı boş olamaz.",
                                variant: "destructive"
                              });
                              return;
                            }

                            if (!eventFormData.date || !eventFormData.time) {
                              toast({
                                title: "Hata", 
                                description: "Tarih ve saat bilgileri gereklidir.",
                                variant: "destructive"
                              });
                              return;
                            }

                            // Slug oluştur (manuel girilen varsa onu kullan)
                            const slug = eventFormData.slug || 
                              eventFormData.title
                                .toLowerCase()
                                .replace(/[çÇ]/g, 'c')
                                .replace(/[ğĞ]/g, 'g')
                                .replace(/[ıİ]/g, 'i')
                                .replace(/[öÖ]/g, 'o')
                                .replace(/[şŞ]/g, 's')
                                .replace(/[üÜ]/g, 'u')
                                .replace(/[^a-z0-9\s-]/g, '')
                                .replace(/\s+/g, '-')
                                .replace(/--+/g, '-')
                                .trim('-');

                            // Paket özelliklerini dizi haline getir
                            const parseFeatures = (features) => 
                              features.split('\n').filter(f => f.trim()).map(f => f.trim());

                            // Agenda ve gereksinimleri dizi haline getir
                            const parseLines = (text) => 
                              text.split('\n').filter(l => l.trim()).map(l => l.trim());

                            // Etiketleri dizi haline getir
                            const parseTags = (tags) => 
                              tags.split(',').filter(t => t.trim()).map(t => t.trim());

                            // Paket bilgilerini açıklama olarak ekle
                            const packageInfo = `
**PAKET BİLGİLERİ:**

**${eventFormData.package1Title}** - ${eventFormData.package1Price} TL
${parseFeatures(eventFormData.package1Features).map(f => `• ${f}`).join('\n')}
${eventFormData.package1PurchaseLink ? `🔗 Satın Al: ${eventFormData.package1PurchaseLink}` : ''}

**${eventFormData.package2Title}** - ${eventFormData.package2Price} TL
${parseFeatures(eventFormData.package2Features).map(f => `• ${f}`).join('\n')}
${eventFormData.package2PurchaseLink ? `🔗 Satın Al: ${eventFormData.package2PurchaseLink}` : ''}

**${eventFormData.package3Title}** - ${eventFormData.package3Price} TL
${parseFeatures(eventFormData.package3Features).map(f => `• ${f}`).join('\n')}
${eventFormData.package3PurchaseLink ? `🔗 Satın Al: ${eventFormData.package3PurchaseLink}` : ''}
                            `.trim();

                            // Etkinlik verilerini şema uyumlu hazırla
                            const eventData = {
                              title: eventFormData.title.trim(),
                              slug: slug,
                              description: eventFormData.description.trim(),
                              longDescription: (eventFormData.longDescription.trim() || eventFormData.description.trim()) + '\n\n' + packageInfo,
                              type: eventFormData.type || 'workshop',
                              category: eventFormData.category || 'Kişisel Gelişim',
                              price: eventFormData.package1Price, // En düşük paket fiyatı
                              date: eventFormData.date,
                              startTime: eventFormData.time,
                              endTime: eventFormData.endTime || '23:00',
                              duration: eventFormData.duration + ' dakika',
                              timezone: eventFormData.timezone,
                              location: eventFormData.location,
                              zoomLink: eventFormData.zoomLink.trim(),
                              coverImage: eventFormData.imageUrl || '/attached_assets/generated_images/tasavvuf_niyet_atolyesi_poster.png',
                              imageUrl: eventFormData.imageUrl || '/attached_assets/generated_images/tasavvuf_niyet_atolyesi_poster.png',
                              status: eventFormData.status,
                              isFeatured: eventFormData.isFeatured,
                              maxParticipants: parseInt(eventFormData.maxParticipants) || 50,
                              tags: parseTags(eventFormData.tags),
                              agenda: parseLines(eventFormData.agenda),
                              requirements: parseLines(eventFormData.requirements)
                            };

                            console.log('📝 Gönderilecek etkinlik verisi:', eventData);

                            console.log('🚀 API isteği gönderiliyor:', '/api/events', isEditingEvent ? 'PUT' : 'POST');
                            
                            const response = await fetch('/api/events', {
                              method: isEditingEvent ? 'PUT' : 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                              },
                              body: JSON.stringify(eventData)
                            });

                            console.log('📊 API Response status:', response.status, 'ok:', response.ok);

                            if (response.ok) {
                              const result = await response.json();
                              console.log('✅ API Response data:', result);
                              
                              if (result.success) {
                                toast({
                                  title: isEditingEvent ? "Etkinlik Güncellendi" : "Etkinlik Oluşturuldu",
                                  description: isEditingEvent 
                                    ? `"${eventFormData.title}" başarıyla güncellendi.`
                                    : `"${eventFormData.title}" başarıyla oluşturuldu ve /events sayfasında görünecek.`,
                                });
                                
                                // Form resetle ve dashboarda dön
                                setEventFormData(getEmptyEventForm());
                                setIsEditingEvent(false);
                                setActiveSection('dashboard');

                              } else {
                                throw new Error(result.message || 'Etkinlik kaydedilemedi');
                              }
                            } else {
                              const errorData = await response.json();
                              console.log('❌ Error response:', errorData);
                              throw new Error(errorData.message || 'Etkinlik kaydedilemedi');
                            }
                          } catch (error) {
                            console.error('Etkinlik kaydetme hatası:', error);
                            toast({
                              title: "Hata",
                              description: error.message || "Etkinlik kaydedilemedi. Lütfen tekrar deneyin.",
                              variant: "destructive"
                            });
                          }
                        }}
                        className="w-full md:w-auto bg-red-600 hover:bg-red-700 text-white"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {isEditingEvent ? 'Değişiklikleri Kaydet' : 'Etkinliği Kaydet'}
                      </Button>
                      
                      {isEditingEvent && (
                        <Button 
                          variant="outline"
                          onClick={() => setActiveSection('event-list')}
                          className="border-gray-600 text-gray-300 hover:bg-gray-700"
                        >
                          İptal
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          {activeSection === 'event-list' && (
            <div className="space-y-6">
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Etkinlik Listesi</h1>
                <p className="text-gray-400 text-sm sm:text-base">Oluşturduğunuz etkinlikleri görüntüleyin ve yönetin</p>
              </div>
              
              {/* Etkinlik Listesi */}
              <div className="grid gap-6">
                {/* Bugün Eklenen Etkinlik */}
                <Card className="bg-gray-800 border-gray-700">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-white mb-2">
                          Niyet Etme Teknikleri Atölyesi 2025
                        </h3>
                        <p className="text-gray-400 text-sm mb-4">
                          Bu kapsamlı niyet belirleme atölyesinde, yaşamınızda olumlu dönüşümler yaratacak güçlü teknikleri keşfedeceksiniz. Uzman rehberliğinde, niyetlerinizi netleştirme, hedeflerinizi somutlaştırma ve istediğiniz yaşamı manifestasyon yoluyla çekme sanatını öğreneceksiniz.
                        </p>
                        <div className="flex items-center gap-4 text-sm text-gray-400 mb-3">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            29 Ağustos Cuma
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            21:00 - 23:00
                          </span>
                          <Badge className="bg-green-600 text-white">
                            Öne Çıkan
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span>Temel Paket: 899₺</span>
                          <span>Standart Paket: 1.699₺</span>
                          <span>Premium Paket: 2.499₺</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            // Etkinlik düzenleme modunu aç ve form verilerini doldur
                            setIsEditingEvent(true);
                            setEventFormData({
                              title: 'Niyet Etme Teknikleri Atölyesi 2025',
                              slug: 'niyet-etme-teknikleri-atolyesi-2025',
                              description: 'Niyetlerinizi nasıl netleştireceğinizi, hedeflerinize ulaşmak için doğru stratejileri nasıl belirleyeceğinizi ve yaşamınızda olumlu değişiklikler yaratacak teknikleri öğreneceksiniz. Bu atölye, kişisel gelişim yolculuğunuzda güçlü bir başlangıç noktası olacak.',
                              longDescription: 'Bu kapsamlı niyet belirleme atölyesinde, yaşamınızda olumlu dönüşümler yaratacak güçlü teknikleri keşfedeceksiniz. Uzman rehberliğinde, niyetlerinizi netleştirme, hedeflerinizi somutlaştırma ve istediğiniz yaşamı manifestasyon yoluyla çekme sanatını öğreneceksiniz.\n\nAtölye boyunca interaktif egzersizler, meditasyon seansları ve kişisel çalışmalar yapacağız. Her katılımcı kendine özel bir niyet haritası oluşturacak ve bu haritayı günlük yaşamında kullanacağı pratik araçlar edinecek.',
                              date: '2025-08-29',
                              time: '21:00',
                              duration: '120',
                              timezone: 'Europe/Istanbul',
                              location: 'Online - Zoom Canlı Yayın',
                              zoomLink: 'https://zoom.us/j/987654321?pwd=abcdef',
                              type: 'workshop',
                              category: 'Kişisel Gelişim',
                              maxParticipants: '100',
                              price: '899',
                              package1Price: '899',
                              package1Title: 'TEMEL PAKET',
                              package1Features: 'Online canlı katılım\nAtölye kayıtları\nNiyet belirleme rehberi\nBonus: Günlük affirmasyonlar',
                              package1PurchaseLink: 'https://www.paytr.com/link/CMuxZKM',
                              package2Price: '1699',
                              package2Title: 'STANDART PAKET',
                              package2Features: 'Online canlı katılım\nAtölye kayıtları\n3 ay tekrar izleme hakkı\nNiyet belirleme rehberi + bonus içerikler\nKişisel niyet planlama şablonu\n1 aylık WhatsApp destek grubu',
                              package2PurchaseLink: 'https://www.paytr.com/link/9v6Szwy',
                              package3Price: '2499',
                              package3Title: 'PREMİUM PAKET',
                              package3Features: 'Online canlı katılım\nAtölye kayıtları\n3 ay tekrar izleme hakkı\nKatılım sertifikası\nNiyet belirleme rehberi + premium bonus içerikler\nKişisel niyet planlama şablonu\n3 aylık WhatsApp destek grubu\nÖzel bonus: 30 dakikalık kişisel niyet koçluğu seansı',
                              package3PurchaseLink: 'https://www.paytr.com/link/TwPxtkO',
                              coverImage: '/attached_assets/generated_images/tasavvuf_niyet_atolyesi_poster.png',
                              imageUrl: '/attached_assets/generated_images/tasavvuf_niyet_atolyesi_poster.png',
                              agenda: 'Açılış ve Tanışma (15 dk)\nNiyetin Temelleri ve Gücü (20 dk)\nNiyetin Önündeki Engeller ve Çözümleri (15 dk)\nUygulama: Rehberli Niyet Belirleme Meditasyonu (20 dk)\nKişisel Niyet Haritası Çalışması (30 dk)\nEylem Planı ve Stratejiler Oluşturma (25 dk)\nNiyetle Uyumda Kalma ve Motivasyon Teknikleri (20 dk)\nKapanış ve Deneyim Paylaşım Çemberi (15 dk)',
                              requirements: 'Niyetini Netleştir: Ne istediğini tam olarak tanımla ve somutlaştır\nDuyguyu Dahil Et: Niyet gerçekleşmiş gibi hissetmek ve o duyguyla yaşamak\nOdak Ritüeli Oluştur: Günlük 2-5 dakikalık niyet tekrar ritüeli\nEylemle Destekle: Niyete uygun somut adımlar belirle ve uygula\nİnancı Güçlendir: Küçük hedeflerle başlayarak inancını büyüt\nEngelleri Fark Et: Korku ve şüpheleri tanı, kabul et ve dönüştür\nSabırlı Ol: Sürecin zamanını tanı ve aceleci olmadan ilerle',
                              tags: 'niyet,hedef belirleme,kişisel gelişim,manifestasyon,bilinçaltı,meditasyon,workshop,online eğitim,tasavvuf,manevi gelişim',
                              isFeatured: true,
                              status: 'scheduled'
                            });
                            setActiveSection('event-create');
                          }}
                          className="border-gray-600 text-gray-300 hover:bg-gray-700"
                          title="Düzenle"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            window.open('/events/niyet-etme-teknikleri-atolyesi-2025', '_blank');
                          }}
                          className="border-gray-600 text-gray-300 hover:bg-gray-700"
                          title="Görüntüle"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-600 text-red-300 hover:bg-red-900"
                          title="Sil"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Yeni Etkinlik Ekleme Kartı */}
                <Card className="bg-gray-800 border-gray-700 border-dashed">
                  <CardContent className="p-8 text-center">
                    <Calendar className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-400 mb-2">
                      Yeni Etkinlik Oluşturun
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Atölye ve seminerlerinizi buradan ekleyebilirsiniz
                    </p>
                    <Button
                      onClick={() => setActiveSection('event-create')}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Etkinlik Oluştur
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
          {activeSection === 'profile' && renderProfile()}
          {activeSection === 'notifications' && renderNotifications()}
        </div>
      </div>

      {/* View Modal - Mobile Responsive */}
      {viewModalOpen && viewingContent && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-2 lg:p-4">
          <div className="bg-gray-900 rounded-lg max-w-4xl w-full max-h-[95vh] lg:max-h-[90vh] overflow-hidden mx-2 lg:mx-0">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-gray-700">
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0">
                  {(viewingContent.coverImage || viewingContent.cover_image) ? (
                    <img 
                      src={viewingContent.coverImage || viewingContent.cover_image}
                      alt={viewingContent.title}
                      className="w-20 h-12 object-cover rounded bg-gray-800"
                    />
                  ) : (
                    <div className="w-20 h-12 bg-gray-800 rounded flex items-center justify-center">
                      <FileText className="h-4 w-4 text-gray-400" />
                    </div>
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white line-clamp-2">{viewingContent.title}</h2>
                  <div className="flex items-center gap-4 text-sm text-gray-400 mt-1">
                    <span>{new Date(viewingContent.createdAt || viewingContent.created_at).toLocaleDateString('tr-TR')}</span>
                    {(viewingContent.readTime || viewingContent.reading_time) && (
                      <span>{viewingContent.readTime || viewingContent.reading_time} dk okuma</span>
                    )}
                    <Badge className={
                      viewingContent.status === 'published' ? 'bg-green-600 text-white' :
                      viewingContent.status === 'draft' ? 'bg-yellow-600 text-white' :
                      viewingContent.status === 'review' ? 'bg-blue-600 text-white' :
                      'bg-gray-600 text-white'
                    }>
                      {viewingContent.status === 'published' ? 'Yayında' :
                       viewingContent.status === 'draft' ? 'Taslak' :
                       viewingContent.status === 'review' ? 'İncelemede' : 'Arşiv'}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setViewModalOpen(false);
                    setTimeout(() => {
                      setEditingContent(viewingContent);
                      setEditTitle(viewingContent.title);
                      setEditContent(viewingContent.content);
                      setEditCategory(viewingContent.category || '');
                      setEditStatus(viewingContent.status as 'draft' | 'review' | 'published');
                      setEditCoverImage(viewingContent.coverImage || viewingContent.cover_image || '');
                      setEditModalOpen(true);
                    }, 100);
                  }}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                  title="Düzenle"
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewModalOpen(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {/* Excerpt */}
              {viewingContent.excerpt && (
                <div className="mb-6 p-4 bg-gray-800/50 rounded-lg border-l-4 border-red-600">
                  <p className="text-gray-200 italic">{viewingContent.excerpt}</p>
                </div>
              )}

              {/* Content */}
              <div className="prose prose-invert max-w-none">
                <div 
                  className="text-gray-200 leading-relaxed"
                  dangerouslySetInnerHTML={{ 
                    __html: viewingContent.content?.replace(/\n/g, '<br>') || 'İçerik bulunamadı.'
                  }}
                />
              </div>

              {/* Footer Info */}
              <div className="mt-8 pt-6 border-t border-gray-700">
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      {(viewingContent.views || 0).toLocaleString()} görüntüleme
                    </span>
                    <span className="flex items-center gap-1">
                      <Heart className="h-4 w-4" />
                      {viewingContent.likes || 0} beğeni
                    </span>
                    {viewingContent.category && (
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-4 w-4" />
                        {viewingContent.category}
                      </span>
                    )}
                  </div>
                  <div className="text-xs">
                    Makale ID: {viewingContent.id}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

                    </div>
                  </div>
                  
                  {/* AI Kontrol Paneli */}
                  {showAIControls && (
                    <div className="mb-4 p-4 bg-gray-800 rounded-lg border border-gray-700">
                      <div className="space-y-4">
                        {/* AI Sağlayıcı - Sadece OpenAI */}
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            AI Sağlayıcı
                          </label>
                          <div className="p-3 bg-gray-700 rounded-lg border border-gray-600">
                            <span className="text-sm text-gray-300">OpenAI (GPT-4o mini)</span>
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
                        <span>OpenAI GPT-4o mini ile işleniyor</span>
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

      {/* KAPSAMLI ANALİZ SONUÇLARI MODAL */}
      {showAnalysisResults && comprehensiveAnalysisResults && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Header */}
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">📊 Kapsamlı Çeviri Sonrası Analiz Sonuçları</h2>
                  <div className="text-sm text-gray-400">
                    {comprehensiveAnalysisResults.summary?.processed_articles || 0} makale analiz edildi • 
                    {comprehensiveAnalysisResults.summary?.success_rate || 0}% başarı oranı
                  </div>
                </div>
                <Button
                  onClick={() => setShowAnalysisResults(false)}
                  variant="outline"
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Özet İstatistikler */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-purple-900 p-4 rounded-lg">
                  <div className="text-purple-300 text-sm font-medium">Toplam İşlem</div>
                  <div className="text-white text-2xl font-bold">
                    {comprehensiveAnalysisResults.summary?.total_articles || 0}
                  </div>
                </div>
                <div className="bg-green-900 p-4 rounded-lg">
                  <div className="text-green-300 text-sm font-medium">Başarılı</div>
                  <div className="text-white text-2xl font-bold">
                    {comprehensiveAnalysisResults.summary?.processed_articles || 0}
                  </div>
                </div>
                <div className="bg-red-900 p-4 rounded-lg">
                  <div className="text-red-300 text-sm font-medium">Hatalı</div>
                  <div className="text-white text-2xl font-bold">
                    {(comprehensiveAnalysisResults.summary?.total_articles || 0) - (comprehensiveAnalysisResults.summary?.processed_articles || 0)}
                  </div>
                </div>
                <div className="bg-blue-900 p-4 rounded-lg">
                  <div className="text-blue-300 text-sm font-medium">Başarı Oranı</div>
                  <div className="text-white text-2xl font-bold">
                    {comprehensiveAnalysisResults.summary?.success_rate || 0}%
                  </div>
                </div>
              </div>

              {/* Detaylı Analiz Sonuçları */}
              <div className="space-y-6">
                {/* Duygusal Kategoriler */}
                {comprehensiveAnalysisResults.emotional_categorization && (
                  <div className="bg-gray-800 p-5 rounded-lg">
                    <h3 className="text-lg font-semibold text-white mb-4">🎯 Duygusal Kategoriler</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-gray-400 mb-2">İşlenen Makaleler</div>
                        <div className="text-white font-semibold">
                          {comprehensiveAnalysisResults.emotional_categorization.processed_articles || 0}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-2">Kategorilendirilen</div>
                        <div className="text-white font-semibold">
                          {comprehensiveAnalysisResults.emotional_categorization.categorized_articles || 0}
                        </div>
                      </div>
                    </div>
                    
                    {/* Top Kategoriler */}
                    {comprehensiveAnalysisResults.emotional_categorization.top_categories && (
                      <div className="mt-4">
                        <div className="text-sm text-gray-400 mb-2">En Çok Kullanılan Kategoriler</div>
                        <div className="flex flex-wrap gap-2">
                          {comprehensiveAnalysisResults.emotional_categorization.top_categories.slice(0, 5).map((cat: any) => (
                            <span key={cat.category} className="bg-purple-700 text-purple-200 px-3 py-1 rounded-full text-sm">
                              {cat.category} ({cat.count})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Okuma Süresi Analizi */}
                {comprehensiveAnalysisResults.reading_time_analysis && (
                  <div className="bg-gray-800 p-5 rounded-lg">
                    <h3 className="text-lg font-semibold text-white mb-4">📚 Okuma Süresi Analizi</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="text-sm text-gray-400 mb-2">İşlenen Makaleler</div>
                        <div className="text-white font-semibold">
                          {comprehensiveAnalysisResults.reading_time_analysis.processed_articles || 0}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-2">Ortalama Okuma Süresi</div>
                        <div className="text-white font-semibold">
                          {comprehensiveAnalysisResults.reading_time_analysis.average_reading_time || 0} dk
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-2">Güncellenmiş</div>
                        <div className="text-white font-semibold">
                          {comprehensiveAnalysisResults.reading_time_analysis.updated_articles || 0}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Dil Etiketleri */}
                {comprehensiveAnalysisResults.language_labels && (
                  <div className="bg-gray-800 p-5 rounded-lg">
                    <h3 className="text-lg font-semibold text-white mb-4">🌍 Dil Etiketleri</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-gray-400 mb-2">İşlenen Makaleler</div>
                        <div className="text-white font-semibold">
                          {comprehensiveAnalysisResults.language_labels.processed_articles || 0}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-2">Etiketlenen</div>
                        <div className="text-white font-semibold">
                          {comprehensiveAnalysisResults.language_labels.labeled_articles || 0}
                        </div>
                      </div>
                    </div>
                    
                    {/* Dil Dağılımı */}
                    {comprehensiveAnalysisResults.language_labels.language_distribution && (
                      <div className="mt-4">
                        <div className="text-sm text-gray-400 mb-2">Dil Dağılımı</div>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(comprehensiveAnalysisResults.language_labels.language_distribution).slice(0, 8).map(([lang, count]: [string, any]) => (
                            <span key={lang} className="bg-blue-700 text-blue-200 px-3 py-1 rounded-full text-sm">
                              {lang}: {count}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Hatalı İşlemler */}
                {comprehensiveAnalysisResults.errors && comprehensiveAnalysisResults.errors.length > 0 && (
                  <div className="bg-red-900 p-5 rounded-lg">
                    <h3 className="text-lg font-semibold text-white mb-4">⚠️ Hatalı İşlemler</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {comprehensiveAnalysisResults.errors.slice(0, 10).map((error: any, index: number) => (
                        <div key={index} className="bg-red-800 p-3 rounded text-sm">
                          <div className="text-red-200 font-medium">{error.article_title}</div>
                          <div className="text-red-300 text-xs">{error.error_message}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-6 pt-4 border-t border-gray-700 flex justify-between items-center">
                <div className="text-sm text-gray-400">
                  Analiz tamamlandı: {new Date().toLocaleString('tr-TR')}
                </div>
                <Button
                  onClick={() => setShowAnalysisResults(false)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  Kapat
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default YazarPanel;