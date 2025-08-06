import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Calendar, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Clock, 
  MapPin, 
  Users, 
  DollarSign,
  Save,
  X,
  ChevronDown,
  AlertCircle,
  CheckCircle
} from "lucide-react";

interface Event {
  id: number;
  title: string;
  slug: string;
  description: string;
  longDescription?: string;
  instructorId?: number;
  eventDate: string;
  durationMinutes: number;
  price: string;
  maxParticipants?: number;
  currentParticipants: number;
  eventType: string;
  status?: string;
  instructorName?: string;
}

interface Author {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

export default function EventManagementPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch events
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['/api/admin/events'],
    retry: false,
  });

  // Fetch authors for instructor selection
  const { data: authorsData, isLoading: authorsLoading } = useQuery<{success: boolean, data: Author[]}>({
    queryKey: ['/api/admin/authors'],
    retry: false,
  });

  // Create event mutation
  const createEventMutation = useMutation({
    mutationFn: async (eventData: any) => {
      return await apiRequest('POST', '/api/admin/events', eventData);
    },
    onSuccess: () => {
      toast({
        title: "Etkinlik Oluşturuldu",
        description: "Yeni etkinlik başarıyla oluşturuldu.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      setIsCreateModalOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Etkinlik oluşturulurken hata oluştu",
        variant: "destructive",
      });
    },
  });

  // Update event mutation
  const updateEventMutation = useMutation({
    mutationFn: async ({ id, ...eventData }: any) => {
      return await apiRequest('PUT', `/api/admin/events/${id}`, eventData);
    },
    onSuccess: () => {
      toast({
        title: "Etkinlik Güncellendi",
        description: "Etkinlik başarıyla güncellendi.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
      setEditingEvent(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Etkinlik güncellenirken hata oluştu",
        variant: "destructive",
      });
    },
  });

  // Delete event mutation
  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: number) => {
      return await apiRequest('DELETE', `/api/admin/events/${eventId}`);
    },
    onSuccess: () => {
      toast({
        title: "Etkinlik Silindi",
        description: "Etkinlik başarıyla silindi.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/events'] });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Etkinlik silinirken hata oluştu",
        variant: "destructive",
      });
    },
  });

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    description: "",
    longDescription: "",
    instructorId: "",
    eventDate: "",
    eventTime: "",
    durationMinutes: 120,
    price: "0",
    maxParticipants: "",
    eventType: "workshop",
  });

  const resetForm = () => {
    setFormData({
      title: "",
      slug: "",
      description: "",
      longDescription: "",
      instructorId: "",
      eventDate: "",
      eventTime: "",
      durationMinutes: 120,
      price: "0",
      maxParticipants: "",
      eventType: "workshop",
    });
  };

  // Auto-generate slug from title
  useEffect(() => {
    if (formData.title && !editingEvent) {
      const slug = formData.title
        .toLowerCase()
        .replace(/[çğıöşü]/g, char => {
          const map: any = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
          return map[char] || char;
        })
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setFormData(prev => ({ ...prev, slug }));
    }
  }, [formData.title, editingEvent]);

  // Fill form when editing
  useEffect(() => {
    if (editingEvent) {
      const eventDate = new Date(editingEvent.eventDate);
      setFormData({
        title: editingEvent.title,
        slug: editingEvent.slug,
        description: editingEvent.description,
        longDescription: editingEvent.longDescription || "",
        instructorId: editingEvent.instructorId?.toString() || "",
        eventDate: eventDate.toISOString().split('T')[0],
        eventTime: eventDate.toTimeString().slice(0, 5),
        durationMinutes: editingEvent.durationMinutes,
        price: editingEvent.price,
        maxParticipants: editingEvent.maxParticipants?.toString() || "",
        eventType: editingEvent.eventType,
      });
    }
  }, [editingEvent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.eventDate || !formData.eventTime) {
      toast({
        title: "Eksik Bilgi",
        description: "Lütfen gerekli alanları doldurun",
        variant: "destructive",
      });
      return;
    }

    const eventDateTime = new Date(`${formData.eventDate}T${formData.eventTime}:00.000Z`);
    
    const eventData = {
      title: formData.title,
      slug: formData.slug,
      description: formData.description,
      longDescription: formData.longDescription,
      instructorId: formData.instructorId ? parseInt(formData.instructorId) : undefined,
      eventDate: eventDateTime.toISOString(),
      durationMinutes: formData.durationMinutes,
      price: formData.price,
      maxParticipants: formData.maxParticipants ? parseInt(formData.maxParticipants) : undefined,
      eventType: formData.eventType,
    };

    if (editingEvent) {
      updateEventMutation.mutate({ id: editingEvent.id, ...eventData });
    } else {
      createEventMutation.mutate(eventData);
    }
  };

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('tr-TR', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Europe/Istanbul'
    }).format(date);
  };

  const formatPrice = (price: string) => {
    return parseFloat(price).toLocaleString('tr-TR', {
      style: 'currency',
      currency: 'TRY'
    });
  };

  const events = eventsData?.success ? eventsData.data : [];
  const authors = authorsData?.success ? authorsData.data : [];

  // Filter events based on search
  const filteredEvents = events.filter((event: Event) =>
    event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.instructorName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Etkinlik Yönetimi</h2>
          <p className="text-slate-600">Atölye ve etkinlikleri oluşturun ve yönetin</p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Yeni Etkinlik Oluştur
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Toplam Etkinlik</p>
                <p className="text-2xl font-bold">{events.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-slate-600">Toplam Katılımcı</p>
                <p className="text-2xl font-bold">
                  {events.reduce((sum: number, event: Event) => sum + event.currentParticipants, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-8 h-8 text-orange-600" />
              <div>
                <p className="text-sm text-slate-600">Bu Ay</p>
                <p className="text-2xl font-bold">
                  {events.filter((event: Event) => {
                    const eventDate = new Date(event.eventDate);
                    const now = new Date();
                    return eventDate.getMonth() === now.getMonth() && eventDate.getFullYear() === now.getFullYear();
                  }).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-8 h-8 text-purple-600" />
              <div>
                <p className="text-sm text-slate-600">Toplam Gelir</p>
                <p className="text-2xl font-bold">
                  {formatPrice(events.reduce((sum: number, event: Event) => 
                    sum + (parseFloat(event.price) * event.currentParticipants), 0).toString())}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4">
            <Input
              placeholder="Etkinlik adı veya eğitmen arayın..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Button variant="outline">
              <Eye className="w-4 h-4 mr-2" />
              Filtrele
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Events Table */}
      <Card>
        <CardContent className="p-6">
          {eventsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-slate-600">Yükleniyor...</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Etkinlik</TableHead>
                  <TableHead>Eğitmen</TableHead>
                  <TableHead>Tarih</TableHead>
                  <TableHead>Katılımcı</TableHead>
                  <TableHead>Fiyat</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEvents.map((event: Event) => (
                  <TableRow key={event.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{event.title}</p>
                        <p className="text-sm text-slate-600">{event.eventType}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {event.instructorName || 'Belirtilmemiş'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center text-sm">
                        <Calendar className="w-4 h-4 mr-1" />
                        {formatEventDate(event.eventDate)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Users className="w-4 h-4 mr-1" />
                        {event.currentParticipants}
                        {event.maxParticipants && `/${event.maxParticipants}`}
                      </div>
                    </TableCell>
                    <TableCell>
                      {formatPrice(event.price)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={new Date(event.eventDate) > new Date() ? "default" : "secondary"}>
                        {new Date(event.eventDate) > new Date() ? 'Yaklaşan' : 'Tamamlandı'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setEditingEvent(event)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            if (confirm('Bu etkinliği silmek istediğinizden emin misiniz?')) {
                              deleteEventMutation.mutate(event.id);
                            }
                          }}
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

      {/* Create/Edit Modal */}
      {(isCreateModalOpen || editingEvent) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto m-4">
            <div className="p-6 border-b">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">
                  {editingEvent ? 'Etkinlik Düzenle' : 'Yeni Etkinlik Oluştur'}
                </h2>
                <Button 
                  variant="ghost" 
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setEditingEvent(null);
                    resetForm();
                  }}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Etkinlik Adı <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Niyet Etme Teknikleri Atölyesi"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Slug
                  </label>
                  <Input
                    value={formData.slug}
                    onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                    placeholder="niyet-etme-teknikleri-atolyesi"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Kısa Açıklama <span className="text-red-500">*</span>
                </label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Etkinlik hakkında kısa açıklama..."
                  rows={3}
                  required
                />
              </div>

              {/* Long Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Detaylı Açıklama
                </label>
                <Textarea
                  value={formData.longDescription}
                  onChange={(e) => setFormData(prev => ({ ...prev, longDescription: e.target.value }))}
                  placeholder="Etkinlik hakkında detaylı açıklama, program içeriği vb..."
                  rows={6}
                />
              </div>

              {/* Instructor and Event Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Eğitmen
                  </label>
                  <Select
                    value={formData.instructorId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, instructorId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Eğitmen seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {authors.map((author: Author) => (
                        <SelectItem key={author.id} value={author.id.toString()}>
                          {author.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Etkinlik Türü
                  </label>
                  <Select
                    value={formData.eventType}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, eventType: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="workshop">Atölye</SelectItem>
                      <SelectItem value="webinar">Webinar</SelectItem>
                      <SelectItem value="live">Canlı Etkinlik</SelectItem>
                      <SelectItem value="consultation">Konsültasyon</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Date and Time */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Tarih <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={formData.eventDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, eventDate: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Saat <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="time"
                    value={formData.eventTime}
                    onChange={(e) => setFormData(prev => ({ ...prev, eventTime: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Süre (dakika)
                  </label>
                  <Input
                    type="number"
                    value={formData.durationMinutes}
                    onChange={(e) => setFormData(prev => ({ ...prev, durationMinutes: parseInt(e.target.value) || 120 }))}
                    placeholder="120"
                  />
                </div>
              </div>

              {/* Price and Capacity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Fiyat (TRY)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Maksimum Katılımcı
                  </label>
                  <Input
                    type="number"
                    value={formData.maxParticipants}
                    onChange={(e) => setFormData(prev => ({ ...prev, maxParticipants: e.target.value }))}
                    placeholder="Sınırsız"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end space-x-3 pt-6 border-t">
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setEditingEvent(null);
                    resetForm();
                  }}
                >
                  İptal
                </Button>
                <Button 
                  type="submit"
                  disabled={createEventMutation.isPending || updateEventMutation.isPending}
                >
                  {createEventMutation.isPending || updateEventMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Kaydediliyor...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      {editingEvent ? 'Güncelle' : 'Oluştur'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}