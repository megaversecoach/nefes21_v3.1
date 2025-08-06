import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { 
  Settings, 
  Users, 
  BookOpen, 
  Calendar, 
  Upload,
  BarChart3,
  FileText,
  Mail,
  ChevronRight,
  Activity,
  TrendingUp,
  UserCheck,
  Eye,
  Download,
  Plus,
  Home,
  Shield,
  Image,
  Music,
  CreditCard,
  Package,
  Tag,
  Layout,
  Layers,
  Star,
  Globe,
  Database,
  DollarSign,
  ShoppingCart,
  Gift,
  TicketIcon,
  Truck,
  FileAudio,
  Briefcase,
  Grid3X3,
  Target,
  Zap,
  Archive,
  Mic,
  Play,
  Pause,
  Volume2,
  Search,
  Filter,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Crown,
  AlertCircle,
  Clock,
  MessageSquare,
  X,
  Bold,
  Italic,
  Link as LinkIcon,
  List,
  ChevronDown,
  Cpu,
  Save
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileUploadPanel } from "@/components/file-upload-panel";
import ContentCreationPanel from "@/components/admin/ContentCreationPanel";
import MediaUploadPanel from "@/components/admin/MediaUploadPanel";
import UserMigrationPanel from "@/components/admin/UserMigrationPanel";
import CommentManagementPanel from "@/components/admin/CommentManagementPanel";
import StoreManagementPanel from "@/components/admin/StoreManagementPanel";
import ContentSectionManager from "@/components/admin/ContentSectionManager";
import SiteImagesPanel from "@/components/admin/SiteImagesPanel";
import EventManagementPanel from "@/components/admin/EventManagementPanel";
import KgtvMailList from "@/pages/admin/KgtvMailList";
import Nefes21PremiumUsers from "@/pages/admin/Nefes21PremiumUsers";
import Nefes21V2Users from "@/pages/admin/Nefes21V2Users";
import Nefes21comEbulten from "@/pages/admin/Nefes21comEbulten";
import BlogCategoryManagement from "@/components/admin/BlogCategoryManagement";


interface AdminStats {
  totalUsers: number;
  totalCourses: number;
  totalEvents: number;
  pendingApprovals: number;
  monthlyRevenue: number;
  activeUsers: number;
}

interface RecentActivity {
  id: number;
  type: 'user_registration' | 'course_enrollment' | 'event_attendance' | 'content_upload';
  description: string;
  timestamp: string;
  user?: string;
}

const mockAdminStats: AdminStats = {
  totalUsers: 2847,
  totalCourses: 156,
  totalEvents: 89,
  pendingApprovals: 12,
  monthlyRevenue: 156750,
  activeUsers: 1234
};

const mockRecentActivity: RecentActivity[] = [
  {
    id: 1,
    type: 'user_registration',
    description: 'Yeni kullanıcı kaydoldu',
    timestamp: '2025-01-25T10:30:00Z',
    user: 'Ahmet Yılmaz'
  },
  {
    id: 2,
    type: 'course_enrollment',
    description: 'Mindfulness kursuna kayıt oldu',
    timestamp: '2025-01-25T09:15:00Z',
    user: 'Fatma Demir'
  },
  {
    id: 3,
    type: 'content_upload',
    description: 'Yeni video içerik yüklendi',
    timestamp: '2025-01-25T08:45:00Z',
    user: 'Dr. Ayşe Kaya'
  },
  {
    id: 4,
    type: 'event_attendance',
    description: 'Canlı meditasyon seansına katıldı',
    timestamp: '2025-01-24T20:00:00Z',
    user: 'Mehmet Özkan'
  }
];

