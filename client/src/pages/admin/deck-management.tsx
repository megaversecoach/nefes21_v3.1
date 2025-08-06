import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Upload, 
  Plus, 
  Edit3, 
  Trash2, 
  Save, 
  X, 
  Image, 
  FileImage,
  Eye,
  EyeOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface Deck {
  id: number;
  uuid: string;
  title: string;
  description: string;
  cover_image: string;
  card_count: number;
  is_public: boolean;
  tags: string[];
  created_at: string;
}

interface DeckCard {
  id: number;
  deck_id: number;
  card_id: string;
  title: string;
  content: string;
  img?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface EditingCard {
  id?: number;
  title: string;
  content: string;
  img?: string;
  is_active: boolean;
}

export default function DeckManagement() {
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [editingCard, setEditingCard] = useState<EditingCard | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardContent, setNewCardContent] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all decks
  const { data: decks, isLoading: decksLoading } = useQuery({
    queryKey: ['/api/decks'],
    retry: false,
  });

  // Fetch cards for selected deck
  const { data: deckCards, isLoading: cardsLoading } = useQuery({
    queryKey: ['/api/deck-cards', selectedDeck?.id],
    enabled: !!selectedDeck?.id,
    retry: false,
  });

  // Upload deck cover image mutation
  const uploadDeckImageMutation = useMutation({
    mutationFn: async ({ deckId, file }: { deckId: number; file: File }) => {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('type', 'deck-cover');
      
      const response = await apiRequest('POST', `/api/decks/${deckId}/upload-image`, formData);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Deste görseli başarıyla yüklendi!' });
      queryClient.invalidateQueries({ queryKey: ['/api/decks'] });
    },
    onError: () => {
      toast({ title: 'Görsel yüklenirken hata oluştu', variant: 'destructive' });
    }
  });

  // Upload card image mutation
  const uploadCardImageMutation = useMutation({
    mutationFn: async ({ cardId, file }: { cardId: number; file: File }) => {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('type', 'card-image');
      
      const response = await apiRequest('POST', `/api/deck-cards/${cardId}/upload-image`, formData);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Kart görseli başarıyla yüklendi!' });
      queryClient.invalidateQueries({ queryKey: ['/api/deck-cards', selectedDeck?.id] });
    },
    onError: () => {
      toast({ title: 'Görsel yüklenirken hata oluştu', variant: 'destructive' });
    }
  });

