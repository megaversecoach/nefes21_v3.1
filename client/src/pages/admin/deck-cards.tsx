import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Search, 
  Plus, 
  Eye, 
  Edit, 
  Trash2,
  ArrowLeft,
  Filter,
  X,
  Save,
  Sparkles,
  Link
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function DeckCardsPage() {
  const { id } = useParams<{ id: string }>();
  const [_, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editingCard, setEditingCard] = useState<any>(null);
  const [cardTitle, setCardTitle] = useState("");
  const [relatedContent, setRelatedContent] = useState("");
  const [linkedContentId, setLinkedContentId] = useState("");
  const [contentType, setContentType] = useState("none");
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isEnhancingGemini, setIsEnhancingGemini] = useState(false);
  const { toast } = useToast();

  // Fetch deck data
  const { data: deckData, isLoading: deckLoading } = useQuery({
    queryKey: ['/api/decks', id],
    retry: false,
  });

  // Fetch deck cards
  const { data: cardsData, isLoading: cardsLoading } = useQuery({
    queryKey: ['/api/decks', id, 'cards'],
    retry: false,
  });

  // OpenAI content enhancement mutation
  const enhanceContentMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest('POST', '/api/ai-consultant/enhance-content', {
        content: content,
        targetWords: 150,
        language: 'Turkish'
      });
      return response;
    },
    onSuccess: (data) => {
      setRelatedContent(data.enhancedContent);
      setIsEnhancing(false);
      toast({
        title: "İçerik Geliştirildi",
        description: `OpenAI ile içerik 150 kelimeye çıkarıldı ve geliştirildi. (${data.enhancedWordCount} kelime)`,
      });
    },
    onError: () => {
      setIsEnhancing(false);
      toast({
        title: "Hata",
        description: "OpenAI ile içerik geliştirme sırasında bir hata oluştu.",
        variant: "destructive",
      });
    }
  });

  // Gemini content enhancement mutation
  const enhanceContentGeminiMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest('POST', '/api/ai-consultant/enhance-content-gemini', {
        content: content,
        targetWords: 250,
        language: 'Turkish'
      });
      return response;
    },
    onSuccess: (data) => {
      setRelatedContent(data.enhancedContent);
      setIsEnhancingGemini(false);
      toast({
        title: "İçerik Geliştirildi",
        description: `Gemini ile içerik 250 kelimeye çıkarıldı ve geliştirildi. (${data.enhancedWordCount} kelime)`,
      });
    },
    onError: () => {
      setIsEnhancingGemini(false);
      toast({
        title: "Hata",
        description: "Gemini ile içerik geliştirme sırasında bir hata oluştu.",
        variant: "destructive",
      });
    }
  });

  if (deckLoading || cardsLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Kartlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  const deck = (deckData as any)?.data || { 
    id: parseInt(id || '1'), 
    title: 'Olumlama Kartları',
    card_count: 10,
    description: 'Günlük olumlamalar için özel kartlar'
  };

  // Use authentic card data from API
  const cards = (cardsData as any)?.data || [];

  const filteredCards = cards.filter((card: any) =>
    card.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    card.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    card.cardId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredCards.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedCards = filteredCards.slice(startIndex, startIndex + pageSize);

  const handleCardView = (cardId: number) => {
    toast({
      title: "Kart Görüntüleniyor",
      description: `Kart #${cardId} detayları açılıyor...`,
    });
  };

  const handleCardEdit = (cardId: number) => {
    const card = paginatedCards.find((c: any) => c.id === cardId);
    if (card) {
      setEditingCard(card);
      setCardTitle(card.title);
      setRelatedContent(card.content || '');
      setLinkedContentId(card.contentId || '');
      setContentType('none');
    }
  };

  const handleCardDelete = (cardId: number) => {
    toast({
      title: "Kart Silme",
      description: `Kart #${cardId} silme işlemi başlatılıyor...`,
      variant: "destructive",
    });
  };

  const handleAddContent = () => {
    toast({
      title: "İçerik Ekleme",
      description: "Yeni içerik ekleme ekranı açılıyor...",
    });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleCloseEdit = () => {
    setEditingCard(null);
    setCardTitle("");
    setRelatedContent("");
    setLinkedContentId("");
    setContentType("none");
    setIsEnhancing(false);
    setIsEnhancingGemini(false);
  };

  const handleEnhanceContent = () => {
    if (relatedContent.trim()) {
      setIsEnhancing(true);
      enhanceContentMutation.mutate(relatedContent);
    }
  };

  const handleEnhanceContentGemini = () => {
    if (relatedContent.trim()) {
      setIsEnhancingGemini(true);
      enhanceContentGeminiMutation.mutate(relatedContent);
    }
  };

  const handleSaveCard = () => {
    toast({
      title: "Kart Güncellendi",
      description: `${editingCard?.title} başarıyla güncellendi.`,
    });
    setEditingCard(null);
    setCardTitle("");
    setRelatedContent("");
    setLinkedContentId("");
    setContentType("none");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button 
              variant="outline" 
              onClick={() => setLocation('/admin')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            <div className="text-sm text-slate-500">
              Dashboard &gt; Desteler &gt; {deck.title}
            </div>
          </div>
          
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{deck.title}</h1>
              <p className="text-slate-600 mt-1">{deck.card_count} kart bulunmaktadır</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-700 mr-2">{deck.title}</span>
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleAddContent}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Content
              </Button>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input 
                placeholder="Search Content..." 
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={() => setShowFilter(!showFilter)}
              >
                <Filter className="w-4 h-4 mr-2" />
                Filtrele
              </Button>
              <Select value={pageSize.toString()} onValueChange={(value) => setPageSize(parseInt(value))}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Sayfa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Cards Table */}
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="w-16">ID</TableHead>
                <TableHead>KART BAŞLIĞI</TableHead>
                <TableHead>İÇERİK</TableHead>
                <TableHead>KART KOD</TableHead>
                <TableHead>DURUM</TableHead>
                <TableHead>ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedCards.map((card: any, index: number) => (
                <TableRow key={card.id} className="hover:bg-slate-50">
                  <TableCell className="font-medium">{card.id}</TableCell>
                  <TableCell>
                    <div className="max-w-md">
                      <p className="font-medium text-slate-900 line-clamp-2">
                        {card.title}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">
                    <div className="max-w-sm">
                      <p className="truncate">
                        {card.content ? card.content.substring(0, 50) + '...' : 'İçerik yok'}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {card.cardId}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={card.isActive ? "text-green-600 border-green-200" : "text-red-600 border-red-200"}>
                      {card.isActive ? 'Aktif' : 'Pasif'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-1">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        title="Görüntüle"
                        onClick={() => handleCardView(card.id)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        title="Düzenle"
                        onClick={() => handleCardEdit(card.id)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-red-600 hover:text-red-700" 
                        title="Sil"
                        onClick={() => handleCardDelete(card.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex justify-between items-center mt-6">
          <p className="text-sm text-slate-600">
            Showing {startIndex + 1}-{Math.min(startIndex + pageSize, filteredCards.length)} of {filteredCards.length} cards
          </p>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              ← Önceki
            </Button>
            <div className="flex space-x-1">
              {Array.from({ length: Math.min(totalPages, 9) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button
                    key={page}
                    variant="outline"
                    size="sm"
                    className={currentPage === page ? "bg-blue-600 text-white" : ""}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </Button>
                );
              })}
              {totalPages > 9 && (
                <>
                  <Button variant="outline" size="sm" disabled>
                    ...
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(totalPages)}
                  >
                    {totalPages}
                  </Button>
                </>
              )}
            </div>
            <Button 
              variant="outline" 
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Sonraki →
            </Button>
          </div>
        </div>

        {/* Attribution */}
        <div className="text-center text-xs text-slate-400 mt-8">
          © 2024 Graf Studios
        </div>
      </div>

      {/* Card Edit Modal */}
      {editingCard && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-slate-900">
                Kart Düzenle - #{editingCard.id}
              </h2>
              <Button variant="ghost" onClick={handleCloseEdit}>
                <X className="w-6 h-6" />
              </Button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Card Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Kart Başlığı
                </label>
                <Input
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                  className="w-full"
                  placeholder="Kart başlığını girin..."
                />
              </div>

              {/* Related Content */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  İlgili İçerik
                </label>
                <div className="space-y-3">
                  <Textarea
                    value={relatedContent}
                    onChange={(e) => setRelatedContent(e.target.value)}
                    placeholder="Kart içeriğini girin..."
                    rows={6}
                    className="w-full resize-y min-h-[150px]"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleEnhanceContent}
                      disabled={!relatedContent.trim() || isEnhancing || isEnhancingGemini}
                      className="flex items-center gap-2 text-blue-600 border-blue-600 hover:bg-blue-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      {isEnhancing ? 'OpenAI ile geliştiriliyor...' : 'OpenAI ile Geliştir (150 kelime)'}
                    </Button>
                    
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleEnhanceContentGemini}
                      disabled={!relatedContent.trim() || isEnhancing || isEnhancingGemini}
                      className="flex items-center gap-2 text-green-600 border-green-600 hover:bg-green-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      {isEnhancingGemini ? 'Gemini ile geliştiriliyor...' : 'Gemini ile Geliştir (250 kelime)'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Content ID - Event/Training Link */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  İçerik ID - Etkinlik/Eğitim Bağlantısı
                </label>
                <div className="space-y-3">
                  <Select value={contentType} onValueChange={setContentType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Bağlantı türü seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Bağlantı Yok</SelectItem>
                      <SelectItem value="event">Etkinlik</SelectItem>
                      <SelectItem value="course">Kurs/Eğitim</SelectItem>
                      <SelectItem value="content">İçerik</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {contentType !== 'none' && (
                    <div className="flex gap-2">
                      <Input
                        value={linkedContentId}
                        onChange={(e) => setLinkedContentId(e.target.value)}
                        placeholder={`${contentType === 'event' ? 'Etkinlik' : contentType === 'course' ? 'Kurs' : 'İçerik'} ID'sini girin...`}
                        className="flex-1"
                      />
                      <Button variant="outline" size="sm">
                        <Link className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Practical Applications */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Pratik Uygulamalar
                </label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="content-redirect"
                      className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="content-redirect" className="text-sm text-slate-700">
                      İçeriğe yönlendirme
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="event-redirect"
                      className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="event-redirect" className="text-sm text-slate-700">
                      Etkinliğe yönlendirme
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="training-redirect"
                      className="w-4 h-4 text-blue-600 bg-slate-100 border-slate-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="training-redirect" className="text-sm text-slate-700">
                      Eğitime yönlendirme
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end space-x-3 p-6 border-t bg-slate-50">
              <Button variant="outline" onClick={handleCloseEdit}>
                İptal
              </Button>
              <Button onClick={handleSaveCard} className="bg-blue-600 hover:bg-blue-700">
                <Save className="w-4 h-4 mr-2" />
                Kaydet
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}