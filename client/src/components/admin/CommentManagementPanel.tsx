// NEFES21 Admin Panel - Comment Management System
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  MessageSquare,
  CheckCircle,
  XCircle,
  Clock,
  Trash2,
  Eye,
  Filter,
  Star,
  User,
  Briefcase,
  Calendar,
  Mail,
  Globe,
  BarChart3
} from "lucide-react";

interface UserComment {
  id: number;
  userId?: number;
  adSoyadMaskeli: string;
  meslek: string;
  yorum: string;
  durum: 'bekliyor' | 'onaylandi' | 'reddedildi';
  rating?: number;
  userEmail?: string;
  userIp?: string;
  eklemeTarihi: string;
  onayTarihi?: string;
  onaylayanAdmin?: number;
}

interface CommentStats {
  total: number;
  bekliyor: number;
  onaylandi: number;
  reddedildi: number;
}

export default function CommentManagementPanel() {
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedComment, setSelectedComment] = useState<UserComment | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get comment statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/admin/comments/stats'],
    retry: false
  });

  // Get comments with optional status filter
  const { data: comments, isLoading } = useQuery({
    queryKey: ['/api/admin/comments', filterStatus],
    retry: false
  });

  // Update comment status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, durum }: { id: number; durum: string }) => {
      return await apiRequest("PATCH", `/api/admin/comments/${id}`, { durum });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/comments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/comments/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "İşlem başarısız",
        variant: "destructive"
      });
    }
  });

  // Delete comment mutation
  const deleteCommentMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/admin/comments/${id}`, {});
    },
    onSuccess: (data: any) => {
      toast({
        title: "Başarılı",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/comments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/comments/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Silme işlemi başarısız",
        variant: "destructive"
      });
    }
  });

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      bekliyor: { color: 'bg-yellow-500', icon: Clock, text: 'Bekliyor' },
      onaylandi: { color: 'bg-green-500', icon: CheckCircle, text: 'Onaylı' },
      reddedildi: { color: 'bg-red-500', icon: XCircle, text: 'Reddedildi' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.bekliyor;
    const Icon = config.icon;
    
    return (
      <Badge className={`${config.color} text-white`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.text}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR');
  };

  const handleStatusUpdate = (commentId: number, newStatus: string) => {
    updateStatusMutation.mutate({ id: commentId, durum: newStatus });
  };

  const handleDelete = (commentId: number) => {
    if (confirm('Bu yorumu silmek istediğinizden emin misiniz?')) {
      deleteCommentMutation.mutate(commentId);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <MessageSquare className="w-6 h-6" />
        <h2 className="text-2xl font-bold">Yorum Yönetimi</h2>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Toplam Yorum</p>
                <p className="text-2xl font-bold text-blue-600">
                  {(stats as any)?.data?.total || 0}
                </p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-600 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Onay Bekliyor</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {(stats as any)?.data?.bekliyor || 0}
                </p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Onaylanan</p>
                <p className="text-2xl font-bold text-green-600">
                  {(stats as any)?.data?.onaylandi || 0}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Reddedilen</p>
                <p className="text-2xl font-bold text-red-600">
                  {(stats as any)?.data?.reddedildi || 0}
                </p>
              </div>
              <XCircle className="w-8 h-8 text-red-600 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Yorumları Filtrele</CardTitle>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4" />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Durum seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Tümü</SelectItem>
                  <SelectItem value="bekliyor">Onay Bekliyor</SelectItem>
                  <SelectItem value="onaylandi">Onaylanan</SelectItem>
                  <SelectItem value="reddedildi">Reddedilen</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Comments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Yorumlar</CardTitle>
          <CardDescription>
            Kullanıcı yorumlarını yönetin ve moderasyon yapın
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Yükleniyor...</div>
          ) : !(comments as any)?.data?.length ? (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600">Henüz yorum bulunmuyor</p>
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kullanıcı</TableHead>
                    <TableHead>Meslek</TableHead>
                    <TableHead>Yorum</TableHead>
                    <TableHead>Puan</TableHead>
                    <TableHead>Durum</TableHead>
                    <TableHead>Tarih</TableHead>
                    <TableHead>İşlemler</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(comments as any).data.map((comment: UserComment) => (
                    <TableRow key={comment.id}>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-gray-500" />
                          <div>
                            <div className="font-medium">{comment.adSoyadMaskeli}</div>
                            {comment.userEmail && (
                              <div className="text-sm text-gray-500 flex items-center">
                                <Mail className="w-3 h-3 mr-1" />
                                {comment.userEmail}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <Briefcase className="w-4 h-4 text-gray-500" />
                          <span>{comment.meslek}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <div className="truncate" title={comment.yorum}>
                          {comment.yorum.length > 100 
                            ? `${comment.yorum.substring(0, 100)}...` 
                            : comment.yorum}
                        </div>
                      </TableCell>
                      <TableCell>
                        {comment.rating ? renderStars(comment.rating) : '-'}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(comment.durum)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1 text-sm text-gray-600">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(comment.eklemeTarihi)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedComment(comment)}
                          >
                            <Eye className="w-3 h-3" />
                          </Button>
                          
                          {comment.durum === 'bekliyor' && (
                            <>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => handleStatusUpdate(comment.id, 'onaylandi')}
                                disabled={updateStatusMutation.isPending}
                              >
                                <CheckCircle className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleStatusUpdate(comment.id, 'reddedildi')}
                                disabled={updateStatusMutation.isPending}
                              >
                                <XCircle className="w-3 h-3" />
                              </Button>
                            </>
                          )}
                          
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(comment.id)}
                            disabled={deleteCommentMutation.isPending}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Comment Detail Modal - You can implement this as a separate modal component */}
      {selectedComment && (
        <Card className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-96 overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Yorum Detayı</CardTitle>
                <Button variant="outline" onClick={() => setSelectedComment(null)}>
                  Kapat
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Kullanıcı</Label>
                  <p className="font-medium">{selectedComment.adSoyadMaskeli}</p>
                </div>
                <div>
                  <Label>Meslek</Label>
                  <p>{selectedComment.meslek}</p>
                </div>
              </div>
              
              <div>
                <Label>Yorum</Label>
                <p className="bg-gray-50 p-3 rounded">{selectedComment.yorum}</p>
              </div>
              
              {selectedComment.rating && (
                <div>
                  <Label>Puan</Label>
                  <div className="flex items-center space-x-2">
                    {renderStars(selectedComment.rating)}
                    <span>({selectedComment.rating}/5)</span>
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                {selectedComment.userEmail && (
                  <div>
                    <Label>E-posta</Label>
                    <p>{selectedComment.userEmail}</p>
                  </div>
                )}
                {selectedComment.userIp && (
                  <div>
                    <Label>IP Adresi</Label>
                    <p>{selectedComment.userIp}</p>
                  </div>
                )}
              </div>
              
              <div>
                <Label>Durum</Label>
                <div className="mt-1">{getStatusBadge(selectedComment.durum)}</div>
              </div>
            </CardContent>
          </div>
        </Card>
      )}
    </div>
  );
}