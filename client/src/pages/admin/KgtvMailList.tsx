import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { 
  Search, 
  Mail, 
  MailCheck, 
  MailX, 
  Edit3, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Shield,
  Eye,
  EyeOff,
  Download,
  RotateCcw,
  Users,
  TrendingUp,
  Crown
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface EmailEntry {
  id: number;
  name: string;
  surname: string;
  email: string;
  phone?: string;
  isActive: boolean;
  emailSent: boolean;
  emailValidationStatus: 'pending' | 'valid' | 'invalid' | 'error';
  emailFormatValid?: boolean;
  emailDomainValid?: boolean;
  emailValidationError?: string;
  unsubscribed: boolean;
  emailSentCount: number;
  n21V2PremiumUser?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface EmailStats {
  totalEmails: number;
  emailsSent: number;
  activeEmails: number;
  validEmails: number;
  invalidEmails: number;
}

export default function KgtvMailList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [validationFilter, setValidationFilter] = useState<string>('all');
  const [selectedEmails, setSelectedEmails] = useState<number[]>([]);
  const [showInvalid, setShowInvalid] = useState(false);
  const [editingEmail, setEditingEmail] = useState<EmailEntry | null>(null);
  const [offset, setOffset] = useState(0);
  const [limit, setLimit] = useState(50);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch email list
  const { data: emailList = [], isLoading } = useQuery({
    queryKey: ['/api/admin/kgtv-mail-list', searchTerm, statusFilter, validationFilter, offset, limit],
    queryFn: () => {
      const token = localStorage.getItem('authToken');
      const limitParam = limit === 0 ? 100000 : limit; // 0 means all emails
      return fetch(`/api/admin/kgtv-mail-list?search=${searchTerm}&emailSent=${statusFilter === 'sent' ? 'true' : statusFilter === 'unsent' ? 'false' : ''}&limit=${limitParam}&offset=${offset}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(res => res.json()).then(data => data.data || []);
    }
  });

  // Fetch stats
  const { data: stats = { totalEmails: 0, emailsSent: 0, activeEmails: 0, validEmails: 0, invalidEmails: 0 } } = useQuery<EmailStats>({
    queryKey: ['/api/admin/kgtv-mail-list/stats'],
    queryFn: () => {
      const token = localStorage.getItem('authToken');
      return fetch('/api/admin/kgtv-mail-list/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(res => res.json()).then(data => data.data || { totalEmails: 0, emailsSent: 0, activeEmails: 0 });
    }
  });

  // Delete email mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => fetch(`/api/admin/kgtv-mail-list/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
    }).then(res => res.json()),
    onSuccess: () => {
      toast({ title: 'Başarılı', description: 'Email başarıyla silindi' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list/stats'] });
    },
    onError: () => {
      toast({ title: 'Hata', description: 'Email silinirken hata oluştu', variant: 'destructive' });
    }
  });

  // Update email mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number, data: Partial<EmailEntry> }) => 
      fetch(`/api/admin/kgtv-mail-list/${id}`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      }).then(res => res.json()),
    onSuccess: () => {
      toast({ title: 'Başarılı', description: 'Email başarıyla güncellendi' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list'] });
      setEditingEmail(null);
    },
    onError: () => {
      toast({ title: 'Hata', description: 'Email güncellenirken hata oluştu', variant: 'destructive' });
    }
  });

  // Bulk mark as sent mutation
  const bulkMarkSentMutation = useMutation({
    mutationFn: (ids: number[]) => fetch('/api/admin/kgtv-mail-list/bulk-mark-sent', {
      method: 'PATCH',
      headers: { 
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ids })
    }).then(res => res.json()),
    onSuccess: () => {
      toast({ title: 'Başarılı', description: 'Seçili emailler gönderildi olarak işaretlendi' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list/stats'] });
      setSelectedEmails([]);
    },
    onError: () => {
      toast({ title: 'Hata', description: 'Toplu güncelleme sırasında hata oluştu', variant: 'destructive' });
    }
  });

  // Auto delete invalid emails
  const deleteInvalidEmailsMutation = useMutation({
    mutationFn: () => {
      const invalidIds = emailList
        .filter((email: EmailEntry) => email.emailValidationStatus === 'invalid')
        .map((email: EmailEntry) => email.id);
      
      return Promise.all(invalidIds.map((id: number) => 
        fetch(`/api/admin/kgtv-mail-list/${id}`, { 
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
        }).then(res => res.json())
      ));
    },
    onSuccess: () => {
      toast({ title: 'Başarılı', description: 'Geçersiz emailler temizlendi' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list/stats'] });
    },
    onError: () => {
      toast({ title: 'Hata', description: 'Geçersiz emailler silinirken hata oluştu', variant: 'destructive' });
    }
  });

  // Import premium users mutation
  const importPremiumUsersMutation = useMutation({
    mutationFn: () => fetch('/api/admin/kgtv-mail-list/import-premium-users', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
    }).then(res => res.json()),
    onSuccess: (data) => {
      toast({ 
        title: 'Başarılı', 
        description: `Premium kullanıcılar import edildi: ${data.data.total} işlem tamamlandı`
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/kgtv-mail-list/stats'] });
    },
    onError: () => {
      toast({ title: 'Hata', description: 'Premium kullanıcılar import edilirken hata oluştu', variant: 'destructive' });
    }
  });

  // Email validation stats query
  const { data: validationStats } = useQuery({
    queryKey: ['/api/admin/email-validation/stats'],
    enabled: !!localStorage.getItem('authToken')
  });

  // Manual email validation trigger
  const validateAllEmailsMutation = useMutation({
    mutationFn: () => fetch('/api/admin/email-validation/validate-all', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
    }).then(res => res.json()),
    onSuccess: () => {
      toast({ 
        title: 'Başarılı', 
        description: 'Email doğrulama arka planda başlatıldı' 
      });
    },
    onError: () => {
      toast({ title: 'Hata', description: 'Email doğrulama başlatılamadı', variant: 'destructive' });
    }
  });

  const getValidationStatusBadge = (entry: EmailEntry) => {
    switch (entry.emailValidationStatus) {
      case 'valid':
        return <Badge variant="default" className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" />Geçerli</Badge>;
      case 'invalid':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Geçersiz</Badge>;
      case 'pending':
        return <Badge variant="secondary"><AlertCircle className="w-3 h-3 mr-1" />Bekliyor</Badge>;
      case 'error':
        return <Badge variant="outline"><AlertCircle className="w-3 h-3 mr-1" />Hata</Badge>;
      default:
        return <Badge variant="secondary">Bilinmiyor</Badge>;
    }
  };

  const filteredEmails = emailList.filter((email: EmailEntry) => {
    const matchesSearch = email.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         email.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         email.surname.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'sent' && email.emailSent) ||
                         (statusFilter === 'unsent' && !email.emailSent);
    
    const matchesValidation = validationFilter === 'all' ||
                             email.emailValidationStatus === validationFilter;

    const matchesInvalidFilter = !showInvalid || email.emailValidationStatus !== 'invalid';
    
    return matchesSearch && matchesStatus && matchesValidation && matchesInvalidFilter;
  });

  const validEmails = emailList.filter((email: EmailEntry) => email.emailValidationStatus === 'valid');
  const invalidEmails = emailList.filter((email: EmailEntry) => email.emailValidationStatus === 'invalid');
  const pendingEmails = emailList.filter((email: EmailEntry) => email.emailValidationStatus === 'pending');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">KGTV Email Listesi</h1>
          <p className="text-muted-foreground">
            Site davetiyesi için email listesi yönetimi ve doğrulama durumu
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Email</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEmails.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Aktif: {stats.activeEmails.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Geçerli Emailler</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.validEmails || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalEmails > 0 ? `${((stats.validEmails / stats.totalEmails) * 100).toFixed(1)}% başarı` : 'Hesaplanıyor...'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Geçersiz Emailler</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.invalidEmails || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats.invalidEmails > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => deleteInvalidEmailsMutation.mutate()}
                  className="text-xs mt-1"
                >
                  Otomatik Temizle
                </Button>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gönderilen</CardTitle>
            <MailCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.emailsSent.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalEmails > 0 ? `${((stats.emailsSent / stats.totalEmails) * 100).toFixed(1)}% tamamlandı` : '0% tamamlandı'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">N21 Premium</CardTitle>
            <Crown className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {emailList.filter((email: EmailEntry) => email.n21V2PremiumUser).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Premium kullanıcılar
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Email Validation Actions */}
      {validationStats?.data && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Email Doğrulama Durumu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-4 mb-4">
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">{validationStats.data.valid}</div>
                <p className="text-xs text-muted-foreground">Geçerli</p>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-red-600">{validationStats.data.invalid}</div>
                <p className="text-xs text-muted-foreground">Geçersiz</p>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-yellow-600">{validationStats.data.pending}</div>
                <p className="text-xs text-muted-foreground">Beklemede</p>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-purple-600">{validationStats.data.errors}</div>
                <p className="text-xs text-muted-foreground">Hata</p>
              </div>
              <div className="text-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => validateAllEmailsMutation.mutate()}
                  disabled={validateAllEmailsMutation.isPending}
                  className="flex items-center gap-1"
                >
                  <CheckCircle className="h-3 w-3" />
                  {validateAllEmailsMutation.isPending ? 'Çalışıyor...' : 'Hepsini Doğrula'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters and Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Filtreler ve Toplu İşlemler</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Email, ad veya soyad ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Gönderim Durumu" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="sent">Gönderildi</SelectItem>
                <SelectItem value="unsent">Gönderilmedi</SelectItem>
              </SelectContent>
            </Select>

            <Select value={validationFilter} onValueChange={setValidationFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Doğrulama Durumu" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="valid">Geçerli</SelectItem>
                <SelectItem value="invalid">Geçersiz</SelectItem>
                <SelectItem value="pending">Bekliyor</SelectItem>
                <SelectItem value="error">Hata</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center space-x-2">
              <Checkbox 
                id="hide-invalid" 
                checked={showInvalid}
                onCheckedChange={(checked) => setShowInvalid(checked === true)}
              />
              <label htmlFor="hide-invalid" className="text-sm">
                Geçersizleri gizle
              </label>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => importPremiumUsersMutation.mutate()}
              disabled={importPremiumUsersMutation.isPending}
              className="flex items-center gap-2"
            >
              <Users className="h-4 w-4" />
              {importPremiumUsersMutation.isPending ? 'İmport Ediliyor...' : 'N21 Premium Import'}
            </Button>

            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">Sayfa başına:</span>
              <Select value={limit.toString()} onValueChange={(value) => {
                const newLimit = parseInt(value);
                setLimit(newLimit);
                setOffset(0); // Reset to first page
              }}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                  <SelectItem value="250">250</SelectItem>
                  <SelectItem value="0">Tümü</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedEmails.length > 0 && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {selectedEmails.length} email seçildi
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => bulkMarkSentMutation.mutate(selectedEmails)}
                    disabled={bulkMarkSentMutation.isPending}
                  >
                    <MailCheck className="w-4 h-4 mr-2" />
                    Gönderildi İşaretle
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setSelectedEmails([])}>
                    İptal
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Email Table */}
      <Card>
        <CardHeader>
          <CardTitle>Email Listesi ({filteredEmails.length} sonuç)</CardTitle>
          {pendingEmails.length > 0 && (
            <div className="flex items-center gap-2 text-orange-600">
              <RotateCcw className="w-4 h-4 animate-spin" />
              <span className="text-sm">
                {pendingEmails.length} email doğrulanıyor...
              </span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedEmails.length === filteredEmails.length && filteredEmails.length > 0}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedEmails(filteredEmails.map((email: EmailEntry) => email.id));
                        } else {
                          setSelectedEmails([]);
                        }
                      }}
                    />
                  </TableHead>
                  <TableHead>Ad Soyad</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Telefon</TableHead>
                  <TableHead>N21 Premium</TableHead>
                  <TableHead>Doğrulama</TableHead>
                  <TableHead>Gönderim</TableHead>
                  <TableHead>İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Yükleniyor...
                    </TableCell>
                  </TableRow>
                ) : filteredEmails.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Email bulunamadı
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEmails.map((email: EmailEntry) => (
                    <TableRow key={email.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedEmails.includes(email.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedEmails([...selectedEmails, email.id]);
                            } else {
                              setSelectedEmails(selectedEmails.filter(id => id !== email.id));
                            }
                          }}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {email.name} {email.surname}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-mono text-sm">{email.email}</span>
                          {email.emailValidationError && (
                            <span className="text-xs text-red-500 mt-1">
                              {email.emailValidationError}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{email.phone || '-'}</TableCell>
                      <TableCell>
                        {email.n21V2PremiumUser ? (
                          <Badge variant="default" className="bg-yellow-500 hover:bg-yellow-600">
                            <Crown className="w-3 h-3 mr-1" />
                            Premium
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            <Users className="w-3 h-3 mr-1" />
                            Standart
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {getValidationStatusBadge(email)}
                      </TableCell>
                      <TableCell>
                        {email.emailSent ? (
                          <Badge variant="default">
                            <MailCheck className="w-3 h-3 mr-1" />
                            Gönderildi ({email.emailSentCount})
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            <Mail className="w-3 h-3 mr-1" />
                            Bekliyor
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditingEmail(email)}
                              >
                                <Edit3 className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Email Düzenle</DialogTitle>
                              </DialogHeader>
                              {editingEmail && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <Input
                                      placeholder="Ad"
                                      defaultValue={editingEmail.name}
                                      onChange={(e) => setEditingEmail({...editingEmail, name: e.target.value})}
                                    />
                                    <Input
                                      placeholder="Soyad"
                                      defaultValue={editingEmail.surname}
                                      onChange={(e) => setEditingEmail({...editingEmail, surname: e.target.value})}
                                    />
                                  </div>
                                  <Input
                                    placeholder="Email"
                                    type="email"
                                    defaultValue={editingEmail.email}
                                    onChange={(e) => setEditingEmail({...editingEmail, email: e.target.value})}
                                  />
                                  <Input
                                    placeholder="Telefon"
                                    defaultValue={editingEmail.phone || ''}
                                    onChange={(e) => setEditingEmail({...editingEmail, phone: e.target.value})}
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      onClick={() => updateMutation.mutate({
                                        id: editingEmail.id,
                                        data: {
                                          name: editingEmail.name,
                                          surname: editingEmail.surname,
                                          email: editingEmail.email,
                                          phone: editingEmail.phone
                                        }
                                      })}
                                      disabled={updateMutation.isPending}
                                    >
                                      Kaydet
                                    </Button>
                                    <Button variant="outline" onClick={() => setEditingEmail(null)}>
                                      İptal
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Email Sil</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Bu email adresini silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>İptal</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteMutation.mutate(email.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Sil
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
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
              {offset + 1} - {Math.min(offset + limit, stats.totalEmails)} / {stats.totalEmails}
            </span>
            <Button
              variant="outline"
              onClick={() => setOffset(offset + limit)}
              disabled={offset + limit >= stats.totalEmails}
            >
              Sonraki
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}