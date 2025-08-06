// NEFES21 Admin Panel - Content Creation Component
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import MediaUploadPanel from "./MediaUploadPanel";
import { 
  BookOpen,
  Calendar,
  Mic,
  Video,
  FileText,
  Image,
  Music,
  Save,
  Eye,
  Loader2,
  Plus,
  X,
  Tag,
  Globe,
  Clock,
  Star,
  Users
} from "lucide-react";

const contentSchema = z.object({
  title: z.string().min(3, "Başlık en az 3 karakter olmalı"),
  description: z.string().min(10, "Açıklama en az 10 karakter olmalı"),
  content: z.string().min(50, "İçerik en az 50 karakter olmalı"),
  contentType: z.enum(["course", "event", "blog", "podcast", "video", "meditation"]),
  categoryId: z.number().optional(),
  tags: z.array(z.string()).default([]),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isPremium: z.boolean().default(false),
  estimatedDuration: z.number().optional(),
  price: z.number().optional(),
  maxParticipants: z.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

type ContentFormData = z.infer<typeof contentSchema>;

interface MediaFile {
  id: number;
  fileName: string;
  originalName: string;
  url: string;
  mimeType: string;
}

interface ContentMedia {
  images: MediaFile[];
  videos: MediaFile[];
  audios: MediaFile[];
  documents: MediaFile[];
}

export default function ContentCreationPanel() {
  const [activeTab, setActiveTab] = useState("details");
  const [contentMedia, setContentMedia] = useState<ContentMedia>({
    images: [],
    videos: [],
    audios: [],
    documents: []
  });
  const [newTag, setNewTag] = useState("");
  const [isPreview, setIsPreview] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ContentFormData>({
    resolver: zodResolver(contentSchema),
    defaultValues: {
      title: "",
      description: "",
      content: "",
      contentType: "course",
      tags: [],
      isPublished: false,
      isFeatured: false,
      isPremium: false,
    },
  });

  const createContentMutation = useMutation({
    mutationFn: async (data: ContentFormData & { media: ContentMedia }) => {
      return await apiRequest("POST", "/api/content", data);
    },
    onSuccess: () => {
      toast({
        title: "Başarılı",
        description: "İçerik başarıyla oluşturuldu",
      });
      form.reset();
      setContentMedia({ images: [], videos: [], audios: [], documents: [] });
      queryClient.invalidateQueries({ queryKey: ["/api/content"] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "İçerik oluşturulamadı",
        variant: "destructive",
      });
    }
  });

  const handleMediaUpload = (type: keyof ContentMedia) => (files: MediaFile[]) => {
    setContentMedia(prev => ({
      ...prev,
      [type]: [...prev[type], ...files]
    }));
  };

  const removeMedia = (type: keyof ContentMedia, fileId: number) => {
    setContentMedia(prev => ({
      ...prev,
      [type]: prev[type].filter(file => file.id !== fileId)
    }));
  };

  const addTag = () => {
    if (newTag.trim() && !form.getValues("tags").includes(newTag.trim())) {
      const currentTags = form.getValues("tags");
      form.setValue("tags", [...currentTags, newTag.trim()]);
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    const currentTags = form.getValues("tags");
    form.setValue("tags", currentTags.filter(tag => tag !== tagToRemove));
  };

  const onSubmit = (data: ContentFormData) => {
    const contentData = {
      ...data,
      media: contentMedia
    };
    
    createContentMutation.mutate(contentData);
  };

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case 'course': return <BookOpen className="w-4 h-4" />;
      case 'event': return <Calendar className="w-4 h-4" />;
      case 'blog': return <FileText className="w-4 h-4" />;
      case 'podcast': return <Mic className="w-4 h-4" />;
      case 'video': return <Video className="w-4 h-4" />;
      case 'meditation': return <Star className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getContentTypeLabel = (type: string) => {
    switch (type) {
      case 'course': return 'Kurs';
      case 'event': return 'Etkinlik';
      case 'blog': return 'Blog Yazısı';
      case 'podcast': return 'Podcast';
      case 'video': return 'Video';
      case 'meditation': return 'Meditasyon';
      default: return 'İçerik';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Yeni İçerik Oluştur</h1>
          <p className="text-gray-600">
            Platformunuz için kapsamlı medya içeriği oluşturun
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            onClick={() => setIsPreview(!isPreview)}
          >
            <Eye className="w-4 h-4 mr-2" />
            {isPreview ? 'Düzenleme' : 'Önizleme'}
          </Button>
          
          <Button 
            onClick={form.handleSubmit(onSubmit)}
            disabled={createContentMutation.isPending}
          >
            {createContentMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Kaydediliyor...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Kaydet
              </>
            )}
          </Button>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="details">Detaylar</TabsTrigger>
            <TabsTrigger value="media">Medya</TabsTrigger>
            <TabsTrigger value="settings">Ayarlar</TabsTrigger>
            <TabsTrigger value="preview">Önizleme</TabsTrigger>
          </TabsList>

          {/* Content Details */}
          <TabsContent value="details" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Temel Bilgiler</CardTitle>
                <CardDescription>
                  İçeriğinizin temel bilgilerini girin
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Content Type */}
                <div className="space-y-2">
                  <Label>İçerik Türü</Label>
                  <Select 
                    value={form.watch("contentType")} 
                    onValueChange={(value) => form.setValue("contentType", value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue>
                        <div className="flex items-center gap-2">
                          {getContentTypeIcon(form.watch("contentType"))}
                          {getContentTypeLabel(form.watch("contentType"))}
                        </div>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="course">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4" />
                          Kurs
                        </div>
                      </SelectItem>
                      <SelectItem value="event">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          Etkinlik
                        </div>
                      </SelectItem>
                      <SelectItem value="blog">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          Blog Yazısı
                        </div>
                      </SelectItem>
                      <SelectItem value="podcast">
                        <div className="flex items-center gap-2">
                          <Mic className="w-4 h-4" />
                          Podcast
                        </div>
                      </SelectItem>
                      <SelectItem value="video">
                        <div className="flex items-center gap-2">
                          <Video className="w-4 h-4" />
                          Video
                        </div>
                      </SelectItem>
                      <SelectItem value="meditation">
                        <div className="flex items-center gap-2">
                          <Star className="w-4 h-4" />
                          Meditasyon
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <Label>Başlık</Label>
                  <Input 
                    placeholder="İçerik başlığını girin"
                    {...form.register("title")}
                  />
                  {form.formState.errors.title && (
                    <p className="text-sm text-red-500">
                      {form.formState.errors.title.message}
                    </p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label>Açıklama</Label>
                  <Textarea 
                    placeholder="İçerik açıklamasını girin"
                    rows={3}
                    {...form.register("description")}
                  />
                  {form.formState.errors.description && (
                    <p className="text-sm text-red-500">
                      {form.formState.errors.description.message}
                    </p>
                  )}
                </div>

                {/* Content */}
                <div className="space-y-2">
                  <Label>İçerik</Label>
                  <Textarea 
                    placeholder="Detaylı içerik yazın"
                    rows={8}
                    {...form.register("content")}
                  />
                  {form.formState.errors.content && (
                    <p className="text-sm text-red-500">
                      {form.formState.errors.content.message}
                    </p>
                  )}
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <Label>Etiketler</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Etiket ekle"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    />
                    <Button type="button" onClick={addTag}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  {form.watch("tags").length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {form.watch("tags").map((tag, index) => (
                        <Badge key={index} variant="secondary" className="flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          {tag}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 ml-1"
                            onClick={() => removeTag(tag)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Duration & Price for certain content types */}
                {(form.watch("contentType") === "course" || form.watch("contentType") === "event") && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Tahmini Süre (dakika)</Label>
                      <Input 
                        type="number"
                        placeholder="60"
                        {...form.register("estimatedDuration", { valueAsNumber: true })}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Fiyat (TL)</Label>
                      <Input 
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...form.register("price", { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                )}

                {/* Event specific fields */}
                {form.watch("contentType") === "event" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Başlangıç Tarihi</Label>
                      <Input 
                        type="datetime-local"
                        {...form.register("startDate")}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Bitiş Tarihi</Label>
                      <Input 
                        type="datetime-local"
                        {...form.register("endDate")}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Maksimum Katılımcı</Label>
                      <Input 
                        type="number"
                        placeholder="50"
                        {...form.register("maxParticipants", { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Media Content */}
          <TabsContent value="media" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Images */}
              <MediaUploadPanel 
                contentType="image"
                onUploadComplete={handleMediaUpload("images")}
                maxFiles={5}
              />

              {/* Videos */}
              <MediaUploadPanel 
                contentType="video"
                onUploadComplete={handleMediaUpload("videos")}
                maxFiles={3}
              />

              {/* Audio */}
              <MediaUploadPanel 
                contentType="audio"
                onUploadComplete={handleMediaUpload("audios")}
                maxFiles={5}
              />

              {/* Documents */}
              <MediaUploadPanel 
                contentType="document"
                onUploadComplete={handleMediaUpload("documents")}
                maxFiles={10}
              />
            </div>

            {/* Media Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Medya Özeti</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div className="space-y-2">
                    <Image className="w-8 h-8 mx-auto text-blue-500" />
                    <div className="font-medium">{contentMedia.images.length}</div>
                    <div className="text-sm text-gray-500">Resim</div>
                  </div>
                  <div className="space-y-2">
                    <Video className="w-8 h-8 mx-auto text-green-500" />
                    <div className="font-medium">{contentMedia.videos.length}</div>
                    <div className="text-sm text-gray-500">Video</div>
                  </div>
                  <div className="space-y-2">
                    <Music className="w-8 h-8 mx-auto text-purple-500" />
                    <div className="font-medium">{contentMedia.audios.length}</div>
                    <div className="text-sm text-gray-500">Ses</div>
                  </div>
                  <div className="space-y-2">
                    <FileText className="w-8 h-8 mx-auto text-orange-500" />
                    <div className="font-medium">{contentMedia.documents.length}</div>
                    <div className="text-sm text-gray-500">Doküman</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Yayın Ayarları</CardTitle>
                <CardDescription>
                  İçeriğinizin görünürlük ayarlarını düzenleyin
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label>Yayınla</Label>
                    <p className="text-sm text-gray-500">
                      İçerik hemen yayınlansın mı?
                    </p>
                  </div>
                  <Switch
                    checked={form.watch("isPublished")}
                    onCheckedChange={(checked) => form.setValue("isPublished", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label>Öne Çıkarılmış</Label>
                    <p className="text-sm text-gray-500">
                      Ana sayfada öne çıksın mı?
                    </p>
                  </div>
                  <Switch
                    checked={form.watch("isFeatured")}
                    onCheckedChange={(checked) => form.setValue("isFeatured", checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label>Premium İçerik</Label>
                    <p className="text-sm text-gray-500">
                      Sadece premium üyeler erişebilsin mi?
                    </p>
                  </div>
                  <Switch
                    checked={form.watch("isPremium")}
                    onCheckedChange={(checked) => form.setValue("isPremium", checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Preview */}
          <TabsContent value="preview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>İçerik Önizlemesi</CardTitle>
                <CardDescription>
                  İçeriğinizin nasıl görüneceğini inceleyin
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    {getContentTypeIcon(form.watch("contentType"))}
                    <Badge variant="outline">
                      {getContentTypeLabel(form.watch("contentType"))}
                    </Badge>
                    {form.watch("isPremium") && (
                      <Badge variant="secondary">Premium</Badge>
                    )}
                    {form.watch("isFeatured") && (
                      <Badge variant="default">Öne Çıkarılmış</Badge>
                    )}
                  </div>
                  
                  <h2 className="text-xl font-bold">
                    {form.watch("title") || "İçerik başlığı"}
                  </h2>
                  
                  <p className="text-gray-600">
                    {form.watch("description") || "İçerik açıklaması"}
                  </p>
                  
                  <div className="prose max-w-none">
                    <p>{form.watch("content") || "İçerik detayları"}</p>
                  </div>

                  {form.watch("tags").length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {form.watch("tags").map((tag, index) => (
                        <Badge key={index} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Media Preview */}
                  {(contentMedia.images.length > 0 || contentMedia.videos.length > 0 || 
                    contentMedia.audios.length > 0 || contentMedia.documents.length > 0) && (
                    <div className="mt-6">
                      <h3 className="font-medium mb-4">Ekli Medya</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {contentMedia.images.map((file) => (
                          <div key={file.id} className="text-center">
                            <div className="w-16 h-16 mx-auto mb-2 bg-blue-50 rounded-lg flex items-center justify-center">
                              <Image className="w-6 h-6 text-blue-500" />
                            </div>
                            <p className="text-xs text-gray-500 truncate">{file.originalName}</p>
                          </div>
                        ))}
                        {contentMedia.videos.map((file) => (
                          <div key={file.id} className="text-center">
                            <div className="w-16 h-16 mx-auto mb-2 bg-green-50 rounded-lg flex items-center justify-center">
                              <Video className="w-6 h-6 text-green-500" />
                            </div>
                            <p className="text-xs text-gray-500 truncate">{file.originalName}</p>
                          </div>
                        ))}
                        {contentMedia.audios.map((file) => (
                          <div key={file.id} className="text-center">
                            <div className="w-16 h-16 mx-auto mb-2 bg-purple-50 rounded-lg flex items-center justify-center">
                              <Music className="w-6 h-6 text-purple-500" />
                            </div>
                            <p className="text-xs text-gray-500 truncate">{file.originalName}</p>
                          </div>
                        ))}
                        {contentMedia.documents.map((file) => (
                          <div key={file.id} className="text-center">
                            <div className="w-16 h-16 mx-auto mb-2 bg-orange-50 rounded-lg flex items-center justify-center">
                              <FileText className="w-6 h-6 text-orange-500" />
                            </div>
                            <p className="text-xs text-gray-500 truncate">{file.originalName}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </form>
    </div>
  );
}