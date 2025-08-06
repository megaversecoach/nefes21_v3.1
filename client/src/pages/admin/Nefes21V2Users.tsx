import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Upload, Download, Crown, Edit, Trash2, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from '@/lib/queryClient';

interface Nefes21V2User {
  id: number;
  uuid: string;
  name: string;
  surname: string;
  email: string;
  phone?: string;
  age?: number;
  gender?: string;
  platform?: string;
  membershipLevel?: string;
  membershipStartDate?: string;
  membershipEndDate?: string;
  isActive: boolean;
  emailSent: boolean;
  emailSentAt?: string;
  emailValidationStatus?: string;
  createdAt: string;
  updatedAt: string;
}

interface UserStats {
  totalUsers: number;
  sentEmails: number;
  activeUsers: number;
  validEmails: number;
  invalidEmails: number;
}

export default function Nefes21V2Users() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<Nefes21V2User | null>(null);
  const [pageSize, setPageSize] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);
  const [editFormData, setEditFormData] = useState({
    name: '',
    surname: '',
    email: '',
    phone: '',
    age: '',
    gender: '',
    platform: '',
    membershipLevel: 'premium',
    isActive: true
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch users
  const { data: apiResponse, isLoading } = useQuery({
    queryKey: ['/api/admin/nefes21-v2-users'],
    refetchInterval: 30000 // Refresh every 30 seconds
  });
  
  const users = apiResponse?.data || [];

  // Fetch stats
  const { data: statsResponse } = useQuery({
    queryKey: ['/api/admin/nefes21-v2-users/stats'],
    refetchInterval: 30000
  });
  
  const stats = statsResponse?.data;

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<Nefes21V2User> }) =>
      await apiRequest('PUT', `/api/admin/nefes21-v2-users/${data.id}`, data.updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-v2-users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-v2-users/stats'] });
      setIsEditDialogOpen(false);
      toast({
        title: "Başarılı",
        description: "NEFES21 v2 kullanıcısı güncellendi"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Kullanıcı güncellenemedi",
        variant: "destructive"
      });
    }
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) =>
      await apiRequest('DELETE', `/api/admin/nefes21-v2-users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-v2-users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-v2-users/stats'] });
      setIsDeleteDialogOpen(false);
      setSelectedUser(null);
      toast({
        title: "Başarılı",
        description: "NEFES21 v2 kullanıcısı silindi"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Kullanıcı silinemedi",
        variant: "destructive"
      });
    }
  });

  // CSV Import mutation
  const importCsvMutation = useMutation({
    mutationFn: (formData: FormData) =>
      fetch('/api/admin/nefes21-v2-users/import-csv', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: formData
      }).then(res => res.json()),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-v2-users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/nefes21-v2-users/stats'] });
      toast({
        title: "Import Başarılı",
        description: `${data.data.imported} kullanıcı eklendi, ${data.data.updated} kullanıcı güncellendi`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Import Hatası",
        description: error.message || "CSV import edilemedi",
        variant: "destructive"
      });
    }
  });

  const filteredUsers = Array.isArray(users) ? users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.surname.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  // Pagination logic
  const totalPages = pageSize === 0 ? 1 : Math.ceil(filteredUsers.length / pageSize);
  const paginatedUsers = pageSize === 0 ? filteredUsers : filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handlePageSizeChange = (value: string) => {
    const newPageSize = value === 'all' ? 0 : parseInt(value);
    setPageSize(newPageSize);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const handleEditUser = (user: Nefes21V2User) => {
    setSelectedUser(user);
    setEditFormData({
      name: user.name,
      surname: user.surname,
      email: user.email,
      phone: user.phone || '',
      age: user.age?.toString() || '',
      gender: user.gender || '',
      platform: user.platform || '',
      membershipLevel: user.membershipLevel || 'premium',
      isActive: user.isActive
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteUser = (user: Nefes21V2User) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  const handleSaveUser = () => {
    if (!selectedUser) return;

    const updates = {
      ...editFormData,
      age: editFormData.age ? parseInt(editFormData.age) : undefined
    };

    updateUserMutation.mutate({
      id: selectedUser.id,
      updates
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast({
        title: "Hata",
        description: "Lütfen CSV dosyası seçin",
        variant: "destructive"
      });
      return;
    }

    const formData = new FormData();
    formData.append('csvFile', file);

    importCsvMutation.mutate(formData);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR');
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="h-32 bg-slate-200 rounded"></div>
          <div className="h-64 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Crown className="h-8 w-8 text-yellow-500" />
          <div>
            <h1 className="text-3xl font-bold text-slate-900">NEFES21 v2 User</h1>
            <p className="text-slate-600">Yeni CSV import sistemi için kullanıcı yönetimi</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={importCsvMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Upload className="h-4 w-4 mr-2" />
            {importCsvMutation.isPending ? 'İmport Ediliyor...' : 'CSV İmport'}
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Toplam Kullanıcı</p>
                <p className="text-2xl font-bold text-slate-900">{(stats.totalUsers || 0).toLocaleString()}</p>
              </div>
              <Crown className="h-8 w-8 text-blue-500" />
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Email Gönderilen</p>
                <p className="text-2xl font-bold text-green-600">{(stats.sentEmails || 0).toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                <div className="h-4 w-4 bg-green-500 rounded-full"></div>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Aktif Kullanıcı</p>
                <p className="text-2xl font-bold text-blue-600">{(stats.activeUsers || 0).toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                <div className="h-4 w-4 bg-blue-500 rounded-full"></div>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Geçerli Email</p>
                <p className="text-2xl font-bold text-green-600">{(stats.validEmails || 0).toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                <div className="h-4 w-4 bg-green-500 rounded-full"></div>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Geçersiz Email</p>
                <p className="text-2xl font-bold text-red-600">{(stats.invalidEmails || 0).toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
                <div className="h-4 w-4 bg-red-500 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="bg-white p-4 rounded-lg border border-slate-200">
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
            <Input
              placeholder="Ad, soyad veya email ile ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600">Sayfa başına:</span>
            <Select value={pageSize === 0 ? 'all' : pageSize.toString()} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
                <SelectItem value="250">250</SelectItem>
                <SelectItem value="all">Tüm Liste</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  İsim Soyisim
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Platform (IOS / ANDROID)
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Cinsiyet
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Email Durumu
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Doğrulama
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Oluşturulma
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  İşlemler
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {paginatedUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Crown className="h-4 w-4 text-yellow-500 mr-2" />
                      <div className="text-sm font-medium text-slate-900">
                        {user.name} {user.surname}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm text-slate-900">{user.email}</div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      user.platform === 'IOS' ? 'bg-blue-100 text-blue-800' :
                      user.platform === 'ANDROID' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {user.platform || '-'}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-900">
                    {user.gender || '-'}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      user.emailValidationStatus === 'valid' ? 'bg-green-100 text-green-800' :
                      user.emailValidationStatus === 'invalid' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {user.emailValidationStatus === 'valid' ? 'Geçerli' :
                       user.emailValidationStatus === 'invalid' ? 'Geçersiz' : 'Bekliyor'}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-500">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium space-x-1">
                    <Button
                      onClick={() => handleEditUser(user)}
                      size="sm"
                      variant="ghost"
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      onClick={() => handleDeleteUser(user)}
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {pageSize > 0 && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-200">
            <div className="flex items-center text-sm text-slate-700">
              <span>
                Gösterilen: {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, filteredUsers.length)} / {filteredUsers.length} kayıt
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                variant="outline"
                size="sm"
                className="flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Önceki
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                variant="outline"
                size="sm"
                className="flex items-center gap-1"
              >
                Sonraki
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-yellow-500" />
              NEFES21 v2 Kullanıcısı Düzenle
            </DialogTitle>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Ad</Label>
              <Input
                id="name"
                value={editFormData.name}
                onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="surname">Soyad</Label>
              <Input
                id="surname"
                value={editFormData.surname}
                onChange={(e) => setEditFormData(prev => ({ ...prev, surname: e.target.value }))}
              />
            </div>
            
            <div className="space-y-2 col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={editFormData.email}
                onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Telefon</Label>
              <Input
                id="phone"
                value={editFormData.phone}
                onChange={(e) => setEditFormData(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="age">Yaş</Label>
              <Input
                id="age"
                type="number"
                value={editFormData.age}
                onChange={(e) => setEditFormData(prev => ({ ...prev, age: e.target.value }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="gender">Cinsiyet</Label>
              <select
                id="gender"
                value={editFormData.gender}
                onChange={(e) => setEditFormData(prev => ({ ...prev, gender: e.target.value }))}
                className="w-full p-2 border border-slate-300 rounded-md"
              >
                <option value="">Seçin</option>
                <option value="male">Erkek</option>
                <option value="female">Kadın</option>
                <option value="unspecified">Belirtilmemiş</option>
              </select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="platform">Platform</Label>
              <select
                id="platform"
                value={editFormData.platform}
                onChange={(e) => setEditFormData(prev => ({ ...prev, platform: e.target.value }))}
                className="w-full p-2 border border-slate-300 rounded-md"
              >
                <option value="">Seçin</option>
                <option value="IOS">IOS</option>
                <option value="ANDROID">ANDROID</option>
              </select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="membershipLevel">Üyelik Seviyesi</Label>
              <Input
                id="membershipLevel"
                value={editFormData.membershipLevel}
                onChange={(e) => setEditFormData(prev => ({ ...prev, membershipLevel: e.target.value }))}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              İptal
            </Button>
            <Button
              onClick={handleSaveUser}
              disabled={updateUserMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {updateUserMutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Kullanıcıyı Sil
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            <p className="text-sm text-slate-600">
              <strong>{selectedUser?.name} {selectedUser?.surname}</strong> adlı kullanıcıyı silmek istediğinizden emin misiniz?
            </p>
            <p className="text-sm text-red-600 mt-2">
              Bu işlem geri alınamaz.
            </p>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              İptal
            </Button>
            <Button
              onClick={() => selectedUser && deleteUserMutation.mutate(selectedUser.id)}
              disabled={deleteUserMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteUserMutation.isPending ? 'Siliniyor...' : 'Sil'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}