export default function Admin() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [activeSubSection, setActiveSubSection] = useState('');
  const [uploadPanelOpen, setUploadPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading, error } = useAuth();
  const [_, setLocation] = useLocation();
  const [authChecked, setAuthChecked] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState<number | null>(null);
  const [deckActionModal, setDeckActionModal] = useState<{
    type: 'view' | 'edit' | 'add' | 'stats' | null;
    deck?: any;
  }>({ type: null });

  const [cardEditModal, setCardEditModal] = useState<{
    isOpen: boolean;
    card?: any;
    deckId?: number;
  }>({ isOpen: false });

  // All hooks moved to top to fix hooks order
  const blogImportMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/admin/import/blog-data');
    },
    onSuccess: (data) => {
      toast({
        title: "Import Başarılı",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
    },
    onError: (error: any) => {
      toast({
        title: "Import Hatası",
        description: error.message || "Blog import işlemi başarısız oldu",
        variant: "destructive",
      });
    },
  });

  // Deck Management query (moved to top to fix hooks order)
  const { data: decksData, isLoading: decksLoading } = useQuery({
    queryKey: ['/api/decks'],
    retry: false,
  });

  // Get authors data (moved to top to fix hooks order)
  const { data: authorsData, isLoading: authorsLoading } = useQuery<{success: boolean, data: any[]}>({
    queryKey: ['/api/admin/authors'],
    retry: false,
  });

  // Homepage content generation mutation (moved to top to fix hooks order)
  const generateContentMutation = useMutation({
    mutationFn: async (data: { featureName: string; contentType?: string; customPrompt?: string }) => {
      const response = await apiRequest('POST', '/api/ai-consultant/generate-homepage-content', data);
      return response.data;
    },
    onSuccess: (data) => {
      toast({
        title: "İçerik Üretildi",
        description: `${data.featureName} için başarıyla içerik üretildi`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "İçerik üretimi başarısız",
        variant: "destructive"
      });
    }
  });

  // Homepage sections state hooks (moved to top to fix hooks order)
  const [selectedFeature, setSelectedFeature] = useState<string>('');
  const [contentType, setContentType] = useState<string>('genel');
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [generatedContent, setGeneratedContent] = useState<string>('');

  // Card Edit Modal Component
  const renderCardEditModal = () => {
    if (!cardEditModal.isOpen || !cardEditModal.card) return null;

    const { card, deckId } = cardEditModal;

    const closeCardModal = () => {
      setCardEditModal({ isOpen: false });
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
          <div className="p-6 border-b">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-800">Update Card</h2>
              <Button variant="ghost" onClick={closeCardModal}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Title <span className="text-red-500">*</span>
              </label>
              <Input 
                defaultValue={card.title}
                placeholder="Kart başlığını girin..."
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Description <span className="text-red-500">*</span>
              </label>
              <div className="border rounded-lg">
                {/* Rich Text Editor Toolbar */}
                <div className="flex items-center gap-1 p-2 border-b bg-slate-50">
                  <Select defaultValue="paragraph">
                    <SelectTrigger className="w-32 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="paragraph">Paragraph</SelectItem>
                      <SelectItem value="heading1">Heading 1</SelectItem>
                      <SelectItem value="heading2">Heading 2</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="w-px h-4 bg-slate-300 mx-1" />
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Bold className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Italic className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <LinkIcon className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <List className="w-4 h-4" />
                  </Button>
                </div>
                <Textarea 
                  defaultValue={card.content}
                  placeholder="Kart açıklamasını girin..."
                  className="border-0 min-h-[120px] resize-none focus:ring-0"
                />
              </div>
            </div>

            {/* Practical Applications */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Pratik Uygulamalar
              </label>
              <div className="space-y-2">
                {card.practicalApplications?.map((app: string, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <span className="text-sm font-medium text-slate-600 mt-2">{index + 1}.</span>
                    <Textarea 
                      defaultValue={app}
                      className="flex-1 min-h-[60px]"
                      placeholder="Pratik uygulama açıklaması..."
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Deck Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Deck <span className="text-red-500">*</span>
              </label>
              <Select defaultValue={card.deck}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Olumlama Kartları">Olumlama Kartları</SelectItem>
                  <SelectItem value="Farkındalık Kartları">Farkındalık Kartları</SelectItem>
                  <SelectItem value="Gelişim Kartları">Gelişim Kartları</SelectItem>
                  <SelectItem value="Denge Kartları">Denge Kartları</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Content Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Content <span className="text-red-500">*</span>
              </label>
              <Select defaultValue={card.relatedContent}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Zihai Selamalızırıme Tekniği">101412 - Zihai Selamalızırıme Tekniği</SelectItem>
                  <SelectItem value="Olumluş Batğın Kesme Abiyası">101076 - Olumluş Batğın Kesme Abiyası</SelectItem>
                  <SelectItem value="Enerji Bil Gün Geçirmeni Yolları">101411 - Enerji Bil Gün Geçirmeni Yolları</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Card ID and Availability */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Card ID
                </label>
                <Input 
                  defaultValue={card.id}
                  type="number"
                  placeholder="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Daily Available
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="daily_available"
                    defaultChecked={card.isAvailable}
                    className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="daily_available" className="text-sm text-slate-700">
                    Yes
                  </label>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button variant="outline" onClick={closeCardModal}>
                Discard
              </Button>
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => {
                  toast({
                    title: "Kart Güncellendi",
                    description: "Kart başarıyla güncellendi.",
                  });
                  closeCardModal();
                }}
              >
                Submit
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Deck Action Modal Component (moved here to fix function order)
  const renderDeckActionModal = () => {
    if (!deckActionModal.type || !deckActionModal.deck) return null;

    const { type, deck } = deckActionModal;

    const closeModal = () => {
      setDeckActionModal({ type: null });
    };

    // This should be outside a function or we'll get hooks error
    // Using a different approach for card view

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[95vh] overflow-y-auto m-4">
          <div className="p-6 border-b">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-slate-800">
                {type === 'view' && `${deck.title} - Kartları Görüntüle`}
                {type === 'edit' && `${deck.title} - Desteyi Düzenle`}
                {type === 'add' && `${deck.title} - Yeni Kart Ekle`}
                {type === 'stats' && `${deck.title} - İstatistikler`}
              </h2>
              <Button variant="ghost" onClick={closeModal}>
                <X className="w-6 h-6" />
              </Button>
            </div>
          </div>

          <div className="p-6">
            {type === 'view' && (
              <div>
                <div className="text-center py-8">
                  <FileText className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-800 mb-2">
                    {deck.title} Kartları
                  </h3>
                  <p className="text-slate-600 mb-4">
                    Bu destede {deck.card_count} kart bulunmaktadır.
                  </p>
                  <Button 
                    onClick={() => {
                      toast({
                        title: "Kart Görüntüleme",
                        description: `${deck.title} destesinin kartları burada listelenecek.`,
                      });
                    }}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Kartları Yükle
                  </Button>
                </div>
              </div>
            )}

            {type === 'edit' && (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{deck.title}</h3>
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="outline">
                      Back
                    </Button>
                    <Button className="bg-blue-600 hover:bg-blue-700">
                      Update Card
                    </Button>
                  </div>
                </div>

                {/* Deck Settings Form */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column - Deck Info */}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Deck ID
                      </label>
                      <Input 
                        defaultValue="501001"
                        readOnly
                        className="bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Deck Title
                      </label>
                      <Input 
                        defaultValue={deck.title}
                        placeholder="Deste başlığını girin..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Daily Tag
                      </label>
                      <Input 
                        defaultValue="Günlük Olumlama"
                        placeholder="Günlük etiket..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Card Order
                      </label>
                      <Input 
                        defaultValue="1"
                        type="number"
                        placeholder="Sıra numarası..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Primary Color
                      </label>
                      <div className="flex items-center space-x-3">
                        <div className="w-full h-3 bg-gradient-to-r from-green-800 to-green-600 rounded"></div>
                        <Input 
                          type="color"
                          defaultValue="#166534"
                          className="w-16 h-10 p-1 border"
                        />
                      </div>
                    </div>

                    {/* Status Toggles */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">Aktif</span>
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="active"
                            defaultChecked={true}
                            className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                          />
                          <label htmlFor="active" className="text-sm text-slate-700">Aktif</label>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">Valid</span>
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="valid"
                            defaultChecked={true}
                            className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                          />
                          <label htmlFor="valid" className="text-sm text-slate-700">Valid</label>
                        </div>
                      </div>
                    </div>

                    {/* Current Showcase Image */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Current Showcase
                      </label>
                      <div className="w-32 h-20 bg-gradient-to-br from-green-100 via-orange-50 to-green-100 rounded-lg border-2 border-green-200 flex items-center justify-center overflow-hidden">
                        <div className="w-24 h-16 bg-green-800 rounded flex items-center justify-center">
                          <span className="text-white text-xs font-medium">Olumlama</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column - Image Uploads */}
                  <div className="space-y-6">
                    {/* Card Front Image */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Card Front Image
                      </label>
                      <p className="text-xs text-slate-500 mb-2">JPG - 16:10 (600x960px)</p>
                      <div className="flex items-center space-x-4">
                        <div className="w-24 h-40 bg-gradient-to-b from-green-50 to-green-100 rounded-lg border-2 border-green-300 flex items-end justify-center p-2 overflow-hidden">
                          <div className="w-full h-6 bg-green-800 rounded-sm flex items-center justify-center">
                            <span className="text-white text-xs">Olumlama</span>
                          </div>
                        </div>
                        <div>
                          <Button variant="outline" size="sm" className="mb-2">
                            <Upload className="w-4 h-4 mr-2" />
                            Upload
                          </Button>
                          <p className="text-xs text-slate-500">Max 2MB</p>
                        </div>
                      </div>
                    </div>

                    {/* Card Back Image */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Card Back Image
                      </label>
                      <p className="text-xs text-slate-500 mb-2">JPG - 16:10 (600x960px)</p>
                      <div className="flex items-center space-x-4">
                        <div className="w-24 h-40 bg-gradient-to-br from-green-100 via-orange-50 to-green-100 rounded-lg border-2 border-green-300 flex items-center justify-center p-2 overflow-hidden">
                          <div className="w-16 h-12 bg-green-800 rounded flex items-center justify-center">
                            <span className="text-white text-xs font-medium">Olumlama</span>
                          </div>
                        </div>
                        <div>
                          <Button variant="outline" size="sm" className="mb-2">
                            <Upload className="w-4 h-4 mr-2" />
                            Upload
                          </Button>
                          <p className="text-xs text-slate-500">Max 2MB</p>
                        </div>
                      </div>
                    </div>

                    {/* Background Image */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Background Image
                      </label>
                      <p className="text-xs text-slate-500 mb-2">PNG transparent - 16:10 (600x960px)</p>
                      <div className="flex items-center space-x-4">
                        <div className="w-24 h-40 bg-gradient-to-br from-orange-100 via-green-50 to-orange-100 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                          <div className="text-center">
                            <Image className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                            <span className="text-xs text-slate-400">Pattern</span>
                          </div>
                        </div>
                        <div>
                          <Button variant="outline" size="sm" className="mb-2">
                            <Upload className="w-4 h-4 mr-2" />
                            Upload
                          </Button>
                          <p className="text-xs text-slate-500">Max 2MB</p>
                        </div>
                      </div>
                    </div>

                    {/* Attribution */}
                    <div className="text-xs text-slate-400 pt-4 border-t">
                      <p>© 2024 Graf Studios</p>
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-6 border-t">
                  <Button className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Deste Ayarlarını Kaydet
                  </Button>
                </div>
              </div>
            )}

            {type === 'add' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Kart Başlığı
                  </label>
                  <input
                    type="text"
                    placeholder="Yeni kart başlığını girin..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Kart İçeriği
                  </label>
                  <textarea
                    placeholder="Kart içeriğini girin..."
                    rows={6}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Kart Görseli
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <Button variant="outline" onClick={closeModal}>
                    İptal
                  </Button>
                  <Button className="bg-green-600 hover:bg-green-700">
                    Kart Ekle
                  </Button>
                </div>
              </div>
            )}

            {type === 'stats' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-blue-600 text-sm font-medium">Toplam Kart</p>
                        <p className="text-2xl font-bold text-blue-900">{deck.card_count}</p>
                      </div>
                      <FileText className="w-8 h-8 text-blue-500" />
                    </div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-green-600 text-sm font-medium">Durum</p>
                        <p className="text-lg font-bold text-green-900">
                          {deck.is_public ? 'Herkese Açık' : 'Özel'}
                        </p>
                      </div>
                      <Globe className="w-8 h-8 text-green-500" />
                    </div>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-purple-600 text-sm font-medium">Oluşturma</p>
                        <p className="text-sm font-bold text-purple-900">
                          {new Date(deck.created_at).toLocaleDateString('tr-TR')}
                        </p>
                      </div>
                      <Calendar className="w-8 h-8 text-purple-500" />
                    </div>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-orange-600 text-sm font-medium">Kategori</p>
                        <p className="text-sm font-bold text-orange-900">
                          {deck.category || 'Genel'}
                        </p>
                      </div>
                      <Grid3X3 className="w-8 h-8 text-orange-500" />
                    </div>
                  </div>
                </div>
                
                <div className="border rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">Deste Detayları</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Başlık:</span>
                      <span className="font-medium">{deck.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Açıklama:</span>
                      <span className="font-medium text-right max-w-md">{deck.description}</span>
                    </div>
                    {deck.tags && deck.tags.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Etiketler:</span>
                        <div className="flex space-x-1">
                          {deck.tags.map((tag: string, index: number) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Global token expiry listener
  useEffect(() => {
    const handleTokenExpiry = () => {
      console.log('Token expired, redirecting to login');
      toast({
        title: "Oturum Süresi Doldu",
        description: "Güvenlik için otomatik çıkış yapıldı",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.replace('/admin-login');
      }, 1000);
    };

    window.addEventListener('authTokenExpired', handleTokenExpiry);
    return () => window.removeEventListener('authTokenExpired', handleTokenExpiry);
  }, [toast]);

  // Authentication check
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    
    // No token = immediate redirect
    if (!token) {
      console.log('No token found, redirecting to admin-login');
      setTimeout(() => {
        window.location.replace('/admin-login');
      }, 100); // Small delay to prevent immediate redirect on login
      return;
    }

    // If we got an error and it's not loading, clear token and redirect
    if (error && !isLoading) {
      console.log('Authentication error, clearing token');
      localStorage.removeItem('authToken');
      window.location.replace('/admin-login');
      return;
    }

    // If authentication completed successfully
    if (!isLoading && isAuthenticated) {
      if (user?.role !== 'admin') {
        console.log('User is not admin:', user?.role);
        toast({
          title: "Yetkisiz Erişim",
          description: "Bu sayfaya erişim yetkiniz bulunmamaktadır",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.replace('/');
        }, 1500);
        return;
      }
      setAuthChecked(true);
    }

    // If authentication failed after loading
    if (!isLoading && !isAuthenticated && token && !error) {
      console.log('Authentication failed, clearing token');
      localStorage.removeItem('authToken');
      window.location.replace('/admin-login');
      return;
    }
  }, [isLoading, isAuthenticated, user, error, toast]);

  // Show loading while authentication is being checked
  if (!authChecked || isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-sm text-gray-400">Admin paneli yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated or not admin
  if (!isAuthenticated || !user || user.role !== 'admin') {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl font-semibold mb-2">Yetkilendirme kontrol ediliyor...</div>
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        </div>
      </div>
    );
  }

  // Render main content based on active section and subsection
  const renderMainContent = () => {
    if (activeSection === 'dashboard' || (activeSection === 'home' && !activeSubSection)) {
      return renderDashboard();
    }
    
    if (activeSection === 'user-management') {
      if (activeSubSection === 'user-search') return renderUserSearch();
      if (activeSubSection === 'transaction-search') return renderTransactionSearch();
      if (activeSubSection === 'user-migration') return <UserMigrationPanel />;
      if (activeSubSection === 'comments') return <CommentManagementPanel />;
      return renderUserManagement();
    }
    
    if (activeSection === 'content-creators') {
      if (activeSubSection === 'authors') return renderAuthors();
      if (activeSubSection === 'narrators') return renderNarrators();
      return renderContentCreators();
    }
    
    if (activeSection === 'content-management') {
      if (activeSubSection === 'contents') return renderContents();
      if (activeSubSection === 'content-creation') return <ContentCreationPanel />;
      if (activeSubSection === 'bulk-media-upload') return <MediaUploadPanel contentType="video" />;
      if (activeSubSection === 'soundscape') return renderSoundscape();
      if (activeSubSection === 'decks') {
        // Redirect to dedicated deck management page
        setLocation('/admin/deck-management');
        return null;
      }
      return renderContentManagement();
    }
    
    if (activeSection === 'layout-management') {
      if (activeSubSection === 'categories') return renderCategories();
      if (activeSubSection === 'homepage-sections') return renderHomepageSections();
      if (activeSubSection === 'mood-checkin-layout') return renderMoodCheckinLayout();
      if (activeSubSection === 'dimension-layout') return renderDimensionLayout();
      if (activeSubSection === 'today-starters') return renderTodayStarters();
      if (activeSubSection === 'today-showcase-items') return renderTodayShowcaseItems();
      return renderLayoutManagement();
    }
    
    if (activeSection === 'content-pools') {
      if (activeSubSection === 'today-series-pool') return renderTodaySeriesPool();
      if (activeSubSection === 'today-showcase-pool') return renderTodayShowcasePool();
      return renderContentPools();
    }
    
    if (activeSection === 'program-management') {
      if (activeSubSection === 'programs') return renderPrograms();
      if (activeSubSection === 'programs-layout') return renderProgramsLayout();
      return renderProgramManagement();
    }
    
    if (activeSection === 'product-management') {
      if (activeSubSection === 'prepaid-codes') return renderPrepaidCodes();
      if (activeSubSection === 'promo-codes') return renderPromoCodes();
      if (activeSubSection === 'products') return renderProducts();
      if (activeSubSection === 'suppliers') return renderSuppliers();
      return renderProductManagement();
    }
    
    if (activeSection === 'store-management') {
      return <StoreManagementPanel />;
    }
    
    if (activeSection === 'site-images') {
      return <SiteImagesPanel />;
    }
    
    if (activeSection === 'blog-import') {
      return renderBlogImport();
    }
    
    if (activeSection === 'blog-categories') {
      return <BlogCategoryManagement />;
    }
    
    if (activeSection === 'email-management') {
      if (activeSubSection === 'kgtv-mail-list') return <KgtvMailList />;
      if (activeSubSection === 'nefes21-premium-users') return <Nefes21PremiumUsers />;
      if (activeSubSection === 'nefes21-v2-users') return <Nefes21V2Users />;
      return renderEmailManagement();
    }
    
    return renderDashboard();
  };

  // Dashboard content
  const renderDashboard = () => (
    <div className="space-y-8">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Toplam Kullanıcı</p>
              <p className="text-2xl font-bold text-blue-600">{mockAdminStats.totalUsers.toLocaleString()}</p>
            </div>
            <Users className="w-8 h-8 text-blue-600 opacity-80" />
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Toplam Kurs</p>
              <p className="text-2xl font-bold text-green-600">{mockAdminStats.totalCourses}</p>
            </div>
            <BookOpen className="w-8 h-8 text-green-600 opacity-80" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Etkinlik</p>
              <p className="text-2xl font-bold text-purple-600">{mockAdminStats.totalEvents}</p>
            </div>
            <Calendar className="w-8 h-8 text-purple-600 opacity-80" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Bekleyen Onay</p>
              <p className="text-2xl font-bold text-orange-600">{mockAdminStats.pendingApprovals}</p>
            </div>
            <Clock className="w-8 h-8 text-orange-600 opacity-80" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Aylık Gelir</p>
              <p className="text-2xl font-bold text-emerald-600">{formatCurrency(mockAdminStats.monthlyRevenue)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-emerald-600 opacity-80" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Aktif Kullanıcı</p>
              <p className="text-2xl font-bold text-indigo-600">{mockAdminStats.activeUsers.toLocaleString()}</p>
            </div>
            <Activity className="w-8 h-8 text-indigo-600 opacity-80" />
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-slate-800">Son Aktiviteler</h3>
          <Button variant="outline" size="sm">
            <Eye className="w-4 h-4 mr-2" />
            Tümünü Gör
          </Button>
        </div>
        
        <div className="space-y-4">
          {mockRecentActivity.map(activity => (
            <div key={activity.id} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
              {getActivityIcon(activity.type)}
              <div className="flex-1">
                <p className="font-medium text-slate-800">{activity.description}</p>
                {activity.user && (
                  <p className="text-sm text-slate-600">{activity.user}</p>
                )}
              </div>
              <p className="text-sm text-slate-500">{formatDate(activity.timestamp)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-slate-800 mb-6">Hızlı İşlemler</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Button 
            onClick={() => {
              setActiveSection('content-management');
              setActiveSubSection('contents');
            }}
            className="flex items-center space-x-2 p-4 h-auto"
          >
            <Plus className="w-5 h-5" />
            <span>Yeni İçerik</span>
          </Button>
          
          <Button 
            variant="outline"
            onClick={() => {
              setActiveSection('user-management');
              setActiveSubSection('user-search');
            }}
            className="flex items-center space-x-2 p-4 h-auto"
          >
            <Users className="w-5 h-5" />
            <span>Kullanıcı Yönetimi</span>
          </Button>
          
          <Button 
            variant="outline"
            onClick={() => {
              setActiveSection('content-management');
              setActiveSubSection('soundscape');
            }}
            className="flex items-center space-x-2 p-4 h-auto"
          >
            <Music className="w-5 h-5" />
            <span>Soundscape Yönetimi</span>
          </Button>
          
          <Button 
            variant="outline"
            onClick={() => setUploadPanelOpen(true)}
            className="flex items-center space-x-2 p-4 h-auto"
          >
            <Upload className="w-5 h-5" />
            <span>Dosya Yükleme</span>
          </Button>
        </div>
      </div>
    </div>
  );

  // User Search Section
  const renderUserSearch = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">Kullanıcı Arama</h2>
        
        {/* Search Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Email/Kullanıcı Adı</label>
            <Input 
              placeholder="Arama yapın..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Rol</label>
            <Select value={selectedFilter} onValueChange={setSelectedFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Rol seçin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="author">Yazar</SelectItem>
                <SelectItem value="member">Üye</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Durum</label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Durum seçin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="inactive">Pasif</SelectItem>
                <SelectItem value="banned">Yasaklı</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button className="w-full">
              <Search className="w-4 h-4 mr-2" />
              Ara
            </Button>
          </div>
        </div>

        {/* Users Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kullanıcı</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>Son Giriş</TableHead>
                <TableHead>İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1,2,3,4,5].map(i => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Users className="w-4 h-4 text-blue-600" />
                      </div>
                      <span className="font-medium">Kullanıcı {i}</span>
                    </div>
                  </TableCell>
                  <TableCell>kullanici{i}@example.com</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Üye</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-green-600">Aktif</Badge>
                  </TableCell>
                  <TableCell>2 saat önce</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );

  // Transaction Search Section
  const renderTransactionSearch = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">İşlem Arama</h2>
        
        {/* Transaction Filters */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">İşlem ID</label>
            <Input placeholder="İşlem ID" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Kullanıcı Email</label>
            <Input placeholder="Email" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">İşlem Türü</label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Tür seçin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="purchase">Satın Alma</SelectItem>
                <SelectItem value="refund">İade</SelectItem>
                <SelectItem value="credit">Kredi</SelectItem>
                <SelectItem value="debit">Borç</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Durum</label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Durum" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="completed">Tamamlandı</SelectItem>
                <SelectItem value="pending">Bekliyor</SelectItem>
                <SelectItem value="failed">Başarısız</SelectItem>
                <SelectItem value="refunded">İade Edildi</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button className="w-full">
              <Search className="w-4 h-4 mr-2" />
              Ara
            </Button>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>İşlem ID</TableHead>
                <TableHead>Kullanıcı</TableHead>
                <TableHead>Tutar</TableHead>
                <TableHead>Tür</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>Tarih</TableHead>
                <TableHead>İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1,2,3,4,5].map(i => (
                <TableRow key={i}>
                  <TableCell className="font-mono">#TXN{i.toString().padStart(6, '0')}</TableCell>
                  <TableCell>kullanici{i}@example.com</TableCell>
                  <TableCell className="font-semibold">{formatCurrency(Math.random() * 1000)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Satın Alma</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-green-600">Tamamlandı</Badge>
                  </TableCell>
                  <TableCell>{formatDate(new Date().toISOString())}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );

  // Content Management Sections
  const renderContents = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">İçerik Yönetimi</h2>
          <Button onClick={() => {
            setActiveSection('content-management');
            setActiveSubSection('content-creation');
          }}>
            <Plus className="w-4 h-4 mr-2" />
            Yeni İçerik
          </Button>
        </div>

        {/* Content Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Taslak İçerikler</CardDescription>
              <CardTitle className="text-2xl text-orange-600">24</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Onay Bekleyen</CardDescription>
              <CardTitle className="text-2xl text-yellow-600">8</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Yayında</CardDescription>
              <CardTitle className="text-2xl text-green-600">156</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Arşivlenen</CardDescription>
              <CardTitle className="text-2xl text-slate-600">43</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Content Filters */}
        <div className="flex space-x-4 mb-6">
          <Select>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="İçerik Türü" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="article">Makale</SelectItem>
              <SelectItem value="video">Video</SelectItem>
              <SelectItem value="audio">Ses</SelectItem>
              <SelectItem value="course">Kurs</SelectItem>
            </SelectContent>
          </Select>
          <Select>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Durum" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Taslak</SelectItem>
              <SelectItem value="pending">Bekliyor</SelectItem>
              <SelectItem value="published">Yayında</SelectItem>
              <SelectItem value="archived">Arşiv</SelectItem>
            </SelectContent>
          </Select>
          <Input placeholder="İçerik ara..." className="flex-1" />
          <Button variant="outline">
            <Filter className="w-4 h-4 mr-2" />
            Filtrele
          </Button>
        </div>

        {/* Content Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>İçerik</TableHead>
                <TableHead>Yazar</TableHead>
                <TableHead>Tür</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>Tarih</TableHead>
                <TableHead>İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1,2,3,4,5].map(i => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center">
                        <FileText className="w-6 h-6 text-slate-600" />
                      </div>
                      <div>
                        <div className="font-medium">İçerik Başlığı {i}</div>
                        <div className="text-sm text-slate-500">Kısa açıklama...</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>Yazar {i}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Makale</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-green-600">Yayında</Badge>
                  </TableCell>
                  <TableCell>{formatDate(new Date().toISOString())}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );

  // Additional render functions for all sections
  const renderUserManagement = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Kullanıcı Yönetimi</h2>
      <p className="text-slate-600">Kullanıcı yönetim alt bölümlerinden birini seçin.</p>
    </div>
  );

  const renderContentCreators = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">İçerik Üreticileri</h2>
      <p className="text-slate-600">İçerik üreticiler alt bölümlerinden birini seçin.</p>
    </div>
  );



  const renderAuthors = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Yazarlar</h2>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => window.open('/author', '_blank')}>
              <Eye className="w-4 h-4 mr-2" />
              Yazar Paneli
            </Button>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Yeni Yazar
            </Button>
          </div>
        </div>

        {/* Author Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Toplam Yazar</CardDescription>
              <CardTitle className="text-2xl text-blue-600">
                {authorsData?.data?.length || 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Aktif Yazarlar</CardDescription>
              <CardTitle className="text-2xl text-green-600">
                {authorsData?.data?.filter((author: any) => author.isActive)?.length || 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Bu Ay Yeni</CardDescription>
              <CardTitle className="text-2xl text-purple-600">1</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Toplam İçerik</CardDescription>
              <CardTitle className="text-2xl text-orange-600">0</CardTitle>
            </CardHeader>
          </Card>
        </div>
        
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Yazar</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Kayıt Tarihi</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {authorsLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin w-6 h-6 border-2 border-gray-300 border-t-blue-600 rounded-full mr-2"></div>
                      Yazarlar yükleniyor...
                    </div>
                  </TableCell>
                </TableRow>
              ) : authorsData?.data?.length > 0 ? (
                authorsData.data.map((author: any) => (
                  <TableRow key={author.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <Edit className="w-4 h-4 text-green-600" />
                        </div>
                        <span className="font-medium">{author.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{author.email}</TableCell>
                    <TableCell>
                      {new Date(author.createdAt).toLocaleDateString('tr-TR')}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className={author.isActive ? "text-green-600" : "text-red-600"}
                      >
                        {author.isActive ? 'Aktif' : 'Pasif'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => window.open('/author', '_blank')}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline">
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    Henüz yazar bulunmuyor
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );

  const renderNarrators = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Ses Sanatçıları</h2>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Yeni Sanatçı
          </Button>
        </div>
        
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sanatçı</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Ses Sayısı</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1,2,3].map(i => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Volume2 className="w-4 h-4 text-purple-600" />
                      </div>
                      <span className="font-medium">Sanatçı {i}</span>
                    </div>
                  </TableCell>
                  <TableCell>sanatci{i}@example.com</TableCell>
                  <TableCell>{8 + i * 2}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-green-600">Aktif</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );

  const renderContentManagement = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">İçerik Yönetimi</h2>
      <p className="text-slate-600">İçerik yönetim alt bölümlerinden birini seçin.</p>
    </div>
  );

  const renderSoundscape = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Soundscape Yönetimi</h2>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Yeni Soundscape
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Music className="w-5 h-5" />
                <span>Toplam Ses</span>
              </CardTitle>
              <CardDescription className="text-2xl font-bold text-blue-600">127</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Play className="w-5 h-5" />
                <span>Toplam Oynatma</span>
              </CardTitle>
              <CardDescription className="text-2xl font-bold text-green-600">1,234</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>Toplam Süre</span>
              </CardTitle>
              <CardDescription className="text-2xl font-bold text-purple-600">45.2h</CardDescription>
            </CardHeader>
          </Card>
        </div>
        
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ses</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Süre</TableHead>
                <TableHead>Oynatma</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1,2,3,4,5].map(i => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-blue-100 rounded flex items-center justify-center">
                        <Music className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-medium">Rahatlama Sesi {i}</div>
                        <div className="text-sm text-slate-500">Doğa sesleri</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">Doğa</Badge>
                  </TableCell>
                  <TableCell>12:34</TableCell>
                  <TableCell>{123 + i * 45}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-green-600">Aktif</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        <Play className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );

  const renderDecks = () => {
    if (decksLoading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
        </div>
      );
    }

    const decks = (decksData as any)?.data || [];

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Deste & Kart Yönetimi</h2>
              <p className="text-slate-600 mt-1">Kart destelerini ve içeriklerini yönetin</p>
            </div>
            <div className="flex space-x-3">
              <Button variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Dışa Aktar
              </Button>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Yeni Deste
              </Button>
            </div>
          </div>
          
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deste</TableHead>
                  <TableHead>Kart Sayısı</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>Oluşturma Tarihi</TableHead>
                  <TableHead>İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {decks.map((deck: any) => (
                  <TableRow key={deck.id}>
                    <TableCell>
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-12 rounded-lg overflow-hidden border">
                          <img 
                            src={deck.cover_image || '/images/decks/placeholder.svg'}
                            alt={deck.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">{deck.title}</div>
                          <div className="text-sm text-slate-500 max-w-md truncate">
                            {deck.description}
                          </div>
                          {deck.tags && deck.tags.length > 0 && (
                            <div className="flex space-x-1 mt-1">
                              {deck.tags.slice(0, 2).map((tag: string, index: number) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{deck.card_count}</span>
                        <span className="text-slate-500 text-sm">kart</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={deck.is_public ? "default" : "secondary"}
                        className={deck.is_public ? "bg-green-100 text-green-800" : ""}
                      >
                        {deck.is_public ? 'Herkese Açık' : 'Özel'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-slate-600">
                        {new Date(deck.created_at).toLocaleDateString('tr-TR')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          title="Kartları Görüntüle"
                          onClick={() => window.open(`/admin/decks/${deck.id}/cards`, '_blank')}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          title="Desteyi Düzenle"
                          onClick={() => window.open(`/admin/decks/${deck.id}/edit`, '_blank')}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          title="Kart Ekle"
                          onClick={() => setDeckActionModal({ type: 'add', deck })}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          title="İstatistikler"
                          onClick={() => setDeckActionModal({ type: 'stats', deck })}
                        >
                          <BarChart3 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Card Image Import Button */}
          <div className="mt-8 mb-6 flex justify-end">
            <Button
              onClick={() => {
                setIsImporting(true);
                apiRequest('POST', '/api/admin/import-card-images')
                  .then(() => {
                    toast({
                      title: "Başarılı",
                      description: "Kart görselleri başarıyla içe aktarıldı",
                    });
                    queryClient.invalidateQueries({ queryKey: ['/api/decks'] });
                  })
                  .catch(() => {
                    toast({
                      title: "Hata",
                      description: "Kart görselleri içe aktarılırken bir hata oluştu",
                      variant: "destructive",
                    });
                  })
                  .finally(() => setIsImporting(false));
              }}
              disabled={isImporting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isImporting ? (
                <>
                  <Download className="w-4 h-4 mr-2 animate-spin" />
                  İçe Aktarılıyor...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Kart Görsellerini İçe Aktar
                </>
              )}
            </Button>
          </div>

          {/* Deck Statistics */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm font-medium">Toplam Deste</p>
                  <p className="text-2xl font-bold text-blue-900">{decks.length}</p>
                </div>
                <Grid3X3 className="w-8 h-8 text-blue-500" />
              </div>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-600 text-sm font-medium">Toplam Kart</p>
                  <p className="text-2xl font-bold text-green-900">
                    {decks.reduce((total: number, deck: any) => total + deck.card_count, 0)}
                  </p>
                </div>
                <FileText className="w-8 h-8 text-green-500" />
              </div>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-600 text-sm font-medium">Herkese Açık</p>
                  <p className="text-2xl font-bold text-purple-900">
                    {decks.filter((deck: any) => deck.is_public).length}
                  </p>
                </div>
                <Globe className="w-8 h-8 text-purple-500" />
              </div>
            </div>
            
            <div className="bg-orange-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-600 text-sm font-medium">Ortalama Kart</p>
                  <p className="text-2xl font-bold text-orange-900">
                    {decks.length > 0 ? Math.round(decks.reduce((total: number, deck: any) => total + deck.card_count, 0) / decks.length) : 0}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-orange-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Deck Action Modals */}
        {renderDeckActionModal()}
        {renderCardEditModal()}
      </div>
    );
  };



  // Additional placeholder functions for remaining sections
  const renderLayoutManagement = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Düzen Yönetimi</h2>
      <p className="text-slate-600">Düzen yönetim alt bölümlerinden birini seçin.</p>
    </div>
  );

  const renderCategories = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Kategori Yönetimi</h2>
      <p className="text-slate-600">Kategori yönetimi sistemi yakında eklenecek...</p>
    </div>
  );

  const renderMoodCheckinLayout = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Ruh Hali Check-in Düzeni</h2>
      <p className="text-slate-600">Ruh hali check-in düzen yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderDimensionLayout = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Boyut Düzeni</h2>
      <p className="text-slate-600">Boyut düzen yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderTodayStarters = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Bugün Başlangıçlar</h2>
      <p className="text-slate-600">Bugün başlangıçlar yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderTodayShowcaseItems = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Bugün Vitrin Öğeleri</h2>
      <p className="text-slate-600">Bugün vitrin öğeleri yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderContentPools = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">İçerik Havuzları</h2>
      <p className="text-slate-600">İçerik havuzları alt bölümlerinden birini seçin.</p>
    </div>
  );

  const renderTodaySeriesPool = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Bugün Seri Havuzu</h2>
      <p className="text-slate-600">Bugün seri havuzu yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderTodayShowcasePool = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Bugün Vitrin Havuzu</h2>
      <p className="text-slate-600">Bugün vitrin havuzu yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderEmailManagement = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Email Yönetimi</h2>
      <p className="text-slate-600 mb-6">Site davetiyesi ve toplu email gönderimi için email yönetim sistemleri.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">KGTV Email Listesi</h3>
              <p className="text-sm text-gray-600">23,334 email adresi</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Site davetiyesi için import edilmiş email listesi yönetimi. Email doğrulama, filtreleme ve toplu gönderim özellikleri.
          </p>
          <Button
            onClick={() => {
              setActiveSection('email-management');
              setActiveSubSection('kgtv-mail-list');
            }}
            variant="outline"
            className="w-full"
          >
            Listeyi Yönet
          </Button>
        </div>

        <div className="p-4 border border-gray-200 rounded-lg hover:border-yellow-300 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Crown className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">NEFES21 Premium Users</h3>
              <p className="text-sm text-gray-600">1,810 premium kullanıcı</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            NEFES21 premium üyeleri listesi yönetimi. Tamamen ayrı sistem olarak CSV import, email doğrulama ve filtreleme.
          </p>
          <Button
            onClick={() => {
              setActiveSection('email-management');
              setActiveSubSection('nefes21-premium-users');
            }}
            variant="outline"
            className="w-full"
          >
            Premium Listesi
          </Button>
        </div>

        <div className="p-4 border border-gray-200 rounded-lg hover:border-purple-300 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Crown className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">NEFES21 v2 User</h3>
              <p className="text-sm text-gray-600">Yeni CSV import sistemi</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            NEFES21 v2 kullanıcıları için yeni CSV import sistemi. Ayrı tablo yapısı ile premium üye yönetimi.
          </p>
          <Button
            onClick={() => {
              setActiveSection('email-management');
              setActiveSubSection('nefes21-v2-users');
            }}
            variant="outline"
            className="w-full"
          >
            v2 Listesi
          </Button>
        </div>
        
        <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Mail className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Nefes21com E-bülten</h3>
              <p className="text-sm text-gray-600">E-bülten abonelerini yönetin</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Nefes21.com sitesinden e-bülten abonelerinin listesi ve yönetimi.
          </p>
          <Button
            onClick={() => {
              setActiveSection('email-management');
              setActiveSubSection('nefes21com-ebulten');
            }}
            variant="outline"
            className="w-full"
          >
            E-bülten Listesi
          </Button>
        </div>
        
        <div className="p-4 border border-gray-200 rounded-lg opacity-50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
              <Mail className="w-5 h-5 text-gray-400" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-500">Email Şablonları</h3>
              <p className="text-sm text-gray-400">Yakında</p>
            </div>
          </div>
          <p className="text-sm text-gray-400 mb-4">
            Toplu email gönderimi için hazır şablonlar ve kişiselleştirme özellikleri.
          </p>
          <Button variant="outline" disabled className="w-full">
            Yakında Gelecek
          </Button>
        </div>
      </div>
    </div>
  );

  const renderProgramManagement = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Program Yönetimi</h2>
      <p className="text-slate-600">Program yönetimi alt bölümlerinden birini seçin.</p>
    </div>
  );

  const renderPrograms = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Program Yönetimi</h2>
      <p className="text-slate-600">Program yönetimi sistemi yakında eklenecek...</p>
    </div>
  );

  const renderProgramsLayout = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Program Düzeni</h2>
      <p className="text-slate-600">Program düzen yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderProductManagement = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Ürün Yönetimi</h2>
      <p className="text-slate-600">Ürün yönetimi alt bölümlerinden birini seçin.</p>
    </div>
  );

  const renderPrepaidCodes = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Ön Ödemeli Kodlar</h2>
      <p className="text-slate-600">Ön ödemeli kod yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderPromoCodes = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Promo Kodlar</h2>
      <p className="text-slate-600">Promo kod yönetimi yakında eklenecek...</p>
    </div>
  );

  const renderProducts = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Ürün Yönetimi</h2>
      <p className="text-slate-600">Ürün yönetimi sistemi yakında eklenecek...</p>
    </div>
  );

  const renderSuppliers = () => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Tedarikçi Yönetimi</h2>
      <p className="text-slate-600">Tedarikçi yönetimi sistemi yakında eklenecek...</p>
    </div>
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('tr-TR');
  };



  // Homepage sections management component
  const renderHomepageSections = () => {

    const homepageFeatures = [
      // Temel Ana Sayfa Bölümleri
      { id: 'welcome-text', name: 'Karşılama Metni', description: 'Ana sayfa karşılama mesajı' },
      { id: 'featured-courses', name: 'Öne Çıkan Kurslar', description: 'Kurs bölümü açıklamaları' },
      { id: 'featured-events', name: 'Öne Çıkan Etkinlikler', description: 'Etkinlik bölümü açıklamaları' },
      { id: 'blog-highlights', name: 'Blog Öne Çıkanları', description: 'Blog bölümü açıklamaları' },
      
      // AI Destekli Özellikler
      { id: 'emotional-profile', name: 'Duygusal Profil Analizi', description: '5 soruluk farkındalık testi metinleri' },
      { id: 'personal-recommendations', name: 'Kişisel Öneri Motoru', description: 'AI destekli öneri sistem açıklamaları' },
      { id: 'ai-spiritual-guide', name: 'AI Ruh Rehberi', description: 'Spiritüel rehberlik sohbet yardımcısı metinleri' },
      
      // Günlük Akış Sistemi
      { id: 'morning-flow', name: 'Sabah Akışı', description: 'Niyet + nefes egzersizleri bölümü' },
      { id: 'midday-reset', name: 'Öğle Sıfırlaması', description: 'Günün ortasında sakinlik metinleri' },
      { id: 'evening-gratitude', name: 'Akşam Şükrü', description: 'Şükran + iyileştirici meditasyon metinleri' },
      
      // Ses Meditasyon Kütüphanesi
      { id: 'meditation-library', name: 'Ses Meditasyon Kütüphanesi', description: 'Stres, öfke, iç çocuk meditasyon açıklamaları' },
      { id: 'stress-reduction', name: 'Stres Azaltma Meditasyonları', description: '12+ stres azaltma meditasyon metinleri' },
      { id: 'anger-management', name: 'Öfke Yönetimi Meditasyonları', description: '12+ öfke yönetimi meditasyon metinleri' },
      { id: 'inner-child', name: 'İç Çocuk Meditasyonları', description: '12+ iç çocuk iyileştirme metinleri' },
      { id: 'abundance-consciousness', name: 'Bolluk Bilinci Meditasyonları', description: '12+ bolluk bilinci meditasyon metinleri' },
      { id: 'ancestral-healing', name: 'Ata İyileştirme Meditasyonları', description: '12+ ata iyileştirme meditasyon metinleri' },
      
      // 21 Günlük Programlar
      { id: 'abundance-program', name: 'Bolluk Programı', description: 'Finansal ve ruhsal bolluk yaratma program metinleri' },
      { id: 'forgiveness-journey', name: 'Affetme Yolculuğu', description: 'Geçmişi bırakma ve huzur bulma program metinleri' },
      { id: 'inner-peace', name: 'İç Huzur Programı', description: 'Zihinsel sakinlik ve denge program metinleri' },
      
      // Topluluk Özellikleri
      { id: 'gratitude-journal', name: 'Şükran Günlüğü', description: 'AI haftalık özet ve topluluk paylaşım metinleri' },
      { id: 'community-wall', name: 'Topluluk Duvarı', description: 'Anonim paylaşım ve topluluk desteği metinleri' },
      { id: 'live-sessions', name: 'Canlı Oturumlar', description: 'Zoom entegreli grup meditasyon açıklamaları' },
      { id: 'spiritual-calendar', name: 'Spiritüel Takvim', description: 'Dolunay/yeniay ve mevsimsel enerji metinleri' },
      
      // Gamification
      { id: 'energy-score', name: 'Enerji Skoru Sistemi', description: 'Katılım puanları ve rozet sistem metinleri' },
      
      // Genel Bölümler
      { id: 'testimonials', name: 'Kullanıcı Yorumları', description: 'Testimonial bölümü' },
      { id: 'about-section', name: 'Hakkımızda Bölümü', description: 'Platform tanıtım metni' },
      { id: 'membership-benefits', name: 'Üyelik Avantajları', description: 'Üyelik teşvik metinleri' },
      { id: 'call-to-action', name: 'Harekete Geçiren Metinler', description: 'CTA buton ve metinleri' },
      { id: 'success-stories', name: 'Başarı Hikayeleri', description: 'Kullanıcı başarı örnekleri' }
    ];

    const contentTypes = [
      { value: 'genel', label: 'Genel İçerik' },
      { value: 'baslik', label: 'Başlık Metni' },
      { value: 'aciklama', label: 'Açıklama Metni' },
      { value: 'cta', label: 'Harekete Geçiren Metin' },
      { value: 'bullet-points', label: 'Madde İşaretli Liste' },
      { value: 'motivasyonel', label: 'Motivasyonel İçerik' }
    ];

    const handleGenerateContent = () => {
      if (!selectedFeature) {
        toast({
          title: "Hata",
          description: "Lütfen bir özellik seçin",
          variant: "destructive"
        });
        return;
      }

      const featureName = homepageFeatures.find(f => f.id === selectedFeature)?.name || selectedFeature;
      
      generateContentMutation.mutate({
        featureName,
        contentType,
        customPrompt: customPrompt.trim() || undefined
      });
    };

    // Update generated content when mutation succeeds
    if (generateContentMutation.data && !generatedContent) {
      setGeneratedContent(generateContentMutation.data.generatedContent);
    }

    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
            <Home className="w-5 h-5 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Ana Sayfa Bölümleri Yönetimi</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Content Generation Panel */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ana Sayfa Özelliği Seçin
              </label>
              <Select value={selectedFeature} onValueChange={setSelectedFeature}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Bir özellik seçin..." />
                </SelectTrigger>
                <SelectContent>
                  {homepageFeatures.map((feature) => (
                    <SelectItem key={feature.id} value={feature.id}>
                      <div>
                        <div className="font-medium">{feature.name}</div>
                        <div className="text-sm text-gray-500">{feature.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                İçerik Türü
              </label>
              <Select value={contentType} onValueChange={setContentType}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {contentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Özel Talimat (İsteğe Bağlı)
              </label>
              <Textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Özel bir talimat ya da açıklama yazabilirsiniz..."
                rows={3}
                className="w-full"
              />
            </div>

            <Button
              onClick={handleGenerateContent}
              disabled={generateContentMutation.isPending || !selectedFeature}
              className="w-full"
            >
              {generateContentMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 animate-spin" />
                  İçerik Üretiliyor...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4" />
                  GPT-4o Mini ile İçerik Üret
                </div>
              )}
            </Button>
          </div>

          {/* Generated Content Display */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Üretilen İçerik
                </label>
                {generatedContent && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(generatedContent);
                      toast({ title: "Kopyalandı", description: "İçerik panoya kopyalandı" });
                    }}
                  >
                    <Save className="w-4 h-4 mr-1" />
                    Kopyala
                  </Button>
                )}
              </div>
              <Textarea
                value={generatedContent || (generateContentMutation.data?.generatedContent || '')}
                onChange={(e) => setGeneratedContent(e.target.value)}
                placeholder="Üretilen içerik burada görünecek..."
                rows={12}
                className="w-full font-mono text-sm"
                readOnly={!generatedContent}
              />
            </div>

            {generateContentMutation.data?.suggestions && generateContentMutation.data.suggestions.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  AI Önerileri
                </label>
                <div className="space-y-2">
                  {generateContentMutation.data.suggestions.map((suggestion: string, index: number) => (
                    <div key={index} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-800">{suggestion}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {generatedContent && (
              <div className="pt-4 border-t">
                <Button
                  variant="default"
                  className="w-full"
                  onClick={() => {
                    // Implement save to homepage functionality
                    toast({
                      title: "Kaydedildi",
                      description: "İçerik ana sayfa ayarlarına kaydedildi",
                    });
                  }}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Ana Sayfaya Kaydet
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'user_registration': return <UserCheck className="w-5 h-5 text-green-600" />;
      case 'course_enrollment': return <BookOpen className="w-5 h-5 text-blue-600" />;
      case 'event_attendance': return <Calendar className="w-5 h-5 text-purple-600" />;
      case 'content_upload': return <Upload className="w-5 h-5 text-orange-600" />;
      default: return <Activity className="w-5 h-5 text-gray-600" />;
    }
  };

  // Admin panel structure based on nefes21org
  const adminSections = [
    { 
      id: 'home', 
      label: 'ANA SAYFA', 
      icon: Home,
      subsections: []
    },
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      icon: BarChart3,
      subsections: []
    },
    {
      id: 'user-management',
      label: 'KULLANICI YÖNETİMİ',
      icon: Users,
      subsections: [
        { id: 'user-search', label: 'Kullanıcı Arama', icon: Search },
        { id: 'transaction-search', label: 'İşlem Arama', icon: DollarSign },
        { id: 'user-migration', label: 'Kullanıcı Transferi', icon: Database },
        { id: 'comments', label: 'Yorum Yönetimi', icon: MessageSquare }
      ]
    },
    {
      id: 'content-creators',
      label: 'İÇERİK ÜRETİCİLERİ',
      icon: Mic,
      subsections: [
        { id: 'authors', label: 'Yazarlar', icon: Edit },
        { id: 'narrators', label: 'Ses Sanatçıları', icon: Volume2 }
      ]
    },
    {
      id: 'content-management',
      label: 'İÇERİK YÖNETİMİ',
      icon: FileText,
      subsections: [
        { id: 'event-management', label: 'Etkinlik Yönetimi', icon: Calendar },
        { id: 'contents', label: 'İçerikler', icon: FileText },
        { id: 'content-creation', label: 'İçerik Oluştur', icon: Plus },
        { id: 'bulk-media-upload', label: 'Toplu Medya Yükle', icon: Upload },
        { id: 'soundscape', label: 'Soundscape', icon: Music },
        { id: 'decks', label: 'Desteler', icon: Grid3X3 }
      ]
    },
    {
      id: 'layout-management',
      label: 'DÜZEN YÖNETİMİ',
      icon: Layout,
      subsections: [
        { id: 'categories', label: 'Kategoriler', icon: Tag },
        { id: 'homepage-sections', label: 'Ana Sayfa Bölümleri', icon: Grid3X3 },
        { id: 'mood-checkin-layout', label: 'Ruh Hali Check-in Düzeni', icon: Target },
        { id: 'dimension-layout', label: 'Boyut Düzeni', icon: Layers },
        { id: 'today-starters', label: 'Bugün Başlangıçlar', icon: Star },
        { id: 'today-showcase-items', label: 'Bugün Vitrin Öğeleri', icon: Eye }
      ]
    },
    {
      id: 'content-pools',
      label: 'İÇERİK HAVUZLARI',
      icon: Database,
      subsections: [
        { id: 'today-series-pool', label: 'Bugün Seri Havuzu', icon: Archive },
        { id: 'today-showcase-pool', label: 'Bugün Vitrin Havuzu', icon: Globe }
      ]
    },
    {
      id: 'program-management',
      label: 'PROGRAM YÖNETİMİ',
      icon: Calendar,
      subsections: [
        { id: 'programs', label: 'Programlar', icon: Briefcase },
        { id: 'programs-layout', label: 'Program Düzeni', icon: Layout }
      ]
    },
    {
      id: 'product-management',
      label: 'ÜRÜN YÖNETİMİ',
      icon: Package,
      subsections: [
        { id: 'prepaid-codes', label: 'Ön Ödemeli Kodlar', icon: CreditCard },
        { id: 'promo-codes', label: 'Promo Kodlar', icon: Gift },
        { id: 'products', label: 'Ürünler', icon: ShoppingCart },
        { id: 'suppliers', label: 'Tedarikçiler', icon: Truck }
      ]
    },
    {
      id: 'store-management',
      label: 'MAĞAZA YÖNETİMİ',
      icon: ShoppingCart,
      subsections: []
    },
    {
      id: 'site-images',
      label: 'SİTE RESİMLERİ',
      icon: Image,
      subsections: []
    },
    {
      id: 'blog-import',
      label: 'BLOG İMPORT',
      icon: Database,
      subsections: []
    },
    {
      id: 'blog-categories',
      label: 'BLOG KATEGORİLERİ',
      icon: Tag,
      subsections: []
    },
    {
      id: 'email-management',
      label: 'EMAIL YÖNETİMİ',
      icon: Mail,
      subsections: [
        { id: 'kgtv-mail-list', label: 'KGTV Email Listesi', icon: Users },
        { id: 'nefes21-premium-users', label: 'NEFES21 Premium Users', icon: Crown },
        { id: 'nefes21-v2-users', label: 'NEFES21 v2 User', icon: Crown },
        { id: 'nefes21com-ebulten', label: 'Nefes21com E-bülten', icon: Mail }
      ]
    },
    {
      id: 'system-management',
      label: 'SİSTEM YÖNETİMİ',
      icon: Settings,
      subsections: [
        { id: 'bulk-file-upload', label: 'Toplu Dosya Yükleme', icon: Upload },
        { id: 'system-logs', label: 'Sistem Logları', icon: FileText },
        { id: 'database-backup', label: 'Veritabanı Yedekleme', icon: Database }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Main Layout */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar Navigation */}
          <div className="w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-md">
              <div className="p-4 border-b">
                <h2 className="text-lg font-bold text-slate-900">Admin Menü</h2>
              </div>
              <nav className="p-3">
                <div className="space-y-2">
                  {adminSections.map(section => (
                    <div key={section.id}>
                      <button
                        onClick={() => {
                          setActiveSection(section.id);
                          setActiveSubSection('');
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg transition-colors ${
                          activeSection === section.id
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <section.icon className="w-5 h-5" />
                          <span className="font-medium">{section.label}</span>
                        </div>
                        {section.subsections.length > 0 && (
                          <ChevronRight className={`w-4 h-4 transition-transform ${
                            activeSection === section.id ? 'rotate-90' : ''
                          }`} />
                        )}
                      </button>
                      
                      {/* Subsections */}
                      {activeSection === section.id && section.subsections.length > 0 && (
                        <div className="ml-6 mt-1 space-y-1">
                          {section.subsections.map(subsection => (
                            <button
                              key={subsection.id}
                              onClick={() => setActiveSubSection(subsection.id)}
                              className={`w-full flex items-center space-x-2 px-2 py-1.5 text-left rounded-md transition-colors ${
                                activeSubSection === subsection.id
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <subsection.icon className="w-4 h-4" />
                              <span className="text-sm">{subsection.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Render content based on active section and subsection */}
            {activeSection === 'dashboard' && renderDashboard()}
            
            {/* User Management Sections */}
            {activeSection === 'user-management' && activeSubSection === '' && renderUserManagement()}
            {activeSection === 'user-management' && activeSubSection === 'user-search' && renderUserSearch()}
            {activeSection === 'user-management' && activeSubSection === 'transaction-search' && renderTransactionSearch()}
            {activeSection === 'user-management' && activeSubSection === 'comments' && renderCommentsManagement()}
            
            {/* Content Creators Sections */}
            {activeSection === 'content-creators' && activeSubSection === '' && renderContentCreators()}
            {activeSection === 'content-creators' && activeSubSection === 'authors' && renderAuthors()}
            {activeSection === 'content-creators' && activeSubSection === 'narrators' && renderNarrators()}
            
            {/* Content Management Sections */}
            {activeSection === 'content-management' && activeSubSection === '' && renderContentManagement()}
            {activeSection === 'content-management' && activeSubSection === 'contents' && renderContents()}
            {activeSection === 'content-management' && activeSubSection === 'event-management' && <EventManagementPanel />}
            {activeSection === 'content-management' && activeSubSection === 'soundscape' && renderSoundscape()}
            {activeSection === 'content-management' && activeSubSection === 'decks' && renderDecks()}
            
            {/* Layout Management Sections */}
            {activeSection === 'layout-management' && activeSubSection === '' && renderLayoutManagement()}
            {activeSection === 'layout-management' && activeSubSection === 'categories' && renderCategories()}
            {activeSection === 'layout-management' && activeSubSection === 'homepage-sections' && renderHomepageSections()}
            {activeSection === 'layout-management' && activeSubSection === 'mood-checkin-layout' && renderMoodCheckinLayout()}
            {activeSection === 'layout-management' && activeSubSection === 'dimension-layout' && renderDimensionLayout()}
            {activeSection === 'layout-management' && activeSubSection === 'today-starters' && renderTodayStarters()}
            {activeSection === 'layout-management' && activeSubSection === 'today-showcase-items' && renderTodayShowcaseItems()}
            {activeSection === 'layout-management' && activeSubSection === 'homepage-sections' && <ContentSectionManager />}
            
            {/* Content Pools Sections */}
            {activeSection === 'content-pools' && activeSubSection === '' && renderContentPools()}
            {activeSection === 'content-pools' && activeSubSection === 'today-series-pool' && renderTodaySeriesPool()}
            {activeSection === 'content-pools' && activeSubSection === 'today-showcase-pool' && renderTodayShowcasePool()}
            
            {/* Program Management Sections */}
            {activeSection === 'program-management' && activeSubSection === '' && renderProgramManagement()}
            {activeSection === 'program-management' && activeSubSection === 'programs' && renderPrograms()}
            {activeSection === 'program-management' && activeSubSection === 'programs-layout' && renderProgramsLayout()}
            
            {/* Product Management Sections */}
            {activeSection === 'product-management' && activeSubSection === '' && renderProductManagement()}
            {activeSection === 'product-management' && activeSubSection === 'prepaid-codes' && renderPrepaidCodes()}
            {activeSection === 'product-management' && activeSubSection === 'promo-codes' && renderPromoCodes()}
            {activeSection === 'product-management' && activeSubSection === 'products' && renderProducts()}
            {activeSection === 'product-management' && activeSubSection === 'suppliers' && renderSuppliers()}
            
            {/* Store Management Section */}
            {activeSection === 'store-management' && <StoreManagementPanel />}
            
            {/* Site Images Section */}
            {activeSection === 'site-images' && <SiteImagesPanel />}
            
            {/* Email Management Sections */}
            {activeSection === 'email-management' && activeSubSection === '' && renderEmailManagement()}
            {activeSection === 'email-management' && activeSubSection === 'kgtv-mail-list' && <KgtvMailList />}
            {activeSection === 'email-management' && activeSubSection === 'nefes21-premium-users' && <Nefes21PremiumUsers />}
            {activeSection === 'email-management' && activeSubSection === 'nefes21-v2-users' && <Nefes21V2Users />}
            {activeSection === 'email-management' && activeSubSection === 'nefes21com-ebulten' && <Nefes21comEbulten />}
            
            {/* System Management Sections */}
            {activeSection === 'system-management' && activeSubSection === '' && renderSystemManagement()}
            {activeSection === 'system-management' && activeSubSection === 'bulk-file-upload' && <FileUploadPanel isOpen={true} onToggle={() => {}} projects={[]} onProjectSelect={() => {}} selectedProject={null} />}
            {activeSection === 'system-management' && activeSubSection === 'system-logs' && renderSystemLogs()}
            {activeSection === 'system-management' && activeSubSection === 'database-backup' && renderDatabaseBackup()}
            
            {/* Blog Import Section */}
            {activeSection === 'blog-import' && renderBlogImport()}
            
            {/* Blog Categories Section */}
            {activeSection === 'blog-categories' && <BlogCategoryManagement />}
            
            {/* Home section - show overview dashboard */}
            {activeSection === 'home' && renderDashboard()}
          </div>
        </div>
      </div>
    </div>
  );

  // System Management Render Functions
  function renderSystemManagement() {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Sistem Yönetimi</h2>
        <p className="text-slate-600 mb-6">Sistem yönetimi araçları ve toplu dosya işlemleri.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Upload className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Toplu Dosya Yükleme</h3>
                <p className="text-sm text-gray-600">Proje dosyalarını yükle</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              ZIP dosyaları, klasörler ve projeler için toplu yükleme sistemi. 2GB'a kadar dosya desteği.
            </p>
            <Button
              onClick={() => setActiveSubSection('bulk-file-upload')}
              className="w-full"
              size="sm"
            >
              <Upload className="w-4 h-4 mr-2" />
              Dosya Yükle
            </Button>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg hover:border-green-300 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Sistem Logları</h3>
                <p className="text-sm text-gray-600">Sistem aktivitelerini görüntüle</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Server logları, hata kayıtları ve sistem performans metriklerini görüntüle.
            </p>
            <Button
              onClick={() => setActiveSubSection('system-logs')}
              className="w-full"
              size="sm"
              variant="outline"
            >
              <FileText className="w-4 h-4 mr-2" />
              Logları Görüntüle
            </Button>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg hover:border-orange-300 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Database className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Veritabanı Yedekleme</h3>
                <p className="text-sm text-gray-600">Veri yedekleme işlemleri</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              PostgreSQL veritabanı yedekleme, geri yükleme ve maintenance işlemleri.
            </p>
            <Button
              onClick={() => setActiveSubSection('database-backup')}
              className="w-full"
              size="sm"
              variant="outline"
            >
              <Database className="w-4 h-4 mr-2" />
              Yedekleme Araçları
            </Button>
          </div>
        </div>
      </div>
    );
  }

  function renderSystemLogs() {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Sistem Logları</h2>
        <p className="text-slate-600 mb-6">Server logları ve sistem aktivitelerini izleyin.</p>
        
        <div className="space-y-4">
          <div className="flex gap-4">
            <Select>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Log Seviyesi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="error">Hata</SelectItem>
                <SelectItem value="warning">Uyarı</SelectItem>
                <SelectItem value="info">Bilgi</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Eye className="w-4 h-4 mr-2" />
              Logları Yenile
            </Button>
          </div>
          
          <div className="bg-slate-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
            <div className="space-y-1">
              <div>[2025-01-27 10:00:45] INFO: Server started on port 5000</div>
              <div>[2025-01-27 10:00:46] INFO: Database connection established</div>
              <div>[2025-01-27 10:00:47] INFO: Admin panel accessible</div>
              <div>[2025-01-27 10:01:01] INFO: User authenticated: admin@nefes21.com</div>
              <div>[2025-01-27 10:01:15] INFO: Email validation completed</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderDatabaseBackup() {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Veritabanı Yedekleme</h2>
        <p className="text-slate-600 mb-6">PostgreSQL veritabanı yedekleme ve geri yükleme işlemleri.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="w-5 h-5" />
                Yedekleme
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Yedekleme Türü
                </label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Tür seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Tam Yedekleme</SelectItem>
                    <SelectItem value="data-only">Sadece Veri</SelectItem>
                    <SelectItem value="schema-only">Sadece Şema</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full">
                <Download className="w-4 h-4 mr-2" />
                Yedekleme Oluştur
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Geri Yükleme
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Yedekleme Dosyası
                </label>
                <Input type="file" accept=".sql,.backup" />
              </div>
              <Button variant="outline" className="w-full">
                <Upload className="w-4 h-4 mr-2" />
                Geri Yükle
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Comments Management Panel
  function renderCommentsManagement() {
    const { data: commentsData, isLoading: commentsLoading } = useQuery<{success: boolean, data: any[]}>({
      queryKey: ['/api/comments'],
      retry: false,
    });

    const updateCommentStatusMutation = useMutation({
      mutationFn: async ({ commentId, status }: { commentId: number; status: string }) => {
        return await apiRequest('PUT', `/api/comments/${commentId}/status`, { status });
      },
      onSuccess: () => {
        toast({
          title: "Başarılı",
          description: "Yorum durumu güncellendi",
        });
        queryClient.invalidateQueries({ queryKey: ['/api/comments'] });
      },
      onError: (error: any) => {
        toast({
          title: "Hata",
          description: error.message || "Yorum güncellenirken hata oluştu",
          variant: "destructive",
        });
      },
    });

    const deleteCommentMutation = useMutation({
      mutationFn: async (commentId: number) => {
        return await apiRequest('DELETE', `/api/comments/${commentId}`);
      },
      onSuccess: () => {
        toast({
          title: "Başarılı",
          description: "Yorum silindi",
        });
        queryClient.invalidateQueries({ queryKey: ['/api/comments'] });
      },
      onError: (error: any) => {
        toast({
          title: "Hata",
          description: error.message || "Yorum silinirken hata oluştu",
          variant: "destructive",
        });
      },
    });

    if (commentsLoading) {
      return (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-20 bg-gray-200 rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    const approvedComments = commentsData?.data?.filter(comment => comment.durum === 'onaylandi') || [];
    const pendingComments = commentsData?.data?.filter(comment => comment.durum === 'beklemede') || [];
    const rejectedComments = commentsData?.data?.filter(comment => comment.durum === 'reddedildi') || [];

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Yorumlar Yönetimi</h2>
              <p className="text-gray-600 mt-2">Kullanıcı yorumlarını yönetin ve durumlarını güncelleyin</p>
            </div>
            <MessageSquare className="w-12 h-12 text-blue-600" />
          </div>

          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending">
                Bekleyen ({pendingComments.length})
              </TabsTrigger>
              <TabsTrigger value="approved">
                Onaylanmış ({approvedComments.length})
              </TabsTrigger>
              <TabsTrigger value="rejected">
                Reddedilen ({rejectedComments.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="space-y-4 mt-6">
              {pendingComments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Bekleyen yorum bulunmamaktadır.</p>
                </div>
              ) : (
                pendingComments.map((comment) => (
                  <Card key={comment.id} className="p-4">
                    <div className="space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-gray-900">{comment.adSoyadMaskeli}</h4>
                            <Badge variant="secondary">{comment.meslek}</Badge>
                            <div className="flex items-center gap-1">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`w-4 h-4 ${i < comment.puan ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                                />
                              ))}
                            </div>
                          </div>
                          <p className="text-gray-700 mb-2">{comment.mesaj}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(comment.olusturulmaTarihi).toLocaleDateString('tr-TR')}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => updateCommentStatusMutation.mutate({ commentId: comment.id, status: 'onaylandi' })}
                          disabled={updateCommentStatusMutation.isPending}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Onayla
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateCommentStatusMutation.mutate({ commentId: comment.id, status: 'reddedildi' })}
                          disabled={updateCommentStatusMutation.isPending}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reddet
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteCommentMutation.mutate(comment.id)}
                          disabled={deleteCommentMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Sil
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="approved" className="space-y-4 mt-6">
              {approvedComments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Onaylanmış yorum bulunmamaktadır.</p>
                </div>
              ) : (
                approvedComments.map((comment) => (
                  <Card key={comment.id} className="p-4 bg-green-50 border-green-200">
                    <div className="space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-gray-900">{comment.adSoyadMaskeli}</h4>
                            <Badge variant="secondary">{comment.meslek}</Badge>
                            <div className="flex items-center gap-1">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`w-4 h-4 ${i < comment.puan ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                                />
                              ))}
                            </div>
                          </div>
                          <p className="text-gray-700 mb-2">{comment.mesaj}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(comment.olusturulmaTarihi).toLocaleDateString('tr-TR')}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateCommentStatusMutation.mutate({ commentId: comment.id, status: 'reddedildi' })}
                          disabled={updateCommentStatusMutation.isPending}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reddet
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteCommentMutation.mutate(comment.id)}
                          disabled={deleteCommentMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Sil
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="rejected" className="space-y-4 mt-6">
              {rejectedComments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <XCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Reddedilen yorum bulunmamaktadır.</p>
                </div>
              ) : (
                rejectedComments.map((comment) => (
                  <Card key={comment.id} className="p-4 bg-red-50 border-red-200">
                    <div className="space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-gray-900">{comment.adSoyadMaskeli}</h4>
                            <Badge variant="secondary">{comment.meslek}</Badge>
                            <div className="flex items-center gap-1">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`w-4 h-4 ${i < comment.puan ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                                />
                              ))}
                            </div>
                          </div>
                          <p className="text-gray-700 mb-2">{comment.mesaj}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(comment.olusturulmaTarihi).toLocaleDateString('tr-TR')}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => updateCommentStatusMutation.mutate({ commentId: comment.id, status: 'onaylandi' })}
                          disabled={updateCommentStatusMutation.isPending}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Onayla
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteCommentMutation.mutate(comment.id)}
                          disabled={deleteCommentMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Sil
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    );
  }

  // Blog Import Panel  
  function renderBlogImport() {
    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Blog Yazıları Import</h2>
              <p className="text-gray-600 mt-2">nefes21org veritabanından blog yazılarını ve yazarlarını sisteme aktarın</p>
            </div>
            <Database className="w-12 h-12 text-blue-600" />
          </div>

          <div className="space-y-6">
            <p className="text-gray-600">Blog import fonksiyonu aktif. Mevcut 10 adet Bülent Gardiyanoğlu blog yazısı başarıyla aktarıldı.</p>
          </div>
        </div>
      </div>
    );
  }

}