// NEFES21 - Mağaza Yönetim Paneli (Admin & MagazaAdmin)
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Star, 
  MessageSquare,
  ShoppingCart,
  Package,
  TrendingUp,
  Mail,
  Check,
  X,
  ExternalLink,
  Globe,
  MapPin
} from "lucide-react";

interface StoreProduct {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  price?: string;
  currency?: string;
  internalLink?: string;
  externalLink?: string;
  turkeyPurchaseLink?: string;
  europePurchaseLink?: string;
  isActive: boolean;
  createdAt: string;
}

interface ProductReview {
  id: number;
  productId: number;
  userName: string;
  rating?: number;
  comment: string;
  isApproved: boolean;
  createdAt: string;
}

interface ProductForm {
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  price: string;
  currency: string;
  internalLink: string;
  externalLink: string;
  turkeyPurchaseLink: string;
  europePurchaseLink: string;
}

const initialProductForm: ProductForm = {
  title: '',
  description: '',
  imageUrl: '',
  category: '',
  price: '',
  currency: 'TRY',
  internalLink: '',
  externalLink: '',
  turkeyPurchaseLink: '',
  europePurchaseLink: ''
};

export default function StoreManagementPanel() {
  const [productForm, setProductForm] = useState<ProductForm>(initialProductForm);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [showProductDialog, setShowProductDialog] = useState(false);
  const [emailForm, setEmailForm] = useState({
    title: '',
    content: '',
    targetAudience: 'all'
  });

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const categories = ['Kişisel Gelişim', 'Kişisel Gelişim ve Farkındalık', 'Kuantum', 'Aile İlişkileri'];

  // Get store products
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['/api/store/products'],
    retry: false
  });

  // Get product reviews for admin
  const { data: reviews, isLoading: reviewsLoading } = useQuery({
    queryKey: ['/api/admin/store/reviews'],
    retry: false
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (data: ProductForm) => {
      return await apiRequest("POST", "/api/store/products", data);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı!",
        description: data.message,
      });
      setProductForm(initialProductForm);
      setShowProductDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/store/products'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<ProductForm> }) => {
      return await apiRequest("PATCH", `/api/store/products/${data.id}`, data.updates);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı!",
        description: data.message,
      });
      setEditingProduct(null);
      setShowProductDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/store/products'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/store/products/${id}`);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı!",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/store/products'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Approve review mutation
  const approveReviewMutation = useMutation({
    mutationFn: async (reviewId: number) => {
      return await apiRequest("PATCH", `/api/admin/store/reviews/${reviewId}/approve`);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı!",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/store/reviews'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete review mutation
  const deleteReviewMutation = useMutation({
    mutationFn: async (reviewId: number) => {
      return await apiRequest("DELETE", `/api/admin/store/reviews/${reviewId}`);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı!",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/store/reviews'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Send email announcement mutation
  const sendEmailMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; targetAudience: string }) => {
      return await apiRequest("POST", "/api/store/announcements", data);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı!",
        description: data.message,
      });
      setEmailForm({ title: '', content: '', targetAudience: 'all' });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleSubmitProduct = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!productForm.title) {
      toast({
        title: "Eksik Bilgi",
        description: "Kitap adı zorunludur",
        variant: "destructive"
      });
      return;
    }

    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, updates: productForm });
    } else {
      createProductMutation.mutate(productForm);
    }
  };

  const handleEditProduct = (product: StoreProduct) => {
    setEditingProduct(product);
    setProductForm({
      title: product.title,
      description: product.description || '',
      imageUrl: product.imageUrl || '',
      category: product.category || '',
      price: product.price || '',
      currency: product.currency || 'TRY',
      internalLink: product.internalLink || '',
      externalLink: product.externalLink || '',
      turkeyPurchaseLink: product.turkeyPurchaseLink || '',
      europePurchaseLink: product.europePurchaseLink || ''
    });
    setShowProductDialog(true);
  };

  const handleDeleteProduct = (id: number) => {
    if (confirm('Bu ürünü silmek istediğinizden emin misiniz?')) {
      deleteProductMutation.mutate(id);
    }
  };

  const resetProductForm = () => {
    setProductForm(initialProductForm);
    setEditingProduct(null);
    setShowProductDialog(false);
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!emailForm.title || !emailForm.content) {
      toast({
        title: "Eksik Bilgi",
        description: "Başlık ve içerik alanları zorunludur",
        variant: "destructive"
      });
      return;
    }

    sendEmailMutation.mutate(emailForm);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Mağaza Yönetimi</h2>
          <p className="text-gray-600">Kitap ürünlerini ve yorumları yönetin</p>
        </div>
        
        <Dialog open={showProductDialog} onOpenChange={setShowProductDialog}>
          <DialogTrigger asChild>
            <Button onClick={() => resetProductForm()}>
              <Plus className="w-4 h-4 mr-2" />
              Yeni Ürün Ekle
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingProduct ? 'Ürün Düzenle' : 'Yeni Ürün Ekle'}
              </DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmitProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="title">Kitap Adı *</Label>
                  <Input
                    id="title"
                    value={productForm.title}
                    onChange={(e) => setProductForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Kitap adını girin"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="description">Açıklama</Label>
                  <Textarea
                    id="description"
                    value={productForm.description}
                    onChange={(e) => setProductForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Kitap açıklaması"
                    rows={3}
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="imageUrl">Kitap Görseli URL</Label>
                  <Input
                    id="imageUrl"
                    value={productForm.imageUrl}
                    onChange={(e) => setProductForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>

                <div>
                  <Label htmlFor="category">Kategori</Label>
                  <Select value={productForm.category} onValueChange={(value) => setProductForm(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Kategori seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="price">Fiyat</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="price"
                      value={productForm.price}
                      onChange={(e) => setProductForm(prev => ({ ...prev, price: e.target.value }))}
                      placeholder="29.99"
                      className="flex-1"
                    />
                    <Select value={productForm.currency} onValueChange={(value) => setProductForm(prev => ({ ...prev, currency: value }))}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TRY">TRY</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="col-span-2">
                  <Label htmlFor="turkeyPurchaseLink">Türkiye Satın Alma Linki</Label>
                  <Input
                    id="turkeyPurchaseLink"
                    value={productForm.turkeyPurchaseLink}
                    onChange={(e) => setProductForm(prev => ({ ...prev, turkeyPurchaseLink: e.target.value }))}
                    placeholder="https://trendyol.com/..."
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="europePurchaseLink">Avrupa Satın Alma Linki</Label>
                  <Input
                    id="europePurchaseLink"
                    value={productForm.europePurchaseLink}
                    onChange={(e) => setProductForm(prev => ({ ...prev, europePurchaseLink: e.target.value }))}
                    placeholder="https://amazon.de/..."
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="externalLink">Harici Mağaza Linki</Label>
                  <Input
                    id="externalLink"
                    value={productForm.externalLink}
                    onChange={(e) => setProductForm(prev => ({ ...prev, externalLink: e.target.value }))}
                    placeholder="https://idefix.com/..."
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="internalLink">Site İçi Link</Label>
                  <Input
                    id="internalLink"
                    value={productForm.internalLink}
                    onChange={(e) => setProductForm(prev => ({ ...prev, internalLink: e.target.value }))}
                    placeholder="/odeme/kitap-adi"
                  />
                </div>
              </div>

              <div className="flex space-x-2 pt-4">
                <Button 
                  type="submit" 
                  disabled={createProductMutation.isPending || updateProductMutation.isPending}
                >
                  {editingProduct ? 'Güncelle' : 'Oluştur'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={resetProductForm}
                >
                  İptal
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="products">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="products" className="flex items-center space-x-2">
            <Package className="w-4 h-4" />
            <span>Ürünler</span>
          </TabsTrigger>
          <TabsTrigger value="reviews" className="flex items-center space-x-2">
            <MessageSquare className="w-4 h-4" />
            <span>Yorumlar</span>
          </TabsTrigger>
          <TabsTrigger value="marketing" className="flex items-center space-x-2">
            <Mail className="w-4 h-4" />
            <span>E-posta Pazarlama</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="space-y-4">
          {productsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p>Ürünler yükleniyor...</p>
            </div>
          ) : !(products as any)?.data?.length ? (
            <Card>
              <CardContent className="text-center py-8">
                <Package className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">Henüz ürün yok</h3>
                <p className="text-gray-600 mb-4">İlk kitabınızı ekleyin</p>
                <Button onClick={() => setShowProductDialog(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Ürün Ekle
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {(products as any).data.map((product: StoreProduct) => (
                <Card key={product.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold leading-tight">{product.title}</h3>
                        {product.category && (
                          <Badge variant="secondary" className="mt-1">
                            {product.category}
                          </Badge>
                        )}
                      </div>
                      <div className="flex space-x-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditProduct(product)}
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteProduct(product.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>

                    {product.imageUrl && (
                      <div className="aspect-[3/4] bg-gray-100 rounded mb-3 overflow-hidden">
                        <img 
                          src={product.imageUrl} 
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {product.description && (
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                        {product.description}
                      </p>
                    )}

                    {product.price && (
                      <div className="text-lg font-bold text-green-600 mb-3">
                        {product.price} {product.currency}
                      </div>
                    )}

                    <div className="space-y-2">
                      {product.turkeyPurchaseLink && (
                        <div className="flex items-center text-xs text-gray-600">
                          <MapPin className="w-3 h-3 mr-1" />
                          <span>Türkiye linki mevcut</span>
                        </div>
                      )}
                      {product.europePurchaseLink && (
                        <div className="flex items-center text-xs text-gray-600">
                          <Globe className="w-3 h-3 mr-1" />
                          <span>Avrupa linki mevcut</span>
                        </div>
                      )}
                      {product.externalLink && (
                        <div className="flex items-center text-xs text-gray-600">
                          <ExternalLink className="w-3 h-3 mr-1" />
                          <span>Harici link mevcut</span>
                        </div>
                      )}
                    </div>

                    <div className="text-xs text-gray-500 mt-3">
                      {new Date(product.createdAt).toLocaleDateString('tr-TR')}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reviews" className="space-y-4">
          {reviewsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p>Yorumlar yükleniyor...</p>
            </div>
          ) : !(reviews as any)?.data?.length ? (
            <Card>
              <CardContent className="text-center py-8">
                <MessageSquare className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">Henüz yorum yok</h3>
                <p className="text-gray-600">Kullanıcılardan gelen yorumlar burada görünecek</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {(reviews as any).data.map((review: ProductReview) => (
                <Card key={review.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-medium">{review.userName}</span>
                          {review.rating && renderStars(review.rating)}
                          <Badge variant={review.isApproved ? "default" : "secondary"}>
                            {review.isApproved ? "Onaylandı" : "Bekliyor"}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-600">
                          Ürün ID: {review.productId} • {new Date(review.createdAt).toLocaleDateString('tr-TR')}
                        </div>
                      </div>
                      <div className="flex space-x-1">
                        {!review.isApproved && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => approveReviewMutation.mutate(review.id)}
                            disabled={approveReviewMutation.isPending}
                          >
                            <Check className="w-3 h-3" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteReviewMutation.mutate(review.id)}
                          disabled={deleteReviewMutation.isPending}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-gray-700">{review.comment}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="marketing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>E-posta Duyurusu Gönder</CardTitle>
              <CardDescription>
                Tüm üyelere yeni kitap duyurusu veya özel kampanya e-postası gönderin
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendEmail} className="space-y-4">
                <div>
                  <Label htmlFor="emailTitle">E-posta Başlığı</Label>
                  <Input
                    id="emailTitle"
                    value={emailForm.title}
                    onChange={(e) => setEmailForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Yeni kitabımız çıktı!"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="emailContent">E-posta İçeriği</Label>
                  <Textarea
                    id="emailContent"
                    value={emailForm.content}
                    onChange={(e) => setEmailForm(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Merhaba! Yeni kitabımız hakkında..."
                    rows={6}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="targetAudience">Hedef Kitle</Label>
                  <Select value={emailForm.targetAudience} onValueChange={(value) => setEmailForm(prev => ({ ...prev, targetAudience: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tüm Üyeler</SelectItem>
                      <SelectItem value="members">Sadece Aktif Üyeler</SelectItem>
                      <SelectItem value="customers">Müşteriler</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  type="submit" 
                  disabled={sendEmailMutation.isPending}
                >
                  <Mail className="w-4 h-4 mr-2" />
                  E-posta Gönder
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}