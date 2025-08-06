import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Play, Edit, Trash2, Clock, FileText, 
  Music, Plus, Save, X, Volume2, Folder, Image, Pause, Upload, Tags, User, Calendar
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface PodcastCategory {
  id: number;
  name: string;
  icon: string;
  color: string;
  display_order: number;
}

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
  thumbnailUrl?: string;
  playerBackgroundUrl?: string;
  totalEpisodes: number;
  totalDurationSeconds: number;
  episodes: PodcastEpisode[];
  authorId?: number;
  author?: {
    id: number;
    fullName: string;
    email: string;
    profileImage?: string;
  };
  tags?: string[];
  subscriptionLevel?: number;
  targetAgeGroup?: string;
  isActive?: boolean;
  primaryCategoryId?: number;
  secondaryCategoryIds?: number[];
  selectedCategories?: number[];
}

interface PodcastSeriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  seriesData: PodcastSeriesData | null;
  onSave: (data: any) => void;
}

// Content type seçenekleri (UPLOAD PANELİNDEN KOPYALANDI)
const CONTENT_TYPES = [
  'Meditasyon', 'Nefes Çalışması', 'Farkındalık', 'Zihinsel Sağlık',
  'Öz Gelişim', 'Motivasyon', 'Stres Yönetimi', 'Yaşam Koçluğu',
  'İlişkiler', 'İş Hayatı', 'Üretkenlik', 'Manevi Gelişim',
  'Sağlıklı Yaşam', 'Egzersiz', 'Beslenme', 'Uyku Hijyeni',
  'Eğitim', 'Kitap İncelemesi', 'Röportaj', 'Podcast',
  'Müzik Terapi', 'Doğa Sesleri', 'Binaural Beats', 'Yoga'
];

const AGE_GROUPS = ['genel', '12-18', '18+', '18-24', '25-34', '35-44', '45-54', '55-64', '65+'];
const DIFFICULTY_LEVELS = ['Başlangıç', 'Orta', 'İleri', 'Uzman'];

export default function PodcastSeriesModal({ isOpen, onClose, seriesData, onSave }: PodcastSeriesModalProps) {
  console.log('🎭 PodcastSeriesModal component created with isOpen:', isOpen);
  console.log('🎭 PodcastSeriesModal render - isOpen:', isOpen, 'seriesData:', !!seriesData, 'authorsLoading:', false);
  
  // Audio player states
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // UPLOAD PANELİNDEN KOPYALANAN FORM STATE'LERİ
  const [commonPodcastName, setCommonPodcastName] = useState('');
  const [commonPodcastDescription, setCommonPodcastDescription] = useState('');
  const [commonCreator, setCommonCreator] = useState('');
  const [commonContentTypes, setCommonContentTypes] = useState<string[]>([]);
  const [commonTargetAgeGroup, setCommonTargetAgeGroup] = useState('genel');
  const [commonPrimaryCategory, setCommonPrimaryCategory] = useState<number | undefined>();
  const [commonSecondaryCategories, setCommonSecondaryCategories] = useState<number[]>([]);
  const [commonTags, setCommonTags] = useState<string[]>([]);
  const [commonSeriesName, setCommonSeriesName] = useState('');
  const [commonDifficultyLevel, setCommonDifficultyLevel] = useState('Başlangıç');
  const [commonIsActive, setCommonIsActive] = useState(true);
  const [selectedAuthorId, setSelectedAuthorId] = useState<number | undefined>();

  // Tag input state
  const [tagInput, setTagInput] = useState('');
  
  // Görsel upload state'leri
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [isUploadingBackground, setIsUploadingBackground] = useState(false);
  const [currentThumbnailUrl, setCurrentThumbnailUrl] = useState<string | null>(null);
  const [currentBackgroundUrl, setCurrentBackgroundUrl] = useState<string | null>(null);
  
  // Hidden file input refs
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const backgroundInputRef = useRef<HTMLInputElement>(null);

  // Authors listesini çek
  const { data: authorsResponse, isLoading: authorsLoading, error: authorsError } = useQuery({
    queryKey: ['/api/users/authors'],
    enabled: isOpen
  });
  
  const authorsData = Array.isArray(authorsResponse?.data) ? authorsResponse.data : [];

  // Podcast kategorilerini çek
  const { data: podcastCategoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/podcast-categories'],
    enabled: isOpen
  });
  
  const podcastCategories = Array.isArray(podcastCategoriesData?.data) ? podcastCategoriesData.data : [];

  // Playlist'leri çek
  const { data: playlistsResponse, isLoading: playlistsLoading } = useQuery({
    queryKey: ['/api/playlists'],
    enabled: isOpen
  });
  
  const playlists = Array.isArray(playlistsResponse?.data) ? playlistsResponse.data : [];

  useEffect(() => {
    console.log('🎭 PodcastSeriesModal - seriesData changed:', seriesData);
    
    if (seriesData) {
      console.log('🎵 Setting series data first...');
      setCommonPodcastName(seriesData.title || '');
      setCommonPodcastDescription(seriesData.description || '');
      setCommonTargetAgeGroup(seriesData.targetAgeGroup || 'genel');
      setCommonIsActive(seriesData.isActive ?? true);
      setSelectedAuthorId(seriesData.authorId);
      setCommonTags(seriesData.tags || []);
      setCommonSeriesName(seriesData.albumName || '');

      // Kategorileri ayarla
      console.log('🔍 Setting categories from seriesData:', {
        primaryCategoryId: seriesData.primaryCategoryId,
        secondaryCategoryIds: seriesData.secondaryCategoryIds
      });
      
      if (seriesData.primaryCategoryId) {
        setCommonPrimaryCategory(seriesData.primaryCategoryId);
        console.log('✅ Primary category set to:', seriesData.primaryCategoryId);
      } else {
        console.log('⚠️ No primary category found, keeping current state');
      }
      
      if (seriesData.secondaryCategoryIds && seriesData.secondaryCategoryIds.length > 0) {
        setCommonSecondaryCategories(seriesData.secondaryCategoryIds);
        console.log('✅ Secondary categories set to:', seriesData.secondaryCategoryIds);
      } else {
        setCommonSecondaryCategories([]);
        console.log('✅ Secondary categories set to:', []);
      }

      // Resim URL'lerini ayarla
      if (seriesData.episodes?.[0]?.fileUrl) {
        const fileUrl = seriesData.episodes[0].fileUrl;
        console.log('🖼️ Setting image URLs for folder from fileUrl:', fileUrl);
        
        // Extract folder name from fileUrl
        const match = fileUrl.match(/podcasts%2F([^%]+)%2F/);
        if (match) {
          const folderName = decodeURIComponent(match[1]);
          console.log('🖼️ Setting image URLs for folder:', folderName);
          setCurrentThumbnailUrl(`/api/stream/image/podcasts/${folderName}/thumbnail`);
          setCurrentBackgroundUrl(`/api/stream/image/podcasts/${folderName}/background`);
        }
      }
      
      console.log('🎵 Opening modal after setting series data');
    }
  }, [seriesData]);

  useEffect(() => {
    console.log('🎵 Modal state changed to:', isOpen);
    if (!isOpen) {
      // Modal kapandığında state'leri temizle
      setCommonPodcastName('');
      setCommonPodcastDescription('');
      setCommonCreator('');
      setCommonContentTypes([]);
      setCommonTargetAgeGroup('genel');
      setCommonPrimaryCategory(undefined);
      setCommonSecondaryCategories([]);
      setCommonTags([]);
      setCommonSeriesName('');
      setCommonDifficultyLevel('Başlangıç');
      setCommonIsActive(true);
      setSelectedAuthorId(undefined);
      setCurrentThumbnailUrl(null);
      setCurrentBackgroundUrl(null);
      console.log('🎵 Modal onClose called');
    }
  }, [isOpen]);

  // UPLOAD PANELİNDEN KOPYALANAN HANDLER FUNCTIONS
  const handleContentTypeToggle = (type: string) => {
    setCommonContentTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const handlePrimaryCategorySelect = (categoryId: number) => {
    setCommonPrimaryCategory(categoryId);
  };

  const handleSecondaryCategoryToggle = (categoryId: number) => {
    setCommonSecondaryCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleTagAdd = () => {
    if (tagInput.trim() && !commonTags.includes(tagInput.trim())) {
      setCommonTags(prev => [...prev, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleTagRemove = (tagToRemove: string) => {
    setCommonTags(prev => prev.filter(tag => tag !== tagToRemove));
  };

  // Güncelleme mutation
  const updateMutation = useMutation({
    mutationFn: async (updateData: any) => {
      const response = await fetch(`/api/podcasts/update/${seriesData?.episodes?.[0]?.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });
      
      if (!response.ok) {
        throw new Error('Güncelleme başarısız');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Başarılı',
        description: 'Podcast series başarıyla güncellendi',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/podcasts'] });
      onSave({});
      onClose();
    },
    onError: (error) => {
      toast({
        title: 'Hata',
        description: 'Güncelleme sırasında bir hata oluştu',
        variant: 'destructive',
      });
      console.error('Update error:', error);
    },
  });

  const handleSave = () => {
    const updateData = {
      title: commonPodcastName,
      description: commonPodcastDescription,
      authorId: selectedAuthorId,
      tags: commonTags,
      targetAgeGroup: commonTargetAgeGroup,
      isActive: commonIsActive,
      primaryCategoryId: commonPrimaryCategory,
      secondaryCategoryIds: commonSecondaryCategories,
    };

    console.log('🔄 Updating podcast with data:', updateData);
    updateMutation.mutate(updateData);
  };

  if (!isOpen) {
    console.log('🎭 PodcastSeriesModal - Modal not open, returning null');
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center">
            <Edit className="mr-2 h-5 w-5" />
            Podcast Series Düzenle
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Podcast series bilgilerini düzenleyin
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* UPLOAD PANELİNDEN KOPYALANAN "TÜM DOSYALARA UYGULA" BÖLÜMÜNİN BİREBİR KOPYASI */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white text-sm flex items-center">
                <Edit className="mr-2 h-4 w-4" />
                Podcast Series Bilgileri
              </CardTitle>
              <p className="text-xs text-gray-400 mt-1">Tüm podcast episodları için ortak bilgileri düzenleyin</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Temel Bilgiler */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="common-name" className="text-white text-xs">Series Adı</Label>
                  <Input
                    id="common-name"
                    value={commonPodcastName}
                    onChange={(e) => setCommonPodcastName(e.target.value)}
                    placeholder="Series adını girin"
                    className="bg-gray-700 border-gray-600 text-white text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="common-creator" className="text-white text-xs">İçerik Yaratıcısı</Label>
                  <Input
                    id="common-creator"
                    value={commonCreator}
                    onChange={(e) => setCommonCreator(e.target.value)}
                    placeholder="İçerik yaratıcısı adı"
                    className="bg-gray-700 border-gray-600 text-white text-xs"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="common-description" className="text-white text-xs">Series Açıklaması</Label>
                <Textarea
                  id="common-description"
                  value={commonPodcastDescription}
                  onChange={(e) => setCommonPodcastDescription(e.target.value)}
                  placeholder="Series açıklamasını girin"
                  className="bg-gray-700 border-gray-600 text-white text-xs"
                  rows={3}
                />
              </div>

              {/* Series ve Zorluk Bilgileri */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="common-series" className="text-white text-xs">Series Adı</Label>
                  <Input
                    id="common-series"
                    value={commonSeriesName}
                    onChange={(e) => setCommonSeriesName(e.target.value)}
                    placeholder="Series adını girin"
                    className="bg-gray-700 border-gray-600 text-white text-xs"
                  />
                </div>
                <div>
                  <Label className="text-white text-xs">Zorluk Seviyesi</Label>
                  <Select value={commonDifficultyLevel} onValueChange={setCommonDifficultyLevel}>
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-xs">
                      <SelectValue placeholder="Zorluk seviyesi seçin" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      {DIFFICULTY_LEVELS.map((level) => (
                        <SelectItem key={level} value={level} className="text-white hover:bg-gray-700">
                          {level}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Hedef Yaş Grubu ve Yazar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-white text-xs">Hedef Yaş Grubu</Label>
                  <Select value={commonTargetAgeGroup} onValueChange={setCommonTargetAgeGroup}>
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-xs">
                      <SelectValue placeholder="Yaş grubunu seçin" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      {AGE_GROUPS.map((group) => (
                        <SelectItem key={group} value={group} className="text-white hover:bg-gray-700">
                          {group}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-white text-xs">Yazar</Label>
                  <Select value={selectedAuthorId?.toString()} onValueChange={(value) => setSelectedAuthorId(parseInt(value))}>
                    <SelectTrigger className="bg-gray-700 border-gray-600 text-white text-xs">
                      <SelectValue placeholder="Yazar seçin" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      {authorsLoading ? (
                        <SelectItem value="loading" disabled className="text-gray-400">Yükleniyor...</SelectItem>
                      ) : authorsData && authorsData.length > 0 ? (
                        authorsData.map((author: any) => (
                          <SelectItem key={author.id} value={author.id.toString()} className="text-white hover:bg-gray-700">
                            {author.fullName}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-authors" disabled className="text-gray-400">Yazar bulunamadı</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* İçerik Türleri */}
              <div>
                <Label className="text-white text-xs mb-2 block">İçerik Türleri</Label>
                {commonContentTypes.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {commonContentTypes.map((type) => (
                      <Badge
                        key={type}
                        variant="secondary"
                        className="bg-blue-600 text-white text-xs px-2 py-1 flex items-center gap-1"
                      >
                        {type}
                        <button
                          onClick={() => handleContentTypeToggle(type)}
                          className="ml-1 text-xs hover:text-red-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {CONTENT_TYPES.map((type) => (
                    <button
                      key={type}
                      onClick={() => handleContentTypeToggle(type)}
                      className={`p-2 text-xs rounded-lg border transition-all ${
                        commonContentTypes.includes(type)
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tags Yönetimi */}
              <div>
                <Label className="text-white text-xs mb-2 block">Etiketler</Label>
                {commonTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {commonTags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="bg-green-600 text-white text-xs px-2 py-1 flex items-center gap-1"
                      >
                        {tag}
                        <button
                          onClick={() => handleTagRemove(tag)}
                          className="ml-1 text-xs hover:text-red-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Yeni etiket ekleyin"
                    className="bg-gray-700 border-gray-600 text-white text-xs"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleTagAdd();
                      }
                    }}
                  />
                  <Button
                    onClick={handleTagAdd}
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-xs"
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Kategori Seçimi */}
              <div className="space-y-3">
                <Label className="text-white text-xs">Kategoriler</Label>
                
                {/* Primary Category */}
                <div>
                  <Label className="text-white text-xs mb-2 block">Ana Kategori</Label>
                  {categoriesLoading ? (
                    <p className="text-gray-400 text-xs">Kategoriler yükleniyor...</p>
                  ) : podcastCategories.length === 0 ? (
                    <p className="text-gray-400 text-xs">Kategori bulunamadı</p>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {podcastCategories.map((category: any) => (
                        <button
                          key={category.id}
                          onClick={() => handlePrimaryCategorySelect(category.id)}
                          className={`p-2 text-xs rounded-lg border transition-all ${
                            commonPrimaryCategory === category.id
                              ? 'bg-red-600 border-red-500 text-white'
                              : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                          }`}
                        >
                          {category.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Secondary Categories */}
                <div>
                  <Label className="text-white text-xs mb-2 block">Alt Kategoriler</Label>
                  {commonSecondaryCategories.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {commonSecondaryCategories.map((categoryId) => {
                        const category = podcastCategories.find((cat: any) => cat.id === categoryId);
                        return category ? (
                          <div key={categoryId} className="bg-blue-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                            {category.name}
                            <button
                              onClick={() => handleSecondaryCategoryToggle(categoryId)}
                              className="ml-1 text-xs hover:text-red-300"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  )}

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

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={commonIsActive}
                    onCheckedChange={setCommonIsActive}
                    className="data-[state=checked]:bg-red-600"
                  />
                  <Label className="text-white text-xs">Podcast aktif</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Görsel Yönetimi */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white text-sm flex items-center">
                <Image className="mr-2 h-4 w-4" />
                Series Görselleri
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Thumbnail */}
                <div>
                  <Label className="text-white text-xs mb-2 block">Albüm Thumbnail</Label>
                  {currentThumbnailUrl ? (
                    <div className="relative group">
                      <img
                        src={currentThumbnailUrl}
                        alt="Thumbnail"
                        className="w-full object-cover rounded-lg"
                        style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                        onError={() => console.log('Thumbnail load error')}
                      />
                    </div>
                  ) : (
                    <div
                      className="w-full border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center"
                      style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                    >
                      <div className="text-center">
                        <Image className="mx-auto h-6 w-6 text-gray-400 mb-2" />
                        <p className="text-xs text-gray-400">Thumbnail bulunamadı</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Background */}
                <div>
                  <Label className="text-white text-xs mb-2 block">Player Background</Label>
                  {currentBackgroundUrl ? (
                    <div className="relative group">
                      <img
                        src={currentBackgroundUrl}
                        alt="Background"
                        className="w-full object-cover rounded-lg"
                        style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                        onError={() => console.log('Background load error')}
                      />
                    </div>
                  ) : (
                    <div
                      className="w-full border-2 border-dashed border-gray-600 rounded-lg flex items-center justify-center"
                      style={{ aspectRatio: '500/375', height: '240px', maxWidth: '320px' }}
                    >
                      <div className="text-center">
                        <Image className="mx-auto h-6 w-6 text-gray-400 mb-2" />
                        <p className="text-xs text-gray-400">Background bulunamadı</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Podcast Episodes */}
          {seriesData?.episodes && seriesData.episodes.length > 0 && (
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white text-sm flex items-center">
                  <Music className="mr-2 h-4 w-4" />
                  Podcast Episodes ({seriesData.episodes.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {seriesData.episodes.map((episode, index) => (
                    <div
                      key={episode.id}
                      className="flex items-center justify-between p-3 bg-gray-700 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (currentlyPlaying === episode.id && isPlaying) {
                                audioRef.current?.pause();
                                setIsPlaying(false);
                              } else {
                                if (audioRef.current) {
                                  audioRef.current.src = episode.fileUrl;
                                  audioRef.current.play();
                                  setCurrentlyPlaying(episode.id);
                                  setIsPlaying(true);
                                }
                              }
                            }}
                            className="text-white hover:bg-gray-600"
                          >
                            {currentlyPlaying === episode.id && isPlaying ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>
                          <span className="text-white text-xs">{index + 1}.</span>
                        </div>
                        <div>
                          <h4 className="text-white text-sm font-medium">{episode.title}</h4>
                          <div className="flex items-center space-x-2 text-xs text-gray-400">
                            {episode.durationSeconds && (
                              <span className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {Math.floor(episode.durationSeconds / 60)}:{(episode.durationSeconds % 60).toString().padStart(2, '0')}
                              </span>
                            )}
                            <span>{typeof episode.fileSizeMb === 'number' ? episode.fileSizeMb.toFixed(2) : episode.fileSizeMb} MB</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Butonlar */}
          <div className="flex justify-end space-x-3">
            <Button
              onClick={onClose}
              variant="outline"
              className="bg-transparent border-gray-600 text-white hover:bg-gray-700"
            >
              İptal
            </Button>
            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {updateMutation.isPending ? (
                <>
                  <Upload className="mr-2 h-4 w-4 animate-spin" />
                  Güncelleniyor...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Güncelle
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Hidden audio element */}
        <audio ref={audioRef} />
      </DialogContent>
    </Dialog>
  );
}