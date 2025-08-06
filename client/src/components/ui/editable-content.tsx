import { useState, useEffect } from 'react';
import { Edit3, Save, X, Image as ImageIcon } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';
import { Textarea } from './textarea';
import { ImageUpload } from './image-upload';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

interface EditableContentProps {
  pageName: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultHeroImage?: string;
  className?: string;
  canEdit?: boolean;
}

interface PageContent {
  id: number;
  pageName: string;
  title: string;
  description?: string;
  metaDescription?: string;
  content: string;
  heroImage?: string;
  images?: string;
  seoKeywords?: string;
  isActive: boolean;
}

export function EditableContent({
  pageName,
  defaultTitle = "NEFES21",
  defaultDescription = "Kişisel Gelişim ve Ruhsal Analiz Platformu",
  defaultHeroImage = "/images/default-hero.jpg",
  className,
  canEdit = false
}: EditableContentProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: defaultTitle,
    description: defaultDescription,
    heroImage: defaultHeroImage,
    metaDescription: '',
    seoKeywords: ''
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch page content
  const { data: pageContent, isLoading } = useQuery({
    queryKey: ['/api/content', pageName],
    retry: false,
    throwOnError: false, // Don't throw on 404s, just return undefined
  });

  // Update page content mutation
  const updateContentMutation = useMutation({
    mutationFn: async (updates: Partial<PageContent>) => {
      return await apiRequest('PUT', `/api/content/${pageName}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/content', pageName] });
      setIsEditing(false);
      toast({
        title: "Başarılı",
        description: "Sayfa içeriği güncellendi.",
      });
    },
    onError: (error) => {
      console.error('Content update error:', error);
      toast({
        title: "Hata",
        description: "İçerik güncellenirken bir hata oluştu.",
        variant: "destructive",
      });
    },
  });

  // Create page content mutation
  const createContentMutation = useMutation({
    mutationFn: async (content: any) => {
      return await apiRequest('POST', '/api/content', content);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/content', pageName] });
      setIsEditing(false);
      toast({
        title: "Başarılı",
        description: "Sayfa içeriği oluşturuldu.",
      });
    },
    onError: (error) => {
      console.error('Content creation error:', error);
      toast({
        title: "Hata",
        description: "İçerik oluşturulurken bir hata oluştu.",
        variant: "destructive",
      });
    },
  });

  // Update editData when pageContent loads
  useEffect(() => {
    if (pageContent?.data) {
      const content = pageContent.data;
      setEditData({
        title: content.title || defaultTitle,
        description: content.description || defaultDescription,
        heroImage: content.heroImage || defaultHeroImage,
        metaDescription: content.metaDescription || '',
        seoKeywords: content.seoKeywords || ''
      });
    }
  }, [pageContent, defaultTitle, defaultDescription, defaultHeroImage]);

  const handleSave = () => {
    const contentData = {
      ...editData,
      pageName,
      content: JSON.stringify(editData),
      isActive: true
    };

    if (pageContent?.data) {
      updateContentMutation.mutate(contentData);
    } else {
      createContentMutation.mutate(contentData);
    }
  };

  const handleCancel = () => {
    if (pageContent?.data) {
      const content = pageContent.data;
      setEditData({
        title: content.title || defaultTitle,
        description: content.description || defaultDescription,
        heroImage: content.heroImage || defaultHeroImage,
        metaDescription: content.metaDescription || '',
        seoKeywords: content.seoKeywords || ''
      });
    } else {
      setEditData({
        title: defaultTitle,
        description: defaultDescription,
        heroImage: defaultHeroImage,
        metaDescription: '',
        seoKeywords: ''
      });
    }
    setIsEditing(false);
  };

  const currentData = pageContent?.data || editData;

  if (isLoading) {
    return (
      <div className={cn("animate-pulse space-y-4", className)}>
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
        <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded"></div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Edit Controls */}
      {canEdit && (
        <div className="flex justify-end space-x-2">
          {!isEditing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-2"
            >
              <Edit3 className="h-4 w-4" />
              <span>Düzenle</span>
            </Button>
          ) : (
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>İptal</span>
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={updateContentMutation.isPending || createContentMutation.isPending}
                className="flex items-center space-x-2"
              >
                <Save className="h-4 w-4" />
                <span>Kaydet</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Hero Image */}
      <div className="relative">
        {isEditing ? (
          <div className="space-y-4">
            <label className="text-sm font-medium flex items-center space-x-2">
              <ImageIcon className="h-4 w-4" />
              <span>Ana Resim</span>
            </label>
            <ImageUpload
              value={editData.heroImage}
              onChange={(url) => setEditData(prev => ({ ...prev, heroImage: url }))}
              className="h-48"
            />
          </div>
        ) : (
          <div className="relative h-48 md:h-64 lg:h-80 rounded-lg overflow-hidden">
            <img
              src={currentData.heroImage || defaultHeroImage}
              alt={currentData.title || defaultTitle}
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = defaultHeroImage;
              }}
            />
            <div className="absolute inset-0 bg-black bg-opacity-30"></div>
          </div>
        )}
      </div>

      {/* Title */}
      <div>
        {isEditing ? (
          <div className="space-y-2">
            <label className="text-sm font-medium">Başlık</label>
            <Input
              value={editData.title}
              onChange={(e) => setEditData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Sayfa başlığı"
              className="text-2xl font-bold"
            />
          </div>
        ) : (
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-center text-gray-900 dark:text-white">
            {currentData.title || defaultTitle}
          </h1>
        )}
      </div>

      {/* Description */}
      <div>
        {isEditing ? (
          <div className="space-y-2">
            <label className="text-sm font-medium">Açıklama</label>
            <Textarea
              value={editData.description}
              onChange={(e) => setEditData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Sayfa açıklaması"
              rows={3}
            />
          </div>
        ) : (
          <p className="text-center text-gray-600 dark:text-gray-300 text-lg md:text-xl">
            {currentData.description || defaultDescription}
          </p>
        )}
      </div>

      {/* SEO Fields (only in edit mode) */}
      {isEditing && (
        <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <h3 className="font-medium text-sm text-gray-700 dark:text-gray-300">SEO Ayarları</h3>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Meta Açıklama</label>
            <Textarea
              value={editData.metaDescription}
              onChange={(e) => setEditData(prev => ({ ...prev, metaDescription: e.target.value }))}
              placeholder="SEO için meta açıklama (160 karakter)"
              rows={2}
              maxLength={160}
            />
            <div className="text-xs text-gray-500">
              {editData.metaDescription.length}/160 karakter
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Anahtar Kelimeler</label>
            <Input
              value={editData.seoKeywords}
              onChange={(e) => setEditData(prev => ({ ...prev, seoKeywords: e.target.value }))}
              placeholder="anahtar, kelimeler, virgülle, ayrılmış"
            />
          </div>
        </div>
      )}
    </div>
  );
}