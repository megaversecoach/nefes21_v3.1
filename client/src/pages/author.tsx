import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  PenTool, 
  FileText, 
  Eye, 
  Edit, 
  Trash2, 
  Plus, 
  BarChart3,
  Calendar,
  Heart,
  MessageSquare,
  User,
  Upload,
  Save,
  X,
  Settings,
  Video,
  Music,
  Image
} from "lucide-react";

interface AuthorStats {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  inReviewPosts: number;
  totalViews: number;
  totalLikes: number;
}

interface BlogPost {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  status: 'draft' | 'review' | 'published' | 'archived';
  featured_image?: string;
  category_id?: number;
  views_count: number;
  reading_time: number;
  tags: string[];
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export default function Author() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [isEditing, setIsEditing] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  
  // Form states
  const [postForm, setPostForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    category_id: '',
    featured_image: '',
    video_url: '',
    audio_url: '',
    media_type: 'text',
    tags: '',
    status: 'draft' as 'draft' | 'review' | 'published' | 'archived'
  });

  // Authentication check - only redirect if not loading and definitely not authorized
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = '/auth?redirect=/author';
    } else if (!authLoading && isAuthenticated && user?.role !== 'author') {
      window.location.href = '/';
    }
  }, [authLoading, isAuthenticated, user]);

  // Show loading if auth is still loading
  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  // Show unauthorized if not author
  if (!isAuthenticated || user?.role !== 'author') {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Yetkisiz Erişim</h1>
          <p className="text-slate-600">Bu sayfaya erişim yetkiniz bulunmamaktadır.</p>
        </div>
      </div>
    );
  }

  // Get author statistics
  const { data: authorStats } = useQuery<AuthorStats>({
    queryKey: ['/api/author/stats'],
    enabled: isAuthenticated && user?.role === 'author',
  });

  // Get author's blog posts
  const { data: blogPosts } = useQuery<BlogPost[]>({
    queryKey: ['/api/author/posts'],
    enabled: isAuthenticated && user?.role === 'author',
  });

  // Create/Update blog post mutation
  const savePostMutation = useMutation({
    mutationFn: async (postData: any) => {
      if (editingPost) {
        return await apiRequest('PUT', `/api/author/posts/${editingPost.id}`, postData);
      } else {
        return await apiRequest('POST', '/api/author/posts', postData);
      }
    },
    onSuccess: () => {
      toast({
        title: "Başarılı",
        description: editingPost ? "Yazı güncellendi" : "Yeni yazı oluşturuldu",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/author/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/author/stats'] });
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "İşlem başarısız oldu",
        variant: "destructive",
      });
    },
  });

  // Delete post mutation
  const deletePostMutation = useMutation({
    mutationFn: async (postId: number) => {
      return await apiRequest('DELETE', `/api/author/posts/${postId}`);
    },
    onSuccess: () => {
      toast({
        title: "Başarılı",
        description: "Yazı silindi",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/author/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/author/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Silme işlemi başarısız oldu",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setPostForm({
      title: '',
      excerpt: '',
      content: '',
      category_id: '',
      featured_image: '',
      video_url: '',
      audio_url: '',
      media_type: 'text',
      tags: '',
      status: 'draft'
    });
    setIsEditing(false);
    setEditingPost(null);
  };

  const handleEditPost = (post: BlogPost) => {
    setPostForm({
      title: post.title,
      excerpt: post.excerpt || '',
      content: post.content,
      category_id: post.category_id?.toString() || '',
      featured_image: post.featured_image || '',
      video_url: '',
      audio_url: '',
      media_type: 'text',
      tags: post.tags?.join(', ') || '',
      status: post.status
    });
    setEditingPost(post);
    setIsEditing(true);
    setActiveSection('content-editor');
  };

  const handleSubmitPost = () => {
    if (!postForm.title.trim()) {
      toast({
        title: "Hata",
        description: "Başlık alanı zorunludur",
        variant: "destructive",
      });
      return;
    }

    const submitData = {
      ...postForm,
      tags: postForm.tags ? postForm.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
      category_id: postForm.category_id ? parseInt(postForm.category_id) : null
    };

    savePostMutation.mutate(submitData);
  };

  // Author sidebar sections
  const authorSections = [
    { id: 'dashboard', label: 'Genel Bakış', icon: BarChart3 },
    { id: 'content-editor', label: 'İçerik Editörü', icon: PenTool },
    { id: 'my-content', label: 'İçeriklerim', icon: FileText },
    { id: 'media-manager', label: 'Medya Yöneticisi', icon: Upload },
    { id: 'profile-settings', label: 'Profil Ayarları', icon: Settings },
  ];

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { variant: 'secondary' as const, label: 'Taslak', color: 'bg-gray-100 text-gray-800' },
      review: { variant: 'outline' as const, label: 'İnceleme', color: 'bg-yellow-100 text-yellow-800' },
      published: { variant: 'default' as const, label: 'Yayında', color: 'bg-green-100 text-green-800' },
      archived: { variant: 'outline' as const, label: 'Arşiv', color: 'bg-red-100 text-red-800' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    return (
      <Badge variant={config.variant} className={config.color}>
        {config.label}
      </Badge>
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-white shadow-sm border-r border-slate-200 min-h-screen">
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">{user?.fullName}</h2>
                <p className="text-sm text-slate-600">Yazar Paneli</p>
              </div>
            </div>
          </div>

          <nav className="p-4">
            <div className="space-y-2">
              {authorSections.map(section => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                    activeSection === section.id
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <section.icon className="w-5 h-5" />
                  <span>{section.label}</span>
                </button>
              ))}
            </div>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-8">
          {/* Dashboard */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Genel Bakış</h1>
                <p className="text-slate-600">İçerik istatistikleriniz ve son durumlar</p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Toplam İçerik</CardDescription>
                    <CardTitle className="text-2xl text-blue-600">
                      {authorStats?.totalPosts || 0}
                    </CardTitle>
                  </CardHeader>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Yayında</CardDescription>
                    <CardTitle className="text-2xl text-green-600">
                      {authorStats?.publishedPosts || 0}
                    </CardTitle>
                  </CardHeader>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Toplam Görüntülenme</CardDescription>
                    <CardTitle className="text-2xl text-purple-600">
                      {authorStats?.totalViews || 0}
                    </CardTitle>
                  </CardHeader>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Toplam Beğeni</CardDescription>
                    <CardTitle className="text-2xl text-red-600">
                      {authorStats?.totalLikes || 0}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Hızlı İşlemler</CardTitle>
                  <CardDescription>Sık kullanılan işlemler</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex space-x-4">
                    <Button
                      onClick={() => {
                        resetForm();
                        setActiveSection('content-editor');
                      }}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Yeni İçerik
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setActiveSection('my-content')}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      İçeriklerimi Görüntüle
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Content Editor */}
          {activeSection === 'content-editor' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">
                    {isEditing ? 'İçerik Düzenle' : 'Yeni İçerik Oluştur'}
                  </h1>
                  <p className="text-slate-600">
                    {isEditing ? 'Mevcut içeriği düzenleyin' : 'Yeni blog yazısı oluşturun'}
                  </p>
                </div>
                {isEditing && (
                  <Button variant="outline" onClick={resetForm}>
                    <X className="w-4 h-4 mr-2" />
                    İptal Et
                  </Button>
                )}
              </div>

              <Card>
                <CardContent className="p-6 space-y-6">
                  {/* Title */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Başlık *
                    </label>
                    <Input
                      value={postForm.title}
                      onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                      placeholder="İçerik başlığını yazın..."
                    />
                  </div>

                  {/* Excerpt */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Özet
                    </label>
                    <Textarea
                      rows={3}
                      value={postForm.excerpt}
                      onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })}
                      placeholder="İçerik özetini yazın..."
                    />
                  </div>

                  {/* Content */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      İçerik *
                    </label>
                    <Textarea
                      rows={12}
                      value={postForm.content}
                      onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                      placeholder="İçeriğinizi buraya yazın..."
                    />
                  </div>

                  {/* Media Type Selection */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Medya Türü
                      </label>
                      <Select
                        value={postForm.media_type}
                        onValueChange={(value) => setPostForm({ ...postForm, media_type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">
                            <div className="flex items-center">
                              <FileText className="w-4 h-4 mr-2" />
                              Metin
                            </div>
                          </SelectItem>
                          <SelectItem value="video">
                            <div className="flex items-center">
                              <Video className="w-4 h-4 mr-2" />
                              Video
                            </div>
                          </SelectItem>
                          <SelectItem value="audio">
                            <div className="flex items-center">
                              <Music className="w-4 h-4 mr-2" />
                              Ses
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Durum
                      </label>
                      <Select
                        value={postForm.status}
                        onValueChange={(value) => setPostForm({ ...postForm, status: value as any })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Taslak</SelectItem>
                          <SelectItem value="review">İncelemeye Gönder</SelectItem>
                          <SelectItem value="published">Yayınla</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Featured Image */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Öne Çıkan Görsel URL
                    </label>
                    <Input
                      value={postForm.featured_image}
                      onChange={(e) => setPostForm({ ...postForm, featured_image: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Etiketler
                    </label>
                    <Input
                      value={postForm.tags}
                      onChange={(e) => setPostForm({ ...postForm, tags: e.target.value })}
                      placeholder="etiket1, etiket2, etiket3"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-4 pt-4 border-t">
                    <Button
                      onClick={handleSubmitPost}
                      disabled={savePostMutation.isPending}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {savePostMutation.isPending ? (
                        <>
                          <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                          Kaydediliyor...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          {isEditing ? 'Güncelle' : 'Kaydet'}
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* My Content */}
          {activeSection === 'my-content' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">İçeriklerim</h1>
                  <p className="text-slate-600">Tüm blog yazılarınızı yönetin</p>
                </div>
                <Button
                  onClick={() => {
                    resetForm();
                    setActiveSection('content-editor');
                  }}
                  className="bg-red-600 hover:bg-red-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Yeni İçerik
                </Button>
              </div>

              {/* Content Table */}
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Başlık</TableHead>
                        <TableHead>Durum</TableHead>
                        <TableHead>Görüntülenme</TableHead>
                        <TableHead>Oluşturma Tarihi</TableHead>
                        <TableHead>İşlemler</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {blogPosts?.map(post => (
                        <TableRow key={post.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium text-slate-900">{post.title}</div>
                              {post.excerpt && (
                                <div className="text-sm text-slate-500 truncate max-w-md">
                                  {post.excerpt}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(post.status)}</TableCell>
                          <TableCell>
                            <div className="flex items-center text-slate-600">
                              <Eye className="w-4 h-4 mr-1" />
                              {post.views_count}
                            </div>
                          </TableCell>
                          <TableCell className="text-slate-600">
                            {new Date(post.created_at).toLocaleDateString('tr-TR')}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditPost(post)}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  if (confirm('Bu içeriği silmek istediğinizden emin misiniz?')) {
                                    deletePostMutation.mutate(post.id);
                                  }
                                }}
                                disabled={deletePostMutation.isPending}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Media Manager */}
          {activeSection === 'media-manager' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Medya Yöneticisi</h1>
                <p className="text-slate-600">Görseller, videolar ve ses dosyalarınızı yönetin</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Dosya Yükleme</CardTitle>
                  <CardDescription>
                    İçeriklerinizde kullanmak üzere medya dosyalarını yükleyin
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
                    <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                    <p className="text-slate-600 mb-2">
                      Dosyalarını buraya sürükleyip bırakın veya tıklayarak seçin
                    </p>
                    <p className="text-sm text-slate-500">
                      PNG, JPG, GIF, MP4, MP3 ve PDF desteklenir
                    </p>
                    <Button className="mt-4" variant="outline">
                      Dosya Seç
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Profile Settings */}
          {activeSection === 'profile-settings' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Profil Ayarları</h1>
                <p className="text-slate-600">Yazar profilinizi düzenleyin</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Genel Bilgiler</CardTitle>
                  <CardDescription>
                    Profilinizde görünecek bilgileri düzenleyin
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Ad Soyad
                    </label>
                    <Input defaultValue={user?.fullName} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      E-posta
                    </label>
                    <Input defaultValue={user?.email} disabled />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Biyografi
                    </label>
                    <Textarea
                      rows={4}
                      placeholder="Kendiniz hakkında kısa bir açıklama yazın..."
                    />
                  </div>

                  <Button className="bg-red-600 hover:bg-red-700">
                    <Save className="w-4 h-4 mr-2" />
                    Kaydet
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}