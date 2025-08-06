import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Users, Crown, Mail, MailCheck, CheckCircle, XCircle, 
  Search, Filter, Upload, Download, Trash2, Edit,
  AlertCircle, UserCheck
} from 'lucide-react';

interface Nefes21PremiumUser {
  id: number;
  uuid: string;
  name: string;
  surname: string;
  email: string;
  age: number | null;
  gender: string;
  isActive: boolean;
  emailSent: boolean;
  emailSentAt: string | null;
  emailValidationStatus: 'pending' | 'valid' | 'invalid';
  emailValidationResult: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PremiumUserStats {
  totalUsers: number;
  sentEmails: number;
  activeUsers: number;
  validEmails: number;
  invalidEmails: number;
}

export default function Nefes21PremiumUsers() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [validationFilter, setValidationFilter] = useState<string>('all');
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [editingUser, setEditingUser] = useState<Nefes21PremiumUser | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [limit, setLimit] = useState(50);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch premium users list
  const { data: usersList = [], isLoading } = useQuery({
    queryKey: ['/api/admin/nefes21-premium-users', searchTerm, statusFilter, validationFilter, offset, limit],
    queryFn: () => {
      const token = localStorage.getItem('authToken');
      const limitParam = limit === 0 ? 100000 : limit;
      return fetch(`/api/admin/nefes21-premium-users?search=${searchTerm}&emailSent=${statusFilter === 'sent' ? 'true' : statusFilter === 'unsent' ? 'false' : ''}&limit=${limitParam}&offset=${offset}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(res => res.json()).then(data => data.data || []);
    }
  });

  // Fetch premium users statistics
  const { data: stats = { totalUsers: 0, sentEmails: 0, activeUsers: 0, validEmails: 0, invalidEmails: 0 } } = useQuery({
    queryKey: ['/api/admin/nefes21-premium-users/stats'],
    queryFn: () => {
      const token = localStorage.getItem('authToken');
      return fetch('/api/admin/nefes21-premium-users/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(res => res.json()).then(data => data.data);
    }
  });

  // Import CSV mutation
  const importCsvMutation = useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem('authToken');
      return apiRequest('/api/admin/nefes21-premium-users/import-csv', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Import Başarılı",
        description: `${data.data.imported} yeni, ${data.data.updated} güncellenen, toplam ${data.data.total} premium kullanıcı işlendi.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-premium-users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-premium-users/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Import Hatası",
        description: error.message || "CSV import işlemi başarısız oldu.",
        variant: "destructive",
      });
    }
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<Nefes21PremiumUser> }) => {
      const token = localStorage.getItem('authToken');
      return apiRequest(`/api/admin/nefes21-premium-users/${data.id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data.updates
      });
    },
    onSuccess: () => {
      toast({
        title: "Güncelleme Başarılı",
        description: "Premium kullanıcı başarıyla güncellendi.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-premium-users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-premium-users/stats'] });
      setIsEditDialogOpen(false);
      setEditingUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Güncelleme Hatası",
        description: error.message || "Kullanıcı güncellenemedi.",
        variant: "destructive",
      });
    }
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = localStorage.getItem('authToken');
      return apiRequest(`/api/admin/nefes21-premium-users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      toast({
        title: "Silme Başarılı",
        description: "Premium kullanıcı başarıyla silindi.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-premium-users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-premium-users/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Silme Hatası",
        description: error.message || "Kullanıcı silinemedi.",
        variant: "destructive",
      });
    }
  });

  const handleEditUser = (user: Nefes21PremiumUser) => {
    setEditingUser(user);
    setIsEditDialogOpen(true);
  };

  const handleUpdateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const formData = new FormData(e.target as HTMLFormElement);
    const updates = {
      name: formData.get('name') as string,
      surname: formData.get('surname') as string,
      email: formData.get('email') as string,
      age: formData.get('age') ? parseInt(formData.get('age') as string) : null,
      gender: formData.get('gender') as string,
      isActive: formData.get('isActive') === 'true'
    };

    updateUserMutation.mutate({ id: editingUser.id, updates });
  };

  const handleDeleteUser = (id: number, userName: string) => {
    if (confirm(`"${userName}" adlı premium kullanıcıyı silmek istediğinizden emin misiniz?`)) {
      deleteUserMutation.mutate(id);
    }
  };

  const getStatusBadge = (user: Nefes21PremiumUser) => {
    if (!user.isActive) return <Badge variant="secondary">Pasif</Badge>;
    if (user.emailSent) return <Badge className="bg-blue-500">Gönderildi</Badge>;
    return <Badge variant="outline">Bekliyor</Badge>;
  };

  const getValidationBadge = (status: string) => {
    switch (status) {
      case 'valid':
        return <Badge className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" />Geçerli</Badge>;
      case 'invalid':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Geçersiz</Badge>;
      default:
        return <Badge variant="secondary"><AlertCircle className="w-3 h-3 mr-1" />Bekliyor</Badge>;
    }
  };

  const filteredUsers = usersList.filter((user: Nefes21PremiumUser) => {
    const matchesSearch = searchTerm === '' || 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.surname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'sent' && user.emailSent) ||
      (statusFilter === 'unsent' && !user.emailSent);
    
    const matchesValidation = validationFilter === 'all' ||
      user.emailValidationStatus === validationFilter;
    
    return matchesSearch && matchesStatus && matchesValidation;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Crown className="w-8 h-8 text-yellow-500" />
            NEFES21 Premium Users
          </h1>
          <p className="text-muted-foreground">
            NEFES21 premium üyeleri listesi yönetimi - KGTV'den tamamen ayrı sistem
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => importCsvMutation.mutate()}
            disabled={importCsvMutation.isPending}
            className="bg-yellow-600 hover:bg-yellow-700"
          >
            <Upload className="w-4 h-4 mr-2" />
            {importCsvMutation.isPending ? 'Import Ediliyor...' : 'CSV Import Et'}
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Premium User</CardTitle>
            <Crown className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.totalUsers.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Aktif: {stats.activeUsers.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gönderilen Email</CardTitle>
            <MailCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.sentEmails.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalUsers > 0 ? `${((stats.sentEmails / stats.totalUsers) * 100).toFixed(1)}% tamamlandı` : '0% tamamlandı'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Geçerli Email</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.validEmails.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalUsers > 0 ? `${((stats.validEmails / stats.totalUsers) * 100).toFixed(1)}% geçerli` : '0% geçerli'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Geçersiz Email</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.invalidEmails.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalUsers > 0 ? `${((stats.invalidEmails / stats.totalUsers) * 100).toFixed(1)}% geçersiz` : '0% geçersiz'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Doğrulama Bekleyen</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {(stats.totalUsers - stats.validEmails - stats.invalidEmails).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Email doğrulanacak</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtreleme ve Arama
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="search">Arama</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="İsim, soyisim veya email ile ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            
            <div className="min-w-[150px]">
              <Label>Email Durumu</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tümü</SelectItem>
                  <SelectItem value="sent">Gönderildi</SelectItem>
                  <SelectItem value="unsent">Gönderilmedi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="min-w-[150px]">
              <Label>Email Doğrulama</Label>
              <Select value={validationFilter} onValueChange={setValidationFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tümü</SelectItem>
                  <SelectItem value="valid">Geçerli</SelectItem>
                  <SelectItem value="invalid">Geçersiz</SelectItem>
                  <SelectItem value="pending">Bekleyen</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Premium Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Premium Kullanıcılar ({filteredUsers.length})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>İsim Soyisim</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Yaş</TableHead>
                  <TableHead>Cinsiyet</TableHead>
                  <TableHead>Email Durumu</TableHead>
                  <TableHead>Doğrulama</TableHead>
                  <TableHead>Oluşturulma</TableHead>
                  <TableHead>İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Premium kullanıcılar yükleniyor...
                    </TableCell>
                  </TableRow>
                ) : filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Henüz premium kullanıcı bulunamadı. CSV import yapın.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user: Nefes21PremiumUser) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Crown className="w-4 h-4 text-yellow-500" />
                          <span className="font-medium">{user.name} {user.surname}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {user.email}
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.age || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {user.gender === 'male' ? 'Erkek' : user.gender === 'female' ? 'Kadın' : 'Belirtilmemiş'}
                        </Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(user)}</TableCell>
                      <TableCell>{getValidationBadge(user.emailValidationStatus)}</TableCell>
                      <TableCell>
                        {new Date(user.createdAt).toLocaleDateString('tr-TR')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditUser(user)}
                            disabled={updateUserMutation.isPending}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteUser(user.id, `${user.name} ${user.surname}`)}
                            disabled={deleteUserMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-4">
            <Button
              variant="outline"
              onClick={() => setOffset(Math.max(0, offset - limit))}
              disabled={offset === 0}
            >
              Önceki
            </Button>
            <span className="text-sm text-muted-foreground">
              {offset + 1} - {Math.min(offset + limit, stats.totalUsers)} / {stats.totalUsers}
            </span>
            <Button
              variant="outline"
              onClick={() => setOffset(offset + limit)}
              disabled={offset + limit >= stats.totalUsers}
            >
              Sonraki
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-yellow-500" />
              Premium Kullanıcı Düzenle
            </DialogTitle>
            <DialogDescription>
              {editingUser && `${editingUser.name} ${editingUser.surname} bilgilerini güncelle`}
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">İsim</Label>
                  <Input
                    id="name"
                    name="name"
                    defaultValue={editingUser.name}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="surname">Soyisim</Label>
                  <Input
                    id="surname"
                    name="surname"
                    defaultValue={editingUser.surname}
                    required
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={editingUser.email}
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="age">Yaş</Label>
                  <Input
                    id="age"
                    name="age"
                    type="number"
                    defaultValue={editingUser.age || ''}
                    min="1"
                    max="120"
                  />
                </div>
                <div>
                  <Label htmlFor="gender">Cinsiyet</Label>
                  <Select name="gender" defaultValue={editingUser.gender}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Erkek</SelectItem>
                      <SelectItem value="female">Kadın</SelectItem>
                      <SelectItem value="unspecified">Belirtilmemiş</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="isActive">Durum</Label>
                <Select name="isActive" defaultValue={editingUser.isActive.toString()}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Aktif</SelectItem>
                    <SelectItem value="false">Pasif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  İptal
                </Button>
                <Button
                  type="submit"
                  disabled={updateUserMutation.isPending}
                >
                  {updateUserMutation.isPending ? 'Güncelleniyor...' : 'Güncelle'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}