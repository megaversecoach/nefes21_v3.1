import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { 
  Settings, 
  Save,
  Eye,
  Upload,
  Image,
  Video,
  Music,
  FileText,
  Link as LinkIcon,
  Plus,
  Trash2,
  Edit,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Home,
  ChevronRight,
  Monitor,
  Smartphone,
  Globe,
  Calendar,
  MapPin,
  Users,
  DollarSign,
  Star
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import PageNavigation from "@/components/PageNavigation";

interface ContentItem {
  id: string;
  title: string;
  content: string;
  coverImage?: string;
  mediaType: 'text' | 'video' | 'audio';
  mediaUrl?: string;
  isExternalMedia: boolean;
  status: 'draft' | 'review' | 'published' | 'archived';
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

interface EventItem {
  id: string;
  title: string;
  description: string;
  longDescription?: string;
  coverImage?: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  price: number;
  maxParticipants: number;
  currentParticipants: number;
  status: 'draft' | 'published' | 'cancelled' | 'completed';
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export default function AuthorPanel() {
  const [activeTab, setActiveTab] = useState('overview');
  
  // Upload progress state
  const [uploadProgress, setUploadProgress] = useState<{
    fileName: string;
    progress: number;
    status: 'uploading' | 'completed' | 'error';
  }[]>([]);
  
  // Series settings state
  const [seriesSettings, setSeriesSettings] = useState({
    title: '',
    category: '',
    description: ''
  });
  const [editingContent, setEditingContent] = useState<ContentItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Content form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    coverImage: '',
    mediaType: 'text' as 'text' | 'video' | 'audio',
    mediaUrl: '',
    isExternalMedia: false,
    status: 'draft' as 'draft' | 'review' | 'published' | 'archived',
    category: '',
    tags: [] as string[]
  });

  // Event form state - referans: event-detail.tsx EventDetail interface
  const [eventFormData, setEventFormData] = useState({
    title: '',
    description: '',
    longDescription: '',
    coverImage: '',
    date: '',
    startTime: '',
    endTime: '',
    duration: '',
    type: 'workshop' as 'live' | 'recorded' | 'workshop',
    location: '',
    price: 0,
    maxParticipants: 0,
    status: 'draft' as 'draft' | 'published' | 'cancelled' | 'completed',
    category: '',
    tags: [] as string[],
    agenda: [] as string[],
    requirements: [] as string[],
    zoomLink: '',
    slug: ''
  });

  // Fetch real content data from API for current author
  const { data: contentArticles = [], isLoading } = useQuery({
    queryKey: ['/api/author/contents'],
    queryFn: async () => {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/author/contents', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const result = await response.json();
      return result.data || [];
    }
  });

  // Fetch real event data from API for current author
  const { data: authorEvents = [], isLoading: isEventsLoading } = useQuery({
    queryKey: ['/api/author/events'],
    queryFn: async () => {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/author/events', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const result = await response.json();
      return result.data || [];
    }
  });

  // Calculate real content statistics
  const contentStats = {
    totalContent: contentArticles.length,
    published: contentArticles.filter((item: any) => item.status === 'published').length,
    drafts: contentArticles.filter((item: any) => item.status === 'draft').length,
    inReview: contentArticles.filter((item: any) => item.status === 'review').length,
    views: contentArticles.reduce((sum: number, item: any) => sum + (item.views || 0), 0),
    likes: contentArticles.reduce((sum: number, item: any) => sum + (item.likes || 0), 0)
  };

  // Calculate real event statistics
  const eventStats = {
    totalEvents: authorEvents.length,
    published: authorEvents.filter((item: any) => item.status === 'published').length,
    drafts: authorEvents.filter((item: any) => item.status === 'draft').length,
    cancelled: authorEvents.filter((item: any) => item.status === 'cancelled').length,
    completed: authorEvents.filter((item: any) => item.status === 'completed').length,
    totalParticipants: authorEvents.reduce((sum: number, item: any) => sum + (item.current_participants || 0), 0)
  };

  // Transform API data to match ContentItem interface
  const transformedContentItems: ContentItem[] = contentArticles.map((article: any) => ({
    id: article.id || article.uuid,
    title: article.title || 'Başlıksız',
    content: article.summary || article.content || '',
    coverImage: article.cover_image || article.coverImage,
    mediaType: article.media_type || 'text',
    mediaUrl: article.media_url || '',
    isExternalMedia: article.is_external_media || false,
    status: article.status || 'draft',
    category: article.category || 'Genel',
    tags: (article.tags && Array.isArray(article.tags)) ? article.tags : [],
    createdAt: article.created_at || article.createdAt || new Date().toISOString(),
    updatedAt: article.updated_at || article.updatedAt || new Date().toISOString(),
    publishedAt: article.published_at || article.publishedAt
  }));

  // Transform API data to match EventItem interface
  const transformedEventItems: EventItem[] = authorEvents.map((event: any) => ({
    id: event.id || event.uuid,
    title: event.title || 'Başlıksız Etkinlik',
    description: event.description || '',
    longDescription: event.long_description || event.longDescription,
    coverImage: event.cover_image || event.coverImage,
    date: event.date || '',
    startTime: event.start_time || event.startTime || '',
    endTime: event.end_time || event.endTime || '',
    location: event.location || '',
    price: event.price || 0,
    maxParticipants: event.max_participants || event.maxParticipants || 0,
    currentParticipants: event.current_participants || event.currentParticipants || 0,
    status: event.status || 'draft',
    tags: (event.tags && Array.isArray(event.tags)) ? event.tags : [],
    createdAt: event.created_at || event.createdAt || new Date().toISOString(),
    updatedAt: event.updated_at || event.updatedAt || new Date().toISOString()
  }));

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published': return 'text-green-600';
      case 'review': return 'text-yellow-600';
      case 'draft': return 'text-blue-600';
      case 'archived': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'published': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'review': return <Clock className="w-4 h-4 text-yellow-600" />;
      case 'draft': return <Edit className="w-4 h-4 text-blue-600" />;
      case 'archived': return <XCircle className="w-4 h-4 text-gray-600" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-600" />;
    }
  };

  const handleSaveContent = async () => {
    try {
      // API call would go here
      toast({
        title: "İçerik Kaydedildi",
        description: "İçeriğiniz başarıyla kaydedildi.",
      });
      setIsCreating(false);
      setEditingContent(null);
      // Reset form
      setFormData({
        title: '',
        content: '',
        coverImage: '',
        mediaType: 'text',
        mediaUrl: '',
        isExternalMedia: false,
        status: 'draft',
        category: '',
        tags: []
      });
    } catch (error) {
      toast({
        title: "Hata",
        description: "İçerik kaydedilirken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  const startEditing = (content: ContentItem) => {
    setEditingContent(content);
    setFormData({
      title: content.title,
      content: content.content,
      coverImage: content.coverImage || '',
      mediaType: content.mediaType,
      mediaUrl: content.mediaUrl || '',
      isExternalMedia: content.isExternalMedia,
      status: content.status,
      category: content.category,
      tags: content.tags
    });
    setActiveTab('editor');
  };

  const startCreating = () => {
    setIsCreating(true);
    setEditingContent(null);
    setFormData({
      title: '',
      content: '',
      coverImage: '',
      mediaType: 'text',
      mediaUrl: '',
      isExternalMedia: false,
      status: 'draft',
      category: '',
      tags: []
    });
    setActiveTab('editor');
  };

  const startCreatingEvent = () => {
    setIsCreatingEvent(true);
    setEditingEvent(null);
    setEventFormData({
      title: '',
      description: '',
      longDescription: '',
      coverImage: '',
      date: '',
      startTime: '',
      endTime: '',
      duration: '',
      type: 'workshop',
      location: '',
      price: 0,
      maxParticipants: 0,
      status: 'draft',
      category: '',
      tags: [],
      agenda: [],
      requirements: [],
      zoomLink: '',
      slug: ''
    });
    setActiveTab('events');
  };

  const startEditingEvent = (event: EventItem) => {
    setEditingEvent(event);
    setEventFormData({
      title: event.title,
      description: event.description,
      longDescription: event.longDescription || '',
      coverImage: event.coverImage || '',
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      duration: (event as any).duration || '',
      type: (event as any).type || 'workshop',
      location: event.location,
      price: event.price,
      maxParticipants: event.maxParticipants,
      status: event.status,
      category: (event as any).category || '',
      tags: event.tags,
      agenda: (event as any).agenda || [],
      requirements: (event as any).requirements || [],
      zoomLink: (event as any).zoomLink || '',
      slug: (event as any).slug || ''
    });
    setActiveTab('events');
  };

  const handleSaveEvent = async () => {
    try {
      const token = localStorage.getItem('authToken');
      
      // API'ye gönderilecek veri
      const eventData = {
        ...eventFormData,
        // JSON array formatına çevir
        tags: JSON.stringify(eventFormData.tags),
        agenda: JSON.stringify(eventFormData.agenda),
        requirements: JSON.stringify(eventFormData.requirements)
      };

      const response = await fetch('/api/author/events', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(eventData)
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast({
          title: "Etkinlik Kaydedildi",
          description: "Etkinliğiniz başarıyla kaydedildi.",
        });
        
        // Query cache'i güncelle
        queryClient.invalidateQueries({ queryKey: ['/api/author/events'] });
        
        setIsCreatingEvent(false);
        setEditingEvent(null);
        
        // Reset form
        setEventFormData({
          title: '',
          description: '',
          longDescription: '',
          coverImage: '',
          date: '',
          startTime: '',
          endTime: '',
          duration: '',
          type: 'workshop',
          location: '',
          price: 0,
          maxParticipants: 0,
          status: 'draft',
          category: '',
          tags: [],
          agenda: [],
          requirements: [],
          zoomLink: '',
          slug: ''
        });
      } else {
        throw new Error(result.message || 'API hatası');
      }
    } catch (error) {
      console.error('Event save error:', error);
      toast({
        title: "Hata",
        description: "Etkinlik kaydedilirken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  // Bulk upload handler
  const handleBulkUpload = async (files: File[]) => {
    if (files.length === 0) {
      toast({
        title: "Dosya Seçilmedi",
        description: "Lütfen yüklemek istediğiniz dosyaları seçin.",
        variant: "destructive"
      });
      return;
    }

    // Initialize progress tracking
    const initialProgress = files.map(file => ({
      fileName: file.name,
      progress: 0,
      status: 'uploading' as const
    }));
    setUploadProgress(initialProgress);

    const formData = new FormData();
    
    // Add series settings
    formData.append('seriesTitle', seriesSettings.title || 'Yeni Podcast Serisi');
    formData.append('seriesCategory', seriesSettings.category || 'kisisel-gelisim');
    formData.append('seriesDescription', seriesSettings.description || '');
    
    // Add all files
    files.forEach((file, index) => {
      formData.append(`files`, file);
    });

    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        toast({
          title: "Yetkilendirme Hatası",
          description: "Oturum süresi dolmuş. Lütfen tekrar giriş yapın.",
          variant: "destructive"
        });
        return;
      }

      console.log(`🚀 Starting bulk upload for ${files.length} files...`);
      
      const response = await fetch('/api/upload-podcast-bulk', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        // Update progress to completed
        setUploadProgress(prev => prev.map(item => ({
          ...item,
          progress: 100,
          status: 'completed' as const
        })));

        toast({
          title: "Upload Başarılı",
          description: `${files.length} dosya başarıyla yüklendi.`,
          variant: "default"
        });

        // Refresh content list
        queryClient.invalidateQueries({ queryKey: ['/api/podcast-series'] });
        
      } else {
        throw new Error(result.message || 'Upload failed');
      }
      
    } catch (error) {
      console.error('Upload error:', error);
      
      // Update progress to error
      setUploadProgress(prev => prev.map(item => ({
        ...item,
        status: 'error' as const
      })));

      toast({
        title: "Upload Hatası",
        description: error instanceof Error ? error.message : 'Dosya yükleme sırasında bir hata oluştu.',
        variant: "destructive"
      });
    }
  };

  // Render Overview Tab
  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Toplam İçerik</CardDescription>
            <CardTitle className="text-2xl text-blue-600">{contentStats.totalContent}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Yayınlanan</CardDescription>
            <CardTitle className="text-2xl text-green-600">{contentStats.published}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Taslaklar</CardDescription>
            <CardTitle className="text-2xl text-orange-600">{contentStats.drafts}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>İncelemede</CardDescription>
            <CardTitle className="text-2xl text-yellow-600">{contentStats.inReview}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Görüntülenme</CardDescription>
            <CardTitle className="text-2xl text-purple-600">{contentStats.views.toLocaleString()}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Beğeni</CardDescription>
            <CardTitle className="text-2xl text-pink-600">{contentStats.likes}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Hızlı İşlemler</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button onClick={startCreating} className="h-24 flex flex-col items-center space-y-2">
              <Plus className="w-8 h-8" />
              <span>Yeni İçerik Oluştur</span>
            </Button>
            <Button variant="outline" onClick={() => setActiveTab('content')} className="h-24 flex flex-col items-center space-y-2">
              <FileText className="w-8 h-8" />
              <span>İçeriklerimi Görüntüle</span>
            </Button>
            <Button variant="outline" className="h-24 flex flex-col items-center space-y-2">
              <Eye className="w-8 h-8" />
              <span>İstatistikleri Görüntüle</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Content */}
      <Card>
        <CardHeader>
          <CardTitle>Son İçerikler</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transformedContentItems.slice(0, 3).map((item: any) => (
              <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  {getStatusIcon(item.status)}
                  <div>
                    <h3 className="font-medium">{item.title}</h3>
                    <p className="text-sm text-slate-500">
                      {formatDate(item.updatedAt)} • {item.category}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="outline" className={getStatusColor(item.status)}>
                    {item.status}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => startEditing(item)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Render Content Management Tab
  const renderContentManagement = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">İçerik Yönetimi</h2>
        <Button onClick={startCreating}>
          <Plus className="w-4 h-4 mr-2" />
          Yeni İçerik
        </Button>
      </div>

      {/* Filters */}
      <div className="flex space-x-4">
        <Select>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Durum" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tümü</SelectItem>
            <SelectItem value="published">Yayınlanan</SelectItem>
            <SelectItem value="draft">Taslak</SelectItem>
            <SelectItem value="review">İncelemede</SelectItem>
            <SelectItem value="archived">Arşivlenen</SelectItem>
          </SelectContent>
        </Select>
        <Select>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Tür" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tümü</SelectItem>
            <SelectItem value="text">Metin</SelectItem>
            <SelectItem value="video">Video</SelectItem>
            <SelectItem value="audio">Ses</SelectItem>
          </SelectContent>
        </Select>
        <Input placeholder="İçerik ara..." className="flex-1" />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-2 text-gray-600">İçerikler yükleniyor...</p>
          </div>
        ) : transformedContentItems.length === 0 ? (
          <div className="col-span-full text-center py-8">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz içerik yok</h3>
            <p className="text-gray-600 mb-4">İlk içeriğinizi oluşturmak için "Yeni İçerik Oluştur" butonuna tıklayın.</p>
            <Button onClick={startCreating}>
              <Plus className="w-4 h-4 mr-2" />
              İlk İçeriğinizi Oluşturun
            </Button>
          </div>
        ) : transformedContentItems.map(item => (
          <Card key={item.id} className="overflow-hidden">
            <div className="relative">
              {item.coverImage && (
                <img 
                  src={item.coverImage} 
                  alt={item.title}
                  className="w-full h-48 object-cover"
                />
              )}
              <div className="absolute top-2 right-2 flex space-x-1">
                <Badge variant="secondary" className="bg-white/90">
                  {item.mediaType === 'video' && <Video className="w-3 h-3 mr-1" />}
                  {item.mediaType === 'audio' && <Music className="w-3 h-3 mr-1" />}
                  {item.mediaType === 'text' && <FileText className="w-3 h-3 mr-1" />}
                  {item.mediaType}
                </Badge>
              </div>
            </div>
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-lg truncate">{item.title}</h3>
                {getStatusIcon(item.status)}
              </div>
              <p className="text-sm text-slate-600 mb-3 line-clamp-2">{item.content}</p>
              <div className="flex flex-wrap gap-1 mb-3">
                {item.tags.map(tag => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                <span>{item.category}</span>
                <span>{formatDate(item.updatedAt)}</span>
              </div>
              <div className="flex space-x-2">
                <Button size="sm" variant="outline" onClick={() => startEditing(item)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline">
                  <Eye className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  // Render Content Editor Tab
  const renderContentEditor = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">
          {isCreating ? 'Yeni İçerik Oluştur' : 'İçerik Düzenle'}
        </h2>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={() => setActiveTab('content')}>
            İptal
          </Button>
          <Button onClick={handleSaveContent}>
            <Save className="w-4 h-4 mr-2" />
            Kaydet
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content Editor */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>İçerik Detayları</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Başlık</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="İçerik başlığını girin..."
                />
              </div>

              <div>
                <Label htmlFor="content">İçerik</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="İçeriğinizi buraya yazın..."
                  className="min-h-64"
                />
              </div>

              <div>
                <Label htmlFor="category">Kategori</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Kategori seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="meditation">Meditasyon</SelectItem>
                    <SelectItem value="breathing">Nefes Çalışması</SelectItem>
                    <SelectItem value="mindfulness">Mindfulness</SelectItem>
                    <SelectItem value="relaxation">Rahatlama</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Media Section */}
          <Card>
            <CardHeader>
              <CardTitle>Medya İçeriği</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Medya Türü</Label>
                <Select value={formData.mediaType} onValueChange={(value: 'text' | 'video' | 'audio') => setFormData(prev => ({ ...prev, mediaType: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4" />
                        <span>Sadece Metin</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="video">
                      <div className="flex items-center space-x-2">
                        <Video className="w-4 h-4" />
                        <span>Video</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="audio">
                      <div className="flex items-center space-x-2">
                        <Music className="w-4 h-4" />
                        <span>Ses/MP3</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(formData.mediaType === 'video' || formData.mediaType === 'audio') && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={formData.isExternalMedia}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isExternalMedia: checked }))}
                    />
                    <Label>Dış bağlantı kullan</Label>
                  </div>

                  {formData.isExternalMedia ? (
                    <div>
                      <Label htmlFor="mediaUrl">Medya URL</Label>
                      <div className="flex space-x-2">
                        <LinkIcon className="w-4 h-4 mt-3 text-slate-400" />
                        <Input
                          id="mediaUrl"
                          value={formData.mediaUrl}
                          onChange={(e) => setFormData(prev => ({ ...prev, mediaUrl: e.target.value }))}
                          placeholder="https://example.com/video.mp4"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Label>Dosya Yükle</Label>
                      <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
                        <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-slate-600">
                          {formData.mediaType === 'video' ? 'Video dosyasını' : 'MP3 dosyasını'} buraya sürükleyin
                        </p>
                        <Button variant="outline" className="mt-2">
                          Dosya Seç
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Settings */}
        <div className="space-y-6">
          {/* Cover Image */}
          <Card>
            <CardHeader>
              <CardTitle>Kapak Görseli</CardTitle>
            </CardHeader>
            <CardContent>
              {formData.coverImage ? (
                <div className="relative">
                  <img 
                    src={formData.coverImage} 
                    alt="Cover" 
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="absolute top-2 right-2"
                    onClick={() => setFormData(prev => ({ ...prev, coverImage: '' }))}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center">
                  <Image className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600 mb-2">Kapak görseli ekle</p>
                  <Button size="sm" variant="outline">
                    Görsel Seç
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Publishing Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Yayın Durumu</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label>Durum</Label>
                  <Select value={formData.status} onValueChange={(value: 'draft' | 'review' | 'published' | 'archived') => setFormData(prev => ({ ...prev, status: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">
                        <div className="flex items-center space-x-2">
                          <Edit className="w-4 h-4 text-blue-600" />
                          <span>Taslak</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="review">
                        <div className="flex items-center space-x-2">
                          <Clock className="w-4 h-4 text-yellow-600" />
                          <span>İnceleme İçin Gönder</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="published">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span>Yayınla</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    {getStatusIcon(formData.status)}
                    <span className="font-medium">
                      {formData.status === 'draft' && 'Taslak'}
                      {formData.status === 'review' && 'İncelemede'}
                      {formData.status === 'published' && 'Yayınlandı'}
                      {formData.status === 'archived' && 'Arşivlendi'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">
                    {formData.status === 'draft' && 'İçeriğiniz taslak olarak kaydedilecek'}
                    {formData.status === 'review' && 'İçeriğiniz admin onayına gönderilecek'}
                    {formData.status === 'published' && 'İçeriğiniz hemen yayınlanacak'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Önizleme</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button variant="outline" className="w-full">
                  <Monitor className="w-4 h-4 mr-2" />
                  Masaüstü Önizleme
                </Button>
                <Button variant="outline" className="w-full">
                  <Smartphone className="w-4 h-4 mr-2" />
                  Mobil Önizleme
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  // Render Podcast Upload Tab
  const renderPodcastUpload = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">🎵 Podcast & Medya Yükleme</h2>
        <div className="text-sm text-gray-600">
          Toplu MP3 ve resim yükleme sistemi
        </div>
      </div>

      {/* Upload Interface */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Upload className="w-5 h-5 mr-2" />
            Dosya Yükleme
          </CardTitle>
          <CardDescription>
            MP3 dosyalarınızı ve kapak resimlerini sürükleyip bırakın veya seçin.
            Maksimum 300 dosya, dosya başına 5GB'a kadar desteklenmektedir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Drag & Drop Area */}
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-green-400 transition-colors"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const files = Array.from(e.dataTransfer.files);
                handleBulkUpload(files);
              }}
            >
              <div className="space-y-4">
                <div className="flex justify-center">
                  <div className="p-3 bg-green-100 rounded-full">
                    <Music className="w-8 h-8 text-green-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    Dosyaları buraya sürükleyin
                  </h3>
                  <p className="text-gray-600">
                    veya dosya seçmek için tıklayın
                  </p>
                </div>
                <div className="flex justify-center">
                  <input
                    type="file"
                    multiple
                    accept=".mp3,.wav,.aac,.m4a,.ogg,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    id="bulk-file-input"
                    onChange={(e) => {
                      if (e.target.files) {
                        const files = Array.from(e.target.files);
                        handleBulkUpload(files);
                      }
                    }}
                  />
                  <label
                    htmlFor="bulk-file-input"
                    className="cursor-pointer bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Dosya Seç
                  </label>
                </div>
                <div className="text-xs text-gray-500">
                  Desteklenen formatlar: MP3, WAV, AAC, M4A, OGG, JPG, PNG, WEBP
                </div>
              </div>
            </div>

            {/* Upload Progress */}
            {uploadProgress.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Yükleme Durumu:</h4>
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {uploadProgress.map((progress, index) => (
                    <div key={index} className="flex items-center space-x-3 p-2 bg-gray-50 rounded">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{progress.fileName}</div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-green-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${progress.progress}%` }}
                          ></div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-600">
                        {progress.status === 'completed' ? '✅' : 
                         progress.status === 'error' ? '❌' : '⏳'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Podcast Series Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Podcast Serisi Ayarları</CardTitle>
          <CardDescription>
            Yüklenen dosyalar için genel seri bilgileri
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="series-title">Seri Başlığı</Label>
              <Input
                id="series-title"
                placeholder="Podcast serisi başlığı"
                value={seriesSettings.title}
                onChange={(e) => setSeriesSettings(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="series-category">Kategori</Label>
              <Select
                value={seriesSettings.category}
                onValueChange={(value) => setSeriesSettings(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Kategori seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kisisel-gelisim">Kişisel Gelişim</SelectItem>
                  <SelectItem value="meditasyon">Meditasyon</SelectItem>
                  <SelectItem value="farkinalik">Farkındalık</SelectItem>
                  <SelectItem value="spiritualite">Spiritualite</SelectItem>
                  <SelectItem value="yasam-kocu">Yaşam Koçu</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="series-description">Açıklama</Label>
              <Textarea
                id="series-description"
                placeholder="Podcast serisi hakkında açıklama"
                value={seriesSettings.description}
                onChange={(e) => setSeriesSettings(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Render Event Management Tab
  const renderEventManagement = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Etkinlik Yönetimi</h2>
        <Button onClick={startCreatingEvent}>
          <Plus className="w-4 h-4 mr-2" />
          Yeni Etkinlik
        </Button>
      </div>

      {/* Event Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Toplam Etkinlik</CardDescription>
            <CardTitle className="text-2xl text-blue-600">{eventStats.totalEvents}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Yayınlanan</CardDescription>
            <CardTitle className="text-2xl text-green-600">{eventStats.published}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Taslaklar</CardDescription>
            <CardTitle className="text-2xl text-orange-600">{eventStats.drafts}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>İptal Edilen</CardDescription>
            <CardTitle className="text-2xl text-red-600">{eventStats.cancelled}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tamamlanan</CardDescription>
            <CardTitle className="text-2xl text-purple-600">{eventStats.completed}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Toplam Katılımcı</CardDescription>
            <CardTitle className="text-2xl text-pink-600">{eventStats.totalParticipants}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Event Filters */}
      <div className="flex space-x-4">
        <Select>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Durum" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tümü</SelectItem>
            <SelectItem value="published">Yayınlanan</SelectItem>
            <SelectItem value="draft">Taslak</SelectItem>
            <SelectItem value="cancelled">İptal Edilen</SelectItem>
            <SelectItem value="completed">Tamamlanan</SelectItem>
          </SelectContent>
        </Select>
        <Input placeholder="Etkinlik ara..." className="flex-1" />
      </div>

      {/* Event Editor when creating/editing */}
      {(isCreatingEvent || editingEvent) && (
        <Card>
          <CardHeader>
            <CardTitle>
              {isCreatingEvent ? 'Yeni Etkinlik Oluştur' : 'Etkinlik Düzenle'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="eventTitle">Etkinlik Başlığı</Label>
                <Input 
                  id="eventTitle"
                  value={eventFormData.title}
                  onChange={(e) => setEventFormData({...eventFormData, title: e.target.value})}
                  placeholder="Etkinlik başlığını girin"
                />
              </div>
              <div>
                <Label htmlFor="eventLocation">Konum</Label>
                <Input 
                  id="eventLocation"
                  value={eventFormData.location}
                  onChange={(e) => setEventFormData({...eventFormData, location: e.target.value})}
                  placeholder="Etkinlik konumu"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="eventDescription">Kısa Açıklama</Label>
              <Textarea 
                id="eventDescription"
                value={eventFormData.description}
                onChange={(e) => setEventFormData({...eventFormData, description: e.target.value})}
                placeholder="Etkinlik açıklaması"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="eventLongDescription">Detaylı Açıklama</Label>
              <Textarea 
                id="eventLongDescription"
                value={eventFormData.longDescription}
                onChange={(e) => setEventFormData({...eventFormData, longDescription: e.target.value})}
                placeholder="Etkinlik detaylı açıklaması"
                rows={5}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="eventDate">Tarih</Label>
                <Input 
                  type="date"
                  id="eventDate"
                  value={eventFormData.date}
                  onChange={(e) => setEventFormData({...eventFormData, date: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="eventStartTime">Başlangıç Saati</Label>
                <Input 
                  type="time"
                  id="eventStartTime"
                  value={eventFormData.startTime}
                  onChange={(e) => setEventFormData({...eventFormData, startTime: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="eventEndTime">Bitiş Saati</Label>
                <Input 
                  type="time"
                  id="eventEndTime"
                  value={eventFormData.endTime}
                  onChange={(e) => setEventFormData({...eventFormData, endTime: e.target.value})}
                />
              </div>
            </div>

            {/* Etkinlik Türü, Kategori, Süre */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="eventType">Etkinlik Türü</Label>
                <Select 
                  value={eventFormData.type} 
                  onValueChange={(value: any) => setEventFormData({...eventFormData, type: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="live">Canlı Yayın</SelectItem>
                    <SelectItem value="workshop">Workshop</SelectItem>
                    <SelectItem value="recorded">Kayıtlı</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="eventCategory">Kategori</Label>
                <Input 
                  id="eventCategory"
                  value={eventFormData.category}
                  onChange={(e) => setEventFormData({...eventFormData, category: e.target.value})}
                  placeholder="Meditasyon, Kişisel Gelişim vb."
                />
              </div>
              <div>
                <Label htmlFor="eventDuration">Süre</Label>
                <Input 
                  id="eventDuration"
                  value={eventFormData.duration}
                  onChange={(e) => setEventFormData({...eventFormData, duration: e.target.value})}
                  placeholder="60 dakika, 2 saat vb."
                />
              </div>
            </div>

            {/* Fiyat, Katılımcı, Slug */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="eventPrice">Fiyat (TL)</Label>
                <Input 
                  type="number"
                  id="eventPrice"
                  value={eventFormData.price}
                  onChange={(e) => setEventFormData({...eventFormData, price: Number(e.target.value)})}
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="eventMaxParticipants">Maksimum Katılımcı</Label>
                <Input 
                  type="number"
                  id="eventMaxParticipants"
                  value={eventFormData.maxParticipants}
                  onChange={(e) => setEventFormData({...eventFormData, maxParticipants: Number(e.target.value)})}
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="eventSlug">URL Slug</Label>
                <Input 
                  id="eventSlug"
                  value={eventFormData.slug}
                  onChange={(e) => setEventFormData({...eventFormData, slug: e.target.value})}
                  placeholder="niyet-etme-teknikleri-atolyesi-2025"
                />
              </div>
            </div>

            {/* Zoom Link */}
            <div>
              <Label htmlFor="eventZoomLink">Zoom Link (Canlı Yayın için)</Label>
              <Input 
                id="eventZoomLink"
                value={eventFormData.zoomLink}
                onChange={(e) => setEventFormData({...eventFormData, zoomLink: e.target.value})}
                placeholder="https://zoom.us/j/example"
              />
            </div>

            {/* Tags */}
            <div>
              <Label htmlFor="eventTags">Etiketler (virgülle ayırın)</Label>
              <Input 
                id="eventTags"
                value={eventFormData.tags.join(', ')}
                onChange={(e) => setEventFormData({...eventFormData, tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)})}
                placeholder="Canlı Yayın, Interaktif, Meditasyon"
              />
            </div>

            {/* Agenda */}
            <div>
              <Label htmlFor="eventAgenda">Program (Her satır bir madde)</Label>
              <Textarea 
                id="eventAgenda"
                value={eventFormData.agenda.join('\n')}
                onChange={(e) => setEventFormData({...eventFormData, agenda: e.target.value.split('\n').filter(item => item.trim())})}
                placeholder="Hoş geldin ve tanışma (5 dakika)&#10;Nefes farkındalığı çalışması (15 dakika)&#10;Rehberli beden tarama meditasyonu (20 dakika)"
                rows={4}
              />
            </div>

            {/* Requirements */}
            <div>
              <Label htmlFor="eventRequirements">Gereksinimler (Her satır bir madde)</Label>
              <Textarea 
                id="eventRequirements"
                value={eventFormData.requirements.join('\n')}
                onChange={(e) => setEventFormData({...eventFormData, requirements: e.target.value.split('\n').filter(item => item.trim())})}
                placeholder="Rahat bir oturma pozisyonu&#10;Sessiz bir ortam&#10;Zoom uygulaması&#10;İnternet bağlantısı"
                rows={3}
              />
            </div>

            {/* Durum */}
            <div>
              <Label htmlFor="eventStatus">Durum</Label>
              <Select 
                value={eventFormData.status} 
                onValueChange={(value: any) => setEventFormData({...eventFormData, status: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Taslak</SelectItem>
                  <SelectItem value="published">Yayınlanan</SelectItem>
                  <SelectItem value="cancelled">İptal Edilen</SelectItem>
                  <SelectItem value="completed">Tamamlanan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsCreatingEvent(false);
                  setEditingEvent(null);
                }}
              >
                İptal
              </Button>
              <Button onClick={handleSaveEvent}>
                <Save className="w-4 h-4 mr-2" />
                Kaydet
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Event Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isEventsLoading ? (
          <div className="col-span-full text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-2 text-gray-600">Etkinlikler yükleniyor...</p>
          </div>
        ) : transformedEventItems.length === 0 ? (
          <div className="col-span-full text-center py-8">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz etkinlik yok</h3>
            <p className="text-gray-600 mb-4">İlk etkinliğinizi oluşturmak için "Yeni Etkinlik" butonuna tıklayın.</p>
            <Button onClick={startCreatingEvent}>
              <Plus className="w-4 h-4 mr-2" />
              İlk Etkinliğinizi Oluşturun
            </Button>
          </div>
        ) : transformedEventItems.map(event => (
          <Card key={event.id} className="overflow-hidden">
            <div className="relative">
              {event.coverImage && (
                <img 
                  src={event.coverImage} 
                  alt={event.title}
                  className="w-full h-48 object-cover"
                />
              )}
              <div className="absolute top-2 right-2">
                <Badge variant="secondary" className="bg-white/90">
                  {event.status === 'published' && <CheckCircle className="w-3 h-3 mr-1 text-green-600" />}
                  {event.status === 'draft' && <Edit className="w-3 h-3 mr-1 text-blue-600" />}
                  {event.status === 'cancelled' && <XCircle className="w-3 h-3 mr-1 text-red-600" />}
                  {event.status === 'completed' && <Star className="w-3 h-3 mr-1 text-purple-600" />}
                  {event.status}
                </Badge>
              </div>
            </div>
            <CardContent className="p-4">
              <h3 className="font-semibold text-lg mb-2">{event.title}</h3>
              <p className="text-sm text-slate-600 mb-3 line-clamp-2">{event.description}</p>
              
              <div className="space-y-2 mb-3">
                <div className="flex items-center text-xs text-slate-500">
                  <Calendar className="w-3 h-3 mr-1" />
                  <span>{formatDate(event.date)}</span>
                </div>
                <div className="flex items-center text-xs text-slate-500">
                  <Clock className="w-3 h-3 mr-1" />
                  <span>{event.startTime} - {event.endTime}</span>
                </div>
                <div className="flex items-center text-xs text-slate-500">
                  <MapPin className="w-3 h-3 mr-1" />
                  <span>{event.location}</span>
                </div>
                <div className="flex items-center text-xs text-slate-500">
                  <Users className="w-3 h-3 mr-1" />
                  <span>{event.currentParticipants} / {event.maxParticipants} katılımcı</span>
                </div>
                <div className="flex items-center text-xs text-slate-500">
                  <DollarSign className="w-3 h-3 mr-1" />
                  <span>{event.price} TL</span>
                </div>
              </div>

              <div className="flex space-x-2">
                <Button size="sm" variant="outline" onClick={() => startEditingEvent(event)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline">
                  <Eye className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">Yazar Paneli</h1>
              <p className="text-blue-100">
                İçeriklerinizi oluşturun ve yönetin
              </p>
            </div>
            <div className="hidden md:block">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <FileText className="w-8 h-8" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-2 text-sm">
            <Link to="/" className="text-blue-600 hover:text-blue-700">Ana Sayfa</Link>
            <ChevronRight className="w-4 h-4 text-slate-400" />
            <span className="text-slate-600">Yazar Paneli</span>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-6 py-3 rounded-lg text-base font-semibold border-2 transition-all min-w-[140px] ${
                activeTab === 'overview' 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300 hover:text-blue-600'
              }`}
            >
              Genel Bakış
            </button>
            <button
              onClick={() => setActiveTab('content')}
              className={`px-6 py-3 rounded-lg text-base font-semibold border-2 transition-all min-w-[140px] ${
                activeTab === 'content' 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300 hover:text-blue-600'
              }`}
            >
              İçeriklerim
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`px-6 py-3 rounded-lg text-base font-semibold border-2 transition-all min-w-[140px] ${
                activeTab === 'events' 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300 hover:text-blue-600'
              }`}
            >
              ⭐ Etkinliklerim
            </button>
            <button
              onClick={() => setActiveTab('editor')}
              className={`px-6 py-3 rounded-lg text-base font-semibold border-2 transition-all min-w-[140px] ${
                activeTab === 'editor' 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300 hover:text-blue-600'
              }`}
            >
              İçerik Editörü
            </button>
            <button
              onClick={() => setActiveTab('podcast-upload')}
              className={`px-6 py-3 rounded-lg text-base font-semibold border-2 transition-all min-w-[140px] ${
                activeTab === 'podcast-upload' 
                  ? 'bg-green-600 text-white border-green-600' 
                  : 'bg-white text-gray-700 border-gray-300 hover:border-green-300 hover:text-green-600'
              }`}
            >
              🎵 Podcast Yükle
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'content' && renderContentManagement()}
        {activeTab === 'events' && renderEventManagement()}
        {activeTab === 'editor' && renderContentEditor()}
        {activeTab === 'podcast-upload' && renderPodcastUpload()}
      </div>
    </div>
  );
}