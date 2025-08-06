import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Plus, Edit2, Trash2, Settings, Search, Filter, Tag, 
  Brain, Users, Smartphone, Sprout, Building2, BarChart3, 
  GraduationCap, Shield, TrendingUp 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest } from '@/lib/queryClient';

// Icon mapping for blog categories
const iconMap = {
  Brain,
  Users,
  Smartphone,
  Sprout,
  Building2,
  BarChart3,
  GraduationCap,
  Shield,
  TrendingUp,
  Tag
};

interface BlogCategory {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  description?: string;
  iconName?: string;
  color?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface BlogSubcategory {
  id: number;
  uuid: string;
  categoryId: number;
  name: string;
  slug: string;
  description?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface ContentArticle {
  id: number;
  title: string;
  authorEmail: string;
  authorName?: string;
  category?: string;
  subcategory?: string;
  status: string;
  publishedAt: string;
}

export default function BlogCategoryManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedCategory, setSelectedCategory] = useState<BlogCategory | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showSubcategoryDialog, setShowSubcategoryDialog] = useState(false);
  const [showArticleManagement, setShowArticleManagement] = useState(false);
  
  // Category form state
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    description: '',
    iconName: 'Tag',
    color: 'bg-gradient-to-r from-blue-600 to-blue-800',
    isActive: true,
    sortOrder: 0
  });

  // Subcategory form state
  const [subcategoryForm, setSubcategoryForm] = useState({
    categoryId: 0,
    name: '',
    slug: '',
    description: '',
    isActive: true,
    sortOrder: 0
  });

  // Fetch blog categories
  const { data: categoriesResponse, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/admin/blog-categories'],
    queryFn: () => apiRequest('GET', '/api/admin/blog-categories')
  });

  // Fetch all subcategories for all categories
  const { data: allSubcategoriesResponse } = useQuery({
    queryKey: ['/api/admin/all-blog-subcategories'],
    queryFn: async () => {
      const categories = categoriesResponse?.data || [];
      const subcategoriesPromises = categories.map((category: any) =>
        apiRequest('GET', `/api/admin/blog-categories/${category.id}/subcategories`)
          .then(response => ({ categoryId: category.id, categoryName: category.name, subcategories: response.data }))
      );
      return Promise.all(subcategoriesPromises);
    },
    enabled: !!categoriesResponse?.data && categoriesResponse.data.length > 0
  });

  // Fetch content articles for categorization
  const { data: articlesResponse, isLoading: articlesLoading } = useQuery({
    queryKey: ['/api/blogs'],
    queryFn: () => apiRequest('GET', '/api/blogs')
  });

  const categories = categoriesResponse?.data || [];
  const articles = articlesResponse?.data || [];
  const allSubcategories = allSubcategoriesResponse || [];

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: (categoryData: any) => 
      apiRequest('POST', '/api/admin/blog-categories', categoryData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog-categories'] });
      setShowCategoryDialog(false);
      setCategoryForm({
        name: '',
        slug: '',
        description: '',
        iconName: 'Tag',
        color: 'bg-gradient-to-r from-blue-600 to-blue-800',
        isActive: true,
        sortOrder: 0
      });
      toast({
        title: 'Başarılı',
        description: 'Blog kategorisi oluşturuldu'
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Blog kategorisi oluşturulamadı',
        variant: 'destructive'
      });
    }
  });

  // Update category mutation
  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => 
      apiRequest('PUT', `/api/admin/blog-categories/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog-categories'] });
      setShowCategoryDialog(false);
      toast({
        title: 'Başarılı',
        description: 'Blog kategorisi güncellendi'
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Blog kategorisi güncellenemedi',
        variant: 'destructive'
      });
    }
  });

  // Delete category mutation
  const deleteCategoryMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest('DELETE', `/api/admin/blog-categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog-categories'] });
      toast({
        title: 'Başarılı',
        description: 'Blog kategorisi silindi'
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Blog kategorisi silinemedi',
        variant: 'destructive'
      });
    }
  });

  // Categorize article mutation
  const categorizeArticleMutation = useMutation({
    mutationFn: ({ articleId, categoryData }: { articleId: number; categoryData: any }) => 
      apiRequest('PUT', `/api/admin/content-articles/${articleId}/categorize`, categoryData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blogs'] });
      toast({
        title: 'Başarılı',
        description: 'Makale kategorize edildi'
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Hata',
        description: error.message || 'Makale kategorize edilemedi',
        variant: 'destructive'
      });
    }
  });

  const handleCreateCategory = () => {
    if (!categoryForm.name.trim()) {
      toast({
        title: 'Hata',
        description: 'Kategori adı gereklidir',
        variant: 'destructive'
      });
      return;
    }

    // Auto-generate slug if not provided
    const slug = categoryForm.slug || categoryForm.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    createCategoryMutation.mutate({
      ...categoryForm,
      slug
    });
  };

  const handleEditCategory = (category: BlogCategory) => {
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      iconName: category.iconName || 'Tag',
      color: category.color || 'bg-gradient-to-r from-blue-600 to-blue-800',
      isActive: category.isActive,
      sortOrder: category.sortOrder
    });
    setSelectedCategory(category);
    setShowCategoryDialog(true);
  };

  const handleUpdateCategory = () => {
    if (!selectedCategory) return;

    updateCategoryMutation.mutate({
      id: selectedCategory.id,
      data: categoryForm
    });
  };

  const handleDeleteCategory = (category: BlogCategory) => {
    if (window.confirm(`"${category.name}" kategorisini silmek istediğinizden emin misiniz?`)) {
      deleteCategoryMutation.mutate(category.id);
    }
  };

  const handleCategorizeArticle = (articleId: number, categoryId: number, category: string, subcategory?: string) => {
    categorizeArticleMutation.mutate({
      articleId,
      categoryData: {
        categoryId,
        category,
        subcategory
      }
    });
  };

  const getIconComponent = (iconName: string) => {
    const IconComponent = iconMap[iconName as keyof typeof iconMap] || Tag;
    return <IconComponent className="h-5 w-5" />;
  };

  const filteredCategories = categories.filter((category: BlogCategory) =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    category.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const uncategorizedArticles = articles.filter((article: ContentArticle) => 
    !article.category || article.category === ''
  );

  if (categoriesLoading || articlesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Blog Kategori Yönetimi</h2>
          <p className="text-gray-400">Blog kategorilerini yönetin ve yazıları kategorize edin</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
            <DialogTrigger asChild>
              <Button className="bg-red-600 hover:bg-red-700">
                <Plus className="h-4 w-4 mr-2" />
                Yeni Kategori
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-gray-900 border-gray-700">
              <DialogHeader>
                <DialogTitle className="text-white">
                  {selectedCategory ? 'Kategori Düzenle' : 'Yeni Kategori Oluştur'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-white">Kategori Adı</Label>
                  <Input
                    id="name"
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>
                <div>
                  <Label htmlFor="slug" className="text-white">URL Slug</Label>
                  <Input
                    id="slug"
                    value={categoryForm.slug}
                    onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                    className="bg-gray-800 border-gray-600 text-white"
                    placeholder="otomatik-oluşturulur"
                  />
                </div>
                <div>
                  <Label htmlFor="description" className="text-white">Açıklama</Label>
                  <Textarea
                    id="description"
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>
                <div>
                  <Label htmlFor="icon" className="text-white">İkon</Label>
                  <Select 
                    value={categoryForm.iconName} 
                    onValueChange={(value) => setCategoryForm({ ...categoryForm, iconName: value })}
                  >
                    <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      {Object.keys(iconMap).map((iconName) => (
                        <SelectItem key={iconName} value={iconName} className="text-white">
                          <div className="flex items-center gap-2">
                            {getIconComponent(iconName)}
                            {iconName}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sortOrder" className="text-white">Sıralama</Label>
                  <Input
                    id="sortOrder"
                    type="number"
                    value={categoryForm.sortOrder}
                    onChange={(e) => setCategoryForm({ ...categoryForm, sortOrder: parseInt(e.target.value) || 0 })}
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setShowCategoryDialog(false);
                      setSelectedCategory(null);
                    }}
                    className="border-gray-600 text-white hover:bg-gray-700"
                  >
                    İptal
                  </Button>
                  <Button 
                    onClick={selectedCategory ? handleUpdateCategory : handleCreateCategory}
                    className="bg-red-600 hover:bg-red-700"
                    disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                  >
                    {selectedCategory ? 'Güncelle' : 'Oluştur'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Button 
            variant="outline" 
            onClick={() => setShowArticleManagement(!showArticleManagement)}
            className="border-gray-600 text-white hover:bg-gray-700"
          >
            <Settings className="h-4 w-4 mr-2" />
            Yazı Yönetimi
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{categories.length}</div>
              <div className="text-sm text-gray-400">Toplam Kategori</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{articles.length}</div>
              <div className="text-sm text-gray-400">Toplam Makale</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{uncategorizedArticles.length}</div>
              <div className="text-sm text-gray-400">Kategorisiz Makale</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">
                {((articles.length - uncategorizedArticles.length) / articles.length * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-gray-400">Kategorize Edilmiş</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Kategori ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-gray-800 border-gray-600 text-white"
          />
        </div>
      </div>

      {/* Categories Table */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Blog Kategorileri</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-gray-700">
                <TableHead className="text-gray-300">İkon</TableHead>
                <TableHead className="text-gray-300">Kategori</TableHead>
                <TableHead className="text-gray-300">Slug</TableHead>
                <TableHead className="text-gray-300">Açıklama</TableHead>
                <TableHead className="text-gray-300">Durum</TableHead>
                <TableHead className="text-gray-300">Sıralama</TableHead>
                <TableHead className="text-gray-300">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCategories.map((category: BlogCategory) => {
                // Bu kategoriye ait alt kategorileri bul
                const categorySubcategories = allSubcategories.find(
                  (item: any) => item.categoryId === category.id
                )?.subcategories || [];

                return (
                  <React.Fragment key={category.id}>
                    {/* Ana kategori satırı */}
                    <TableRow className="border-gray-700 bg-gray-800">
                      <TableCell>
                        <div className="flex items-center justify-center w-8 h-8 rounded bg-gray-700">
                          {getIconComponent(category.iconName || 'Tag')}
                        </div>
                      </TableCell>
                      <TableCell className="text-white font-bold">{category.name}</TableCell>
                      <TableCell className="text-gray-300">{category.slug}</TableCell>
                      <TableCell className="text-gray-400 max-w-xs truncate">
                        {category.description || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={category.isActive ? 'default' : 'secondary'}
                          className={category.isActive ? 'bg-green-600' : 'bg-gray-600'}
                        >
                          {category.isActive ? 'Aktif' : 'Pasif'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-300">{category.sortOrder}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditCategory(category)}
                            className="border-gray-600 text-white hover:bg-gray-700"
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteCategory(category)}
                            className="border-red-600 text-red-400 hover:bg-red-900"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    
                    {/* Alt kategori satırları */}
                    {categorySubcategories.map((subcategory: any) => (
                      <TableRow key={`sub-${subcategory.id}`} className="border-gray-700 bg-gray-900">
                        <TableCell>
                          <div className="flex items-center justify-center w-6 h-6 rounded ml-4 bg-gray-600">
                            <Tag className="h-3 w-3 text-gray-300" />
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300 pl-8">└ {subcategory.name}</TableCell>
                        <TableCell className="text-gray-500 text-sm">{subcategory.slug}</TableCell>
                        <TableCell className="text-gray-500 text-sm">Alt kategori</TableCell>
                        <TableCell>
                          <Badge 
                            variant="secondary"
                            className="bg-blue-600 text-xs"
                          >
                            Alt Kategori
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-500">{subcategory.sortOrder}</TableCell>
                        <TableCell>
                          <div className="text-gray-500 text-sm">
                            {subcategory.name}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Article Management Section */}
      {showArticleManagement && (
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Makale Kategorilendirme</CardTitle>
            <p className="text-gray-400">Yazıları kategorilere atayın</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-white">
                Kategorisiz Makaleler ({uncategorizedArticles.length})
              </h4>
              {uncategorizedArticles.length === 0 ? (
                <p className="text-gray-400">Tüm makaleler kategorize edilmiş!</p>
              ) : (
                <div className="space-y-2">
                  {uncategorizedArticles.slice(0, 10).map((article: ContentArticle) => (
                    <div 
                      key={article.id} 
                      className="flex items-center justify-between p-3 bg-gray-800 rounded border border-gray-700"
                    >
                      <div className="flex-1">
                        <h5 className="text-white font-medium">{article.title}</h5>
                        <p className="text-sm text-gray-400">
                          Yazar: {article.authorName || article.authorEmail}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Select onValueChange={(value) => {
                          const [categoryId, categorySlug] = value.split('|');
                          const category = categories.find((c: BlogCategory) => c.id === parseInt(categoryId));
                          if (category) {
                            handleCategorizeArticle(
                              article.id, 
                              parseInt(categoryId), 
                              categorySlug
                            );
                          }
                        }}>
                          <SelectTrigger className="w-48 bg-gray-700 border-gray-600 text-white">
                            <SelectValue placeholder="Kategori seç" />
                          </SelectTrigger>
                          <SelectContent className="bg-gray-800 border-gray-600">
                            {categories.map((category: BlogCategory) => (
                              <SelectItem 
                                key={category.id} 
                                value={`${category.id}|${category.slug}`}
                                className="text-white"
                              >
                                <div className="flex items-center gap-2">
                                  {getIconComponent(category.iconName || 'Tag')}
                                  {category.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                  {uncategorizedArticles.length > 10 && (
                    <p className="text-gray-400 text-sm">
                      ve {uncategorizedArticles.length - 10} makale daha...
                    </p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}