  // Create new card mutation
  const createCardMutation = useMutation({
    mutationFn: async (cardData: { deck_id: number; title: string; content: string }) => {
      const response = await apiRequest('POST', '/api/deck-cards', cardData);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Yeni kart başarıyla eklendi!' });
      setNewCardTitle('');
      setNewCardContent('');
      queryClient.invalidateQueries({ queryKey: ['/api/deck-cards', selectedDeck?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/decks'] });
    },
    onError: () => {
      toast({ title: 'Kart eklenirken hata oluştu', variant: 'destructive' });
    }
  });

  // Update card mutation
  const updateCardMutation = useMutation({
    mutationFn: async ({ id, ...cardData }: EditingCard) => {
      const response = await apiRequest('PUT', `/api/deck-cards/${id}`, cardData);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Kart başarıyla güncellendi!' });
      setEditingCard(null);
      queryClient.invalidateQueries({ queryKey: ['/api/deck-cards', selectedDeck?.id] });
    },
    onError: () => {
      toast({ title: 'Kart güncellenirken hata oluştu', variant: 'destructive' });
    }
  });

  // Delete card mutation
  const deleteCardMutation = useMutation({
    mutationFn: async (cardId: number) => {
      const response = await apiRequest('DELETE', `/api/deck-cards/${cardId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Kart başarıyla silindi!' });
      queryClient.invalidateQueries({ queryKey: ['/api/deck-cards', selectedDeck?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/decks'] });
    },
    onError: () => {
      toast({ title: 'Kart silinirken hata oluştu', variant: 'destructive' });
    }
  });

  const handleDeckImageUpload = (deckId: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      uploadDeckImageMutation.mutate({ deckId, file });
    }
  };

  const handleCardImageUpload = (cardId: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      uploadCardImageMutation.mutate({ cardId, file });
    }
  };

  const handleCreateCard = () => {
    if (!selectedDeck || !newCardTitle.trim() || !newCardContent.trim()) {
      toast({ title: 'Lütfen başlık ve içerik alanlarını doldurun', variant: 'destructive' });
      return;
    }

    createCardMutation.mutate({
      deck_id: selectedDeck.id,
      title: newCardTitle.trim(),
      content: newCardContent.trim()
    });
  };

  const handleUpdateCard = () => {
    if (!editingCard || !editingCard.title.trim() || !editingCard.content.trim()) {
      toast({ title: 'Lütfen başlık ve içerik alanlarını doldurun', variant: 'destructive' });
      return;
    }

    updateCardMutation.mutate(editingCard);
  };

  const handleDeleteCard = (cardId: number) => {
    if (confirm('Bu kartı silmek istediğinizden emin misiniz?')) {
      deleteCardMutation.mutate(cardId);
    }
  };

  if (decksLoading) {
    return (
      <div className="min-h-screen bg-black text-white p-8">
        <div className="flex items-center justify-center">
          <div className="text-lg">Desteler yükleniyor...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Deste Yönetimi</h1>
          <Badge variant="outline" className="border-red-600 text-red-600">
            Admin Panel
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Deck List */}
          <div className="lg:col-span-1">
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <FileImage className="w-5 h-5 mr-2" />
                  Desteler ({decks?.data?.length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {decks?.data?.map((deck: Deck) => (
                    <div
                      key={deck.id}
                      onClick={() => setSelectedDeck(deck)}
                      className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                        selectedDeck?.id === deck.id
                          ? 'border-red-600 bg-red-600/10'
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-white">{deck.title}</h3>
                        <Badge variant="secondary" className="text-xs">
                          {deck.card_count} kart
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <label className="cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleDeckImageUpload(deck.id, e)}
                            />
                            <Button size="sm" variant="outline" className="border-gray-600 text-gray-300">
                              <Upload className="w-3 h-3 mr-1" />
                              Görsel
                            </Button>
                          </label>
                        </div>
                        
                        <div className="flex items-center space-x-1">
                          {deck.is_public ? (
                            <Eye className="w-4 h-4 text-green-400" />
                          ) : (
                            <EyeOff className="w-4 h-4 text-gray-400" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Cards Management */}
          <div className="lg:col-span-2">
            {selectedDeck ? (
              <div className="space-y-6">
                {/* Selected Deck Info */}
                <Card className="bg-gray-900 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Edit3 className="w-5 h-5 mr-2" />
                      {selectedDeck.title} - Kart Yönetimi
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-300 mb-4">{selectedDeck.description}</p>
                    
                    {/* Add New Card */}
                    <div className="bg-gray-800 p-4 rounded-lg mb-6">
                      <h4 className="font-semibold text-white mb-3 flex items-center">
                        <Plus className="w-4 h-4 mr-2" />
                        Yeni Kart Ekle
                      </h4>
                      
                      <div className="space-y-3">
                        <Input
                          placeholder="Kart başlığı..."
                          value={newCardTitle}
                          onChange={(e) => setNewCardTitle(e.target.value)}
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                        
                        <Textarea
                          placeholder="Kart içeriği..."
                          value={newCardContent}
                          onChange={(e) => setNewCardContent(e.target.value)}
                          rows={3}
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                        
                        <Button
                          onClick={handleCreateCard}
                          disabled={createCardMutation.isPending}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          {createCardMutation.isPending ? 'Ekleniyor...' : 'Kart Ekle'}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Cards List */}
                <Card className="bg-gray-900 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">
                      Mevcut Kartlar ({deckCards?.data?.length || 0})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {cardsLoading ? (
                      <div className="text-center py-8">
                        <div className="text-gray-400">Kartlar yükleniyor...</div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {deckCards?.data?.map((card: DeckCard) => (
                          <div
                            key={card.id}
                            className="bg-gray-800 p-4 rounded-lg border border-gray-700"
                          >
                            {editingCard?.id === card.id ? (
                              // Edit Mode
                              <div className="space-y-3">
                                <Input
                                  value={editingCard.title}
                                  onChange={(e) => setEditingCard({
                                    ...editingCard,
                                    title: e.target.value
                                  })}
                                  className="bg-gray-700 border-gray-600 text-white"
                                />
                                
                                <Textarea
                                  value={editingCard.content}
                                  onChange={(e) => setEditingCard({
                                    ...editingCard,
                                    content: e.target.value
                                  })}
                                  rows={3}
                                  className="bg-gray-700 border-gray-600 text-white"
                                />
                                
                                <div className="flex items-center space-x-2">
                                  <Button
                                    onClick={handleUpdateCard}
                                    disabled={updateCardMutation.isPending}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    <Save className="w-4 h-4 mr-1" />
                                    {updateCardMutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
                                  </Button>
                                  
                                  <Button
                                    onClick={() => setEditingCard(null)}
                                    size="sm"
                                    variant="outline"
                                    className="border-gray-600 text-gray-300"
                                  >
                                    <X className="w-4 h-4 mr-1" />
                                    İptal
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              // View Mode
                              <div>
                                <div className="flex items-start justify-between mb-2">
                                  <h4 className="font-semibold text-white">{card.title}</h4>
                                  <div className="flex items-center space-x-2">
                                    <Badge
                                      variant={card.is_active ? "default" : "secondary"}
                                      className={card.is_active ? "bg-green-600" : "bg-gray-600"}
                                    >
                                      {card.is_active ? 'Aktif' : 'Pasif'}
                                    </Badge>
                                  </div>
                                </div>
                                
                                <p className="text-gray-300 mb-3 text-sm">
                                  {card.content}
                                </p>
                                
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <label className="cursor-pointer">
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleCardImageUpload(card.id, e)}
                                      />
                                      <Button size="sm" variant="outline" className="border-gray-600 text-gray-300">
                                        <Image className="w-3 h-3 mr-1" />
                                        Görsel
                                      </Button>
                                    </label>
                                    
                                    <Button
                                      onClick={() => setEditingCard({
                                        id: card.id,
                                        title: card.title,
                                        content: card.content,
                                        img: card.img,
                                        is_active: card.is_active
                                      })}
                                      size="sm"
                                      variant="outline"
                                      className="border-gray-600 text-gray-300"
                                    >
                                      <Edit3 className="w-3 h-3 mr-1" />
                                      Düzenle
                                    </Button>
                                  </div>
                                  
                                  <Button
                                    onClick={() => handleDeleteCard(card.id)}
                                    size="sm"
                                    variant="outline"
                                    className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                                  >
                                    <Trash2 className="w-3 h-3 mr-1" />
                                    Sil
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                        
                        {(!deckCards?.data || deckCards.data.length === 0) && (
                          <div className="text-center py-8">
                            <div className="text-gray-400 mb-4">Bu destede henüz kart bulunmuyor</div>
                            <p className="text-sm text-gray-500">Yukarıdaki formu kullanarak yeni kart ekleyebilirsiniz</p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="bg-gray-900 border-gray-700">
                <CardContent className="flex items-center justify-center py-20">
                  <div className="text-center">
                    <FileImage className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">Deste Seçin</h3>
                    <p className="text-gray-400">
                      Kartlarını yönetmek için sol taraftan bir deste seçin
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}