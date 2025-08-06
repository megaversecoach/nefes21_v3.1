import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Image,
  Plus,
  Edit,
  Trash2,
  Upload,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Eye,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface SiteImage {
  id: number;
  imageKey: string;
  pageName: string;
  imageUrl: string;
  altText?: string;
  title?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const pageOptions = [
  { value: 'home', label: 'Ana Sayfa' },
  { value: 'courses', label: 'Kurslar' },
  { value: 'events', label: 'Etkinlikler' },
  { value: 'blogs', label: 'Blog' },
  { value: 'store', label: 'Mağaza' },
  { value: 'comments', label: 'Yorumlar' },
  { value: 'media', label: 'Medya' },
  { value: 'analysis', label: 'Analiz' },
  { value: 'auth', label: 'Giriş Sayfası' }
];

export default function SiteImagesPanel() {
  const [editingImage, setEditingImage] = useState<SiteImage | null>(null);
  const [newImage, setNewImage] = useState({
    imageKey: '',
    pageName: '',
    imageUrl: '',
    altText: '',
    title: '',
    description: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [pageFilter, setPageFilter] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch site images
  const { data: images = [], isLoading } = useQuery({
    queryKey: ['/api/site-images'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/site-images');
      return response.data;
    }
  });

  // Create image mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest('POST', '/api/site-images', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/site-images'] });
      setNewImage({
        imageKey: '',
        pageName: '',
        imageUrl: '',
        altText: '',
        title: '',
        description: ''
      });
      setIsDialogOpen(false);
      toast({
        title: "Başarılı",
        description: "Site resmi başarıyla eklendi"
      });
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Site resmi eklenirken hata oluştu",
        variant: "destructive"
      });
    }
  });

  // Update image mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => apiRequest('PUT', `/api/site-images/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/site-images'] });
      setEditingImage(null);
      toast({
        title: "Başarılı",
        description: "Site resmi başarıyla güncellendi"
      });
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Site resmi güncellenirken hata oluştu",
        variant: "destructive"
      });
    }
  });

  // Delete image mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest('DELETE', `/api/site-images/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/site-images'] });
      toast({
        title: "Başarılı",
        description: "Site resmi başarıyla silindi"
      });
    },
    onError: () => {
      toast({
        title: "Hata",
        description: "Site resmi silinirken hata oluştu",
        variant: "destructive"
      });
    }
  });

  // Filter images
  const filteredImages = images.filter((image: SiteImage) => {
    const matchesSearch = searchTerm === '' || 
      image.imageKey.toLowerCase().includes(searchTerm.toLowerCase()) ||
      image.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      image.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesPage = pageFilter === '' || image.pageName === pageFilter;
    
    return matchesSearch && matchesPage;
  });

  const handleCreateImage = () => {
    if (!newImage.imageKey || !newImage.pageName || !newImage.imageUrl) {
      toast({
        title: "Hata",
        description: "Lütfen gerekli alanları doldurun",
        variant: "destructive"
      });
      return;
    }
    
    createMutation.mutate(newImage);
  };

  const handleUpdateImage = () => {
    if (!editingImage) return;
    
    updateMutation.mutate({
      id: editingImage.id,
      imageKey: editingImage.imageKey,
      pageName: editingImage.pageName,
      imageUrl: editingImage.imageUrl,
      altText: editingImage.altText,
      title: editingImage.title,
      description: editingImage.description
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Site Resimleri Yönetimi</h2>
          <p className="text-gray-400">Tüm sayfaların resimlerini yönetin</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-red-600 hover:bg-red-700">
              <Plus className="w-4 h-4 mr-2" />
              Yeni Resim Ekle
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl bg-gray-900 border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-white">Yeni Site Resmi Ekle</DialogTitle>
              <DialogDescription className="text-gray-400">
                Site için yeni bir resim ekleyin
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Resim Anahtarı</Label>
                  <Input
                    value={newImage.imageKey}
                    onChange={(e) => setNewImage({...newImage, imageKey: e.target.value})}
                    placeholder="hero_image, featured_course_1 vb."
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-white">Sayfa</Label>
                  <Select value={newImage.pageName} onValueChange={(value) => setNewImage({...newImage, pageName: value})}>
                    <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                      <SelectValue placeholder="Sayfa seçin" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      {pageOptions.map(option => (
                        <SelectItem key={option.value} value={option.value} className="text-white hover:bg-gray-700">
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Resim URL</Label>
                <Input
                  value={newImage.imageUrl}
                  onChange={(e) => setNewImage({...newImage, imageUrl: e.target.value})}
                  placeholder="https://images.unsplash.com/..."
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Başlık</Label>
                <Input
                  value={newImage.title}
                  onChange={(e) => setNewImage({...newImage, title: e.target.value})}
                  placeholder="Resim başlığı"
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Alt Text</Label>
                <Input
                  value={newImage.altText}
                  onChange={(e) => setNewImage({...newImage, altText: e.target.value})}
                  placeholder="Erişilebilirlik için alt metin"
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Açıklama</Label>
                <Textarea
                  value={newImage.description}
                  onChange={(e) => setNewImage({...newImage, description: e.target.value})}
                  placeholder="Resim açıklaması"
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 mt-6">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                İptal
              </Button>
              <Button 
                onClick={handleCreateImage}
                disabled={createMutation.isPending}
                className="bg-red-600 hover:bg-red-700"
              >
                {createMutation.isPending ? 'Ekleniyor...' : 'Ekle'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex space-x-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Resim ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-gray-800 border-gray-600 text-white"
            />
          </div>
        </div>
        
        <Select value={pageFilter} onValueChange={setPageFilter}>
          <SelectTrigger className="w-48 bg-gray-800 border-gray-600 text-white">
            <SelectValue placeholder="Tüm Sayfalar" />
          </SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-600">
            <SelectItem value="" className="text-white hover:bg-gray-700">Tüm Sayfalar</SelectItem>
            {pageOptions.map(option => (
              <SelectItem key={option.value} value={option.value} className="text-white hover:bg-gray-700">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Images Table */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Site Resimleri ({filteredImages.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-400">Resimler yükleniyor...</p>
            </div>
          ) : filteredImages.length === 0 ? (
            <div className="text-center py-8">
              <Image className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">Henüz resim eklenmemiş</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700">
                  <TableHead className="text-gray-300">Önizleme</TableHead>
                  <TableHead className="text-gray-300">Anahtar</TableHead>
                  <TableHead className="text-gray-300">Sayfa</TableHead>
                  <TableHead className="text-gray-300">Başlık</TableHead>
                  <TableHead className="text-gray-300">Durum</TableHead>
                  <TableHead className="text-gray-300">Güncelleme</TableHead>
                  <TableHead className="text-gray-300">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredImages.map((image: SiteImage) => (
                  <TableRow key={image.id} className="border-gray-700">
                    <TableCell>
                      <div className="w-16 h-12 bg-gray-800 rounded-lg overflow-hidden">
                        <img 
                          src={image.imageUrl} 
                          alt={image.altText || image.title || 'Site resmi'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCA2NCA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjQ4IiBmaWxsPSIjNGI1NTYzIi8+CjxwYXRoIGQ9Ik0yNCAyNEwyNCAyNEwyNCAyNFoiIHN0cm9rZT0iIzllYTNhZiIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KPC9zdmc+';
                          }}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-white font-mono text-sm">{image.imageKey}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-gray-700 text-gray-300">
                        {pageOptions.find(p => p.value === image.pageName)?.label || image.pageName}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-white">{image.title || '-'}</TableCell>
                    <TableCell>
                      {image.isActive ? (
                        <Badge className="bg-green-600 text-white">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Aktif
                        </Badge>
                      ) : (
                        <Badge variant="destructive">
                          <XCircle className="w-3 h-3 mr-1" />
                          Pasif
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-gray-400 text-sm">
                      {new Date(image.updatedAt).toLocaleDateString('tr-TR')}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(image.imageUrl, '_blank')}
                          className="border-gray-600 text-gray-300 hover:bg-gray-700"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingImage(image)}
                          className="border-gray-600 text-gray-300 hover:bg-gray-700"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteMutation.mutate(image.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      {editingImage && (
        <Dialog open={!!editingImage} onOpenChange={() => setEditingImage(null)}>
          <DialogContent className="max-w-2xl bg-gray-900 border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-white">Site Resmini Düzenle</DialogTitle>
              <DialogDescription className="text-gray-400">
                Site resminin bilgilerini güncelleyin
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-white">Resim Anahtarı</Label>
                  <Input
                    value={editingImage.imageKey}
                    onChange={(e) => setEditingImage({...editingImage, imageKey: e.target.value})}
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-white">Sayfa</Label>
                  <Select value={editingImage.pageName} onValueChange={(value) => setEditingImage({...editingImage, pageName: value})}>
                    <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      {pageOptions.map(option => (
                        <SelectItem key={option.value} value={option.value} className="text-white hover:bg-gray-700">
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Resim URL</Label>
                <Input
                  value={editingImage.imageUrl}
                  onChange={(e) => setEditingImage({...editingImage, imageUrl: e.target.value})}
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Başlık</Label>
                <Input
                  value={editingImage.title || ''}
                  onChange={(e) => setEditingImage({...editingImage, title: e.target.value})}
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Alt Text</Label>
                <Input
                  value={editingImage.altText || ''}
                  onChange={(e) => setEditingImage({...editingImage, altText: e.target.value})}
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-white">Açıklama</Label>
                <Textarea
                  value={editingImage.description || ''}
                  onChange={(e) => setEditingImage({...editingImage, description: e.target.value})}
                  className="bg-gray-800 border-gray-600 text-white"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 mt-6">
              <Button variant="outline" onClick={() => setEditingImage(null)}>
                İptal
              </Button>
              <Button 
                onClick={handleUpdateImage}
                disabled={updateMutation.isPending}
                className="bg-red-600 hover:bg-red-700"
              >
                {updateMutation.isPending ? 'Güncelleniyor...' : 'Güncelle'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}