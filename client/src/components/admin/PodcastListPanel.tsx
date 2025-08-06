import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Search, Play, Edit, Trash2, Music, 
  Sparkles, Bot, Eye, Heart, Clock, 
  FileText, User, Filter, Volume2, 
  Image, Settings, MoreHorizontal
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import PodcastSeriesEditModal from './PodcastSeriesEditModal';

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
}

interface PodcastSeries {
  id: number;
  uuid: string;
  title: string;
  description: string;
  albumName: string;
  thumbnailUrl?: string;
  playerBackgroundUrl?: string;
  status: 'published' | 'draft' | 'archived';
  isFeatured: boolean;
  isActive: boolean;
  targetAgeGroup: string;
  subscriptionLevel: number;
  totalEpisodes: number;
  totalDurationSeconds: number;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  authorId?: number;
  author?: {
    id: number;
    fullName: string;
    email: string;
  };
  aiSummary?: string;
  episodes: PodcastEpisode[];
  primaryCategoryId?: number;
  secondaryCategoryIds?: number[];
  selectedCategories?: number[];
}

interface PodcastListPanelProps {
  onNavigateToUpload?: () => void;
}

interface PodcastCategory {
  id: number;
  name: string;
  icon: string;
  color: string;
}

interface CategoryBadgeProps {
  categoryId: number;
  isPrimary: boolean;
}

// Kategori badge bileşeni
function CategoryBadge({ categoryId, isPrimary }: CategoryBadgeProps) {
  const { data: categoriesData } = useQuery({
    queryKey: ['/api/podcast-categories']
  });

  const category = (categoriesData as any)?.data?.find((c: PodcastCategory) => c.id === categoryId);
  
  if (!category) return null;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium w-fit ${
      isPrimary 
        ? 'bg-red-900 text-red-200 border border-red-700' 
        : 'bg-gray-700 text-gray-200 border border-gray-600'
    }`}>
      <span className="mr-1">{category.icon}</span>
      {category.name}
    </span>
  );
}

export default function PodcastListPanel({ onNavigateToUpload }: PodcastListPanelProps = {}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSeries, setSelectedSeries] = useState<PodcastSeries | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Debug modal state changes
  useEffect(() => {
    console.log('🎵 Modal state changed to:', isModalOpen);
  }, [isModalOpen]);

  // Podcast serilerini gruplamak için geçici veri
  const createMockPodcastSeries = (mediaItems: any[]): PodcastSeries[] => {
    const seriesMap = new Map<string, PodcastSeries>();
    
    mediaItems.forEach((item, index) => {
      // ContentId'den doğru album adını çıkar
      // Backend'de format: PODCAST_timestamp_randomId_title_timestamp_index
      let albumName = 'Genel Podcast';
      let displayTitle = item.title || 'Podcast';
      
      if (item.contentId) {
        // ContentId'den album adını çıkar
        albumName = item.contentId;
        
        // Daha okunabilir bir başlık için title kullan
        if (item.title) {
          displayTitle = item.title;
        } else {
          // Eğer title yoksa contentId'den çıkarmaya çalış
          const parts = item.contentId.split('_');
          if (parts.length > 3) {
            displayTitle = parts.slice(3, -2).join(' ').replace(/[_-]/g, ' ');
          }
        }
      }
      
      const seriesKey = albumName;
      
      if (!seriesMap.has(seriesKey)) {
        seriesMap.set(seriesKey, {
          id: index + 1000, // Geçici ID
          uuid: `series-${index}`,
          title: displayTitle,
          description: item.description || 'Podcast serisi açıklaması',
          albumName: albumName,
          thumbnailUrl: item.thumbnailUrl,
          status: item.status,
          isFeatured: item.isFeatured,
          isActive: item.isActive,
          targetAgeGroup: item.targetAgeGroup,
          subscriptionLevel: item.subscriptionLevel,
          totalEpisodes: 0,
          totalDurationSeconds: 0,
          tags: item.tags,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          authorId: item.authorId,
          author: item.author,
          primaryCategoryId: item.primaryCategoryId,
          secondaryCategoryIds: item.secondaryCategoryIds || [],
          episodes: []
        });
      }
      
      const series = seriesMap.get(seriesKey)!;
      series.episodes.push({
        id: item.id,
        uuid: item.uuid,
        title: item.title,
        description: item.description,
        fileUrl: item.fileUrl,
        durationSeconds: item.durationSeconds,
        fileSizeMb: item.fileSizeMb,
        episodeNumber: item.episodeNumber,
        aiSummary: item.aiSummary,
        aiTranscript: item.aiTranscript,
        createdAt: item.createdAt
      });
      
      series.totalEpisodes = series.episodes.length;
      series.totalDurationSeconds += item.durationSeconds || 0;
    });
    
    // Her serinin episodes'larını episodeNumber'a göre sırala
    const sortedSeries = Array.from(seriesMap.values()).map(series => ({
      ...series,
      episodes: series.episodes.sort((a, b) => (a.episodeNumber || 0) - (b.episodeNumber || 0))
    }));
    
    return sortedSeries;
  };

  // Podcast serisi query - Yeni podcast series API'sini kullan
  const { data: rawPodcasts = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/podcast-series'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/podcast-series?authorId=13', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      return response.json();
    },
    select: (data: any) => {
      console.log('🎵 NEW Podcast Series API response:', data);
      const seriesData = data?.data || [];
      
      // Transform series data and sort by creation date (oldest first for ID assignment)
      const sortedSeriesData = seriesData.sort((a: any, b: any) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      
      return sortedSeriesData.map((series: any, index: number) => ({
        id: index + 1, // Sequential ID starting from 1 (oldest gets ID 1, newest gets highest ID)
        uuid: series.albumName,
        title: series.title || series.series_title || 'Loading Series...',
        description: `${series.episodes} episodes • ${Math.round((series.totalDuration || 0) / 60)} minutes total`,
        coverImageUrl: series.thumbnailUrl,
        playerBackgroundUrl: series.playerBackgroundUrl,
        totalEpisodes: series.episodes || 0,
        totalDurationMinutes: Math.round((series.totalDuration || 0) / 60),
        status: 'published',
        isActive: true,
        isFeatured: false,
        subscriptionLevel: 0,
        author: series.author,
        albumName: series.albumName,
        createdAt: series.createdAt
      }));
    }
  });

  // Filtreleme ve sıralama (en büyük ID en üstte)
  const filteredPodcasts = rawPodcasts
    .filter((series: PodcastSeries) => {
      const matchesSearch = series.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            series.description?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || 
                            (statusFilter === 'draft' && series.status === 'draft') ||
                            (statusFilter === 'archive' && series.status === 'archived') ||
                            (statusFilter === 'published' && series.status === 'published');
      
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => b.id - a.id); // En büyük ID (en son eklenen) en üstte

  const handleEditSeries = (series: PodcastSeries) => {
    console.log('🎵 Edit series clicked:', series);
    console.log('🎵 Setting series data first...');
    
    // Kategorileri özellikle preserve et
    const seriesWithCategories = {
      ...series,
      primaryCategoryId: series.primaryCategoryId || (series.episodes?.[0] as any)?.primaryCategoryId,
      secondaryCategoryIds: series.secondaryCategoryIds || [],
      thumbnailUrl: series.thumbnailUrl || (series.episodes?.[0] as any)?.thumbnailUrl,
      playerBackgroundUrl: series.playerBackgroundUrl || (series.episodes?.[0] as any)?.playerBackgroundUrl
    };
    
    console.log('🔍 Setting categories from seriesData:', {
      primaryCategoryId: seriesWithCategories.primaryCategoryId,
      secondaryCategoryIds: seriesWithCategories.secondaryCategoryIds
    });
    
    setSelectedSeries(seriesWithCategories);
    
    // Use setTimeout to ensure state is set before opening modal
    setTimeout(() => {
      console.log('🎵 Opening modal after setting series data');
      setIsModalOpen(true);
    }, 10);
  };



  const handleDeleteSeries = async (series: PodcastSeries) => {
    if (!confirm(`"${series.title}" serisini ve tüm bölümlerini (${series.totalEpisodes} bölüm) silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`)) {
      return;
    }

    try {
      console.log('🗑️ Deleting series:', {
        title: series.title,
        albumName: series.albumName,
        episodes: series.episodes?.length || 0,
        encodedAlbumName: encodeURIComponent(series.albumName)
      });
      
      const token = localStorage.getItem('token');
      
      // Use new series delete endpoint
      const response = await fetch(`/api/podcast-series/${encodeURIComponent(series.albumName)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error(`❌ Failed to delete series:`, response.status, errorData);
        throw new Error(`Delete failed: ${response.status} - ${errorData}`);
      }
      
      const result = await response.json();
      console.log(`✅ Series deleted successfully:`, result);
      
      toast({
        title: "Seri Silindi",
        description: `"${series.title}" serisi ve ${series.episodes.length} bölümü başarıyla silindi.`,
        variant: "destructive"
      });

      // Query'yi yenile - use new podcast series API
      queryClient.invalidateQueries({ queryKey: ['/api/podcast-series'] });
      
    } catch (error) {
      console.error('❌ Delete series error:', error);
      toast({
        title: "Silme Hatası",
        description: `Seri silinirken bir hata oluştu: ${(error as any)?.message || 'Bilinmeyen hata'}`,
        variant: "destructive"
      });
    }
  };

  // Süre formatı
  const formatDuration = (seconds?: number) => {
    if (!seconds) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Dosya boyutu formatı
  const formatFileSize = (sizeMb: number | string) => {
    const size = typeof sizeMb === 'string' ? parseFloat(sizeMb) : sizeMb;
    return `${size.toFixed(1)} MB`;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Mobile-Responsive Header */}
      <div className="space-y-4">
        {/* Title and New Button */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Podcast Listesi</h2>
            <p className="text-gray-400 mt-1">Yüklenen podcast dosyalarını yönetin ve AI analizi yapın</p>
          </div>
          
          <Button 
            onClick={() => {
              if (onNavigateToUpload) {
                onNavigateToUpload();
              } else {
                setIsModalOpen(true);
              }
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
          >
            <span className="hidden sm:inline">+ Yeni</span>
            <span className="sm:hidden">+</span>
          </Button>
        </div>

        {/* Search and Filters - Mobile Stacked Layout */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Podcast ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          {/* Tab Filters - Responsive */}
          <div className="flex bg-gray-800 rounded-lg p-1 w-full sm:w-auto">
            <button
              onClick={() => setStatusFilter('all')}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 text-sm rounded-md transition-colors ${
                statusFilter === 'all' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Yayında
            </button>
            <button
              onClick={() => setStatusFilter('draft')}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 text-sm rounded-md transition-colors ${
                statusFilter === 'draft' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Taslak
            </button>
            <button
              onClick={() => setStatusFilter('archive')}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 text-sm rounded-md transition-colors ${
                statusFilter === 'archive' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Arşiv
            </button>
          </div>
        </div>
      </div>

      {/* Mobile-Responsive Podcast Grid/List */}
      <div className="space-y-4">
        {/* Desktop Table Header - Hidden on Mobile */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-4 px-6 py-4 bg-gray-800 rounded-lg text-xs font-medium text-gray-400 uppercase tracking-wider">
          <div className="col-span-1">ID</div>
          <div className="col-span-3">TITLE</div>
          <div className="col-span-2">TYPE</div>
          <div className="col-span-2">USER</div>
          <div className="col-span-1">STATUS</div>
          <div className="col-span-1">VALID</div>
          <div className="col-span-1">ÇÖZÜM</div>
          <div className="col-span-1">ACTION</div>
        </div>

        {/* Mobile Card / Desktop Row Layout */}
        {filteredPodcasts.map((series, index) => (
          <div 
            key={series.id}
            className="bg-gray-900 rounded-lg overflow-hidden hover:bg-gray-800 transition-colors"
          >
            {/* Desktop Row Layout */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-4 px-6 py-4 items-center">
              {/* ID */}
              <div className="col-span-1">
                <span className="text-white font-mono text-sm">
                  {String(series.id).padStart(3, '0')}
                </span>
              </div>

              {/* Title with Thumbnail */}
              <div className="col-span-3">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 bg-gray-700 rounded border border-gray-600 flex items-center justify-center overflow-hidden">
                      {series.playerBackgroundUrl ? (
                        <img 
                          src={series.playerBackgroundUrl} 
                          alt="Player Background" 
                          className="w-full h-full object-cover rounded"
                        />
                      ) : series.thumbnailUrl ? (
                        <img 
                          src={series.thumbnailUrl} 
                          alt="Podcast Thumbnail" 
                          className="w-full h-full object-cover rounded"
                        />
                      ) : (
                        <Image className="h-8 w-8 text-gray-400" />
                      )}
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-medium truncate">
                      {series.title}
                    </div>
                    {series.description && (
                      <div className="text-gray-300 text-sm truncate mb-1">
                        {series.description}
                      </div>
                    )}
                    <div className="text-gray-400 text-sm truncate">
                      {series.totalEpisodes} bölüm • {formatDuration(series.totalDurationSeconds)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Type & Categories */}
              <div className="col-span-2">
                <div className="flex flex-col space-y-1">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900 text-blue-200 w-fit">
                    Podcast
                  </span>
                  {series.primaryCategoryId && (
                    <CategoryBadge categoryId={series.primaryCategoryId} isPrimary={true} />
                  )}
                  {series.secondaryCategoryIds?.slice(0, 1).map(catId => (
                    <CategoryBadge key={catId} categoryId={catId} isPrimary={false} />
                  ))}
                </div>
              </div>

              {/* User */}
              <div className="col-span-2">
                <div className="text-white text-sm">
                  {series.author?.fullName || 'Bülent Gardiyanoğlu'}
                </div>
              </div>

              {/* Status */}
              <div className="col-span-1">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  series.subscriptionLevel > 0
                    ? 'bg-yellow-900 text-yellow-200' 
                    : 'bg-green-900 text-green-200'
                }`}>
                  {series.subscriptionLevel > 0 ? 'Paid' : 'Free'}
                </span>
              </div>

              {/* Valid */}
              <div className="col-span-1">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  series.isActive 
                    ? 'bg-green-900 text-green-200' 
                    : 'bg-red-900 text-red-200'
                }`}>
                  {series.isActive ? 'Valid' : 'Invalid'}
                </span>
              </div>

              {/* Resolution Images */}
              <div className="col-span-1">
                <div className="flex space-x-1">
                  <div 
                    className="w-12 h-8 bg-gray-700 rounded border border-gray-600 flex items-center justify-center cursor-pointer hover:bg-gray-600 transition-colors"
                    title="Thumbnail"
                  >
                    {series.thumbnailUrl ? (
                      <img 
                        src={series.thumbnailUrl} 
                        alt="Thumbnail" 
                        className="w-full h-full object-cover rounded"
                      />
                    ) : (
                      <Image className="h-3 w-3 text-gray-400" />
                    )}
                  </div>
                  <div 
                    className="w-12 h-8 bg-gray-700 rounded border border-gray-600 flex items-center justify-center cursor-pointer hover:bg-gray-600 transition-colors"
                    title="Player Background"
                  >
                    {series.playerBackgroundUrl ? (
                      <img 
                        src={series.playerBackgroundUrl} 
                        alt="Player Background" 
                        className="w-full h-full object-cover rounded"
                      />
                    ) : (
                      <Volume2 className="h-3 w-3 text-gray-400" />
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="col-span-1">
                <div className="flex items-center space-x-1">
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                    onClick={() => {
                      if (series.episodes.length > 0) {
                        window.open(series.episodes[0].fileUrl, '_blank');
                      }
                    }}
                    title="İlk Bölümü Oynat"
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                  
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                    title="Seri ve Bölümleri Düzenle"
                    onClick={() => handleEditSeries(series)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  
                  <Button 
                    size="sm" 
                    variant="ghost"
                    className="h-8 w-8 p-0 text-gray-400 hover:text-red-400 hover:bg-red-900/20"
                    title="Seriyi Sil"
                    onClick={() => handleDeleteSeries(series)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <div className="lg:hidden p-4">
              <div className="flex items-start space-x-4">
                {/* Podcast Image */}
                <div className="flex-shrink-0">
                  <div className="w-20 h-20 bg-gray-700 rounded-lg border border-gray-600 flex items-center justify-center overflow-hidden">
                    {series.playerBackgroundUrl ? (
                      <img 
                        src={series.playerBackgroundUrl} 
                        alt="Player Background" 
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : series.thumbnailUrl ? (
                      <img 
                        src={series.thumbnailUrl} 
                        alt="Podcast Thumbnail" 
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <Image className="h-8 w-8 text-gray-400" />
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {/* Title and ID */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="text-white font-medium text-lg leading-5 mb-1">
                        {series.title}
                      </h3>
                      <p className="text-gray-400 text-sm">
                        #{String(series.id).padStart(3, '0')} • {series.author?.fullName || 'Bülent Gardiyanoğlu'}
                      </p>
                    </div>
                    
                    {/* Mobile Actions */}
                    <div className="flex items-center space-x-1 ml-2">
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                        onClick={() => {
                          if (series.episodes.length > 0) {
                            window.open(series.episodes[0].fileUrl, '_blank');
                          }
                        }}
                        title="İlk Bölümü Oynat"
                      >
                        <Play className="h-4 w-4" />
                      </Button>
                      
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                        title="Düzenle"
                        onClick={() => handleEditSeries(series)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="h-8 w-8 p-0 text-gray-400 hover:text-red-400 hover:bg-red-900/20"
                        title="Sil"
                        onClick={() => handleDeleteSeries(series)}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Info Row */}
                  <div className="text-gray-300 text-sm mb-2">
                    {series.totalEpisodes} bölüm • {formatDuration(series.totalDurationSeconds)}
                  </div>

                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900 text-blue-200">
                      Podcast
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      series.subscriptionLevel > 0
                        ? 'bg-yellow-900 text-yellow-200' 
                        : 'bg-green-900 text-green-200'
                    }`}>
                      {series.subscriptionLevel > 0 ? 'Paid' : 'Free'}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      series.isActive 
                        ? 'bg-green-900 text-green-200' 
                        : 'bg-red-900 text-red-200'
                    }`}>
                      {series.isActive ? 'Valid' : 'Invalid'}
                    </span>
                  </div>

                  {/* Categories */}
                  <div className="flex flex-wrap gap-1">
                    {series.primaryCategoryId && (
                      <CategoryBadge categoryId={series.primaryCategoryId} isPrimary={true} />
                    )}
                    {series.secondaryCategoryIds?.slice(0, 2).map(catId => (
                      <CategoryBadge key={catId} categoryId={catId} isPrimary={false} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        {filteredPodcasts.length === 0 && (
          <div className="text-center py-12 border-t border-gray-700">
            <Music className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-400 mb-2">
              Hiç podcast serisi bulunamadı
            </h3>
            <p className="text-gray-500">
              {searchQuery ? 'Arama kriterlerinize uygun podcast serisi bulunmuyor.' : 'Henüz podcast serisi yüklenmemiş.'}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Status */}
      <div className="flex justify-between items-center text-sm text-gray-400">
        <div>
          Toplam {filteredPodcasts.length} seri • {filteredPodcasts.reduce((acc, s) => acc + s.totalEpisodes, 0)} bölüm
        </div>
        <div>
          Sayfa 1 / 1
        </div>
      </div>

      {/* Podcast Series Edit Modal */}
      <PodcastSeriesEditModal
        isOpen={isModalOpen}
        onClose={() => {
          console.log('🎵 Modal onClose called');
          setIsModalOpen(false);
          setSelectedSeries(null);
        }}
        seriesData={selectedSeries}
      />
    </div>
  );
}