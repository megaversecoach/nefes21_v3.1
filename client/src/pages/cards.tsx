import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ArrowLeft, Sparkles, RefreshCw, Share2, Heart } from 'lucide-react';
import { Link } from 'wouter';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface Deck {
  id: number;
  uuid: string;
  title: string;
  description: string;
  category_id: number | null;
  author_id: number;
  cover_image: string;
  card_count: number;
  is_public: boolean;
  tags: string[];
  created_at: string;
}

interface DeckLayout {
  id: number;
  deck_id: number;
  card_id: string;
  title: string;
  content: string;
  img?: string;
  is_active: boolean;
  created_by?: number;
  updated_by?: number;
  created_at?: string;
  updated_at?: string;
}

// Deck title to actual image mapping - using nefes21org placeholder cards
const getDeckImagePath = (title: string): string => {
  // All decks use the same placeholder card image from nefes21org system
  return '/images/decks/placeholder-front.jpg';
};

export default function Cards() {
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [currentCard, setCurrentCard] = useState<DeckLayout | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const { toast } = useToast();

  // Fetch all decks
  const { data: decks, isLoading: decksLoading } = useQuery({
    queryKey: ['/api/decks'],
    retry: false,
  });

  // Draw card mutation
  const drawCardMutation = useMutation({
    mutationFn: async (deckId: number) => {
      setIsDrawing(true);
      setIsFlipped(false);
      const response = await apiRequest('GET', `/api/decks/${deckId}/draw`);
      return response.json();
    },
    onSuccess: (data) => {
      setTimeout(() => {
        setCurrentCard(data.data);
        setIsDrawing(false);
        setTimeout(() => setIsFlipped(true), 300);
      }, 1000);
    },
    onError: (error) => {
      setIsDrawing(false);
      toast({
        title: 'Hata',
        description: 'Kart çekilemedi. Lütfen tekrar deneyin.',
        variant: 'destructive'
      });
    }
  });

  const handleDeckSelect = (deck: Deck) => {
    setSelectedDeck(deck);
    setCurrentCard(null);
    setIsFlipped(false);
  };

  const handleDrawCard = () => {
    if (selectedDeck) {
      drawCardMutation.mutate(selectedDeck.id);
    }
  };

  const handleShare = () => {
    if (currentCard && navigator.share) {
      navigator.share({
        title: currentCard.title,
        text: currentCard.content,
        url: window.location.href
      }).catch(() => {
        // User cancelled share
      });
    } else {
      toast({
        title: 'Paylaşım',
        description: 'Tarayıcınız paylaşım özelliğini desteklemiyor.',
      });
    }
  };

  if (decksLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black">
      {/* Header */}
      <header className="relative z-10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/">
            <Button variant="ghost" className="text-white hover:bg-white/10">
              <ArrowLeft className="w-5 h-5 mr-2" />
              Ana Sayfa
            </Button>
          </Link>
          <div className="flex items-center gap-4">
            <Sparkles className="w-6 h-6 text-yellow-400 animate-pulse" />
            <h1 className="text-2xl font-bold text-white">Günlük Kartınız</h1>
            <Sparkles className="w-6 h-6 text-yellow-400 animate-pulse" />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {!selectedDeck ? (
          // Deck Selection
          <div className="text-center">
            <h2 className="text-4xl font-bold text-white mb-4">
              Bir Deste Seçin
            </h2>
            <p className="text-xl text-gray-300 mb-12">
              Günlük mesajınızı almak için aşağıdaki destelerden birini seçin
            </p>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {decks?.data?.map((deck: Deck) => (
                <motion.div
                  key={deck.id}
                  whileHover={{ scale: 1.05, y: -5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleDeckSelect(deck)}
                  className="cursor-pointer"
                >
                  <div 
                    className="relative h-64 rounded-2xl overflow-hidden shadow-2xl bg-gray-700"
                  >
                    <img 
                      src={getDeckImagePath(deck.title)} 
                      alt={deck.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-br from-black/60 to-black/40" />
                    <div className="absolute inset-0 p-6 flex flex-col justify-between">
                      <div>
                        <h3 className="text-2xl font-bold text-white mb-2">
                          {deck.title}
                        </h3>
                        <p className="text-white/90 line-clamp-3">
                          {deck.description}
                        </p>
                      </div>
                      <div className="text-white/70 text-sm">
                        Kartı çekmek için tıklayın
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        ) : (
          // Card Drawing Area
          <div className="max-w-2xl mx-auto text-center">
            <Button
              onClick={() => {
                setSelectedDeck(null);
                setCurrentCard(null);
                setIsFlipped(false);
              }}
              variant="ghost"
              className="text-white hover:bg-white/10 mb-8"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Deste Seçimine Dön
            </Button>

            <h2 className="text-3xl font-bold text-white mb-2">
              {selectedDeck.title}
            </h2>
            <p className="text-gray-300 mb-12">
              {selectedDeck.description}
            </p>

            {/* Card Display */}
            <div className="relative h-96 mb-8">
              <AnimatePresence mode="wait">
                {currentCard ? (
                  <motion.div
                    key={currentCard.id}
                    initial={{ rotateY: 180, opacity: 0 }}
                    animate={{ 
                      rotateY: isFlipped ? 0 : 180, 
                      opacity: 1 
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    className="absolute inset-0"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div 
                      className="w-full h-full rounded-2xl shadow-2xl p-8 flex flex-col justify-center items-center text-white"
                      style={{ 
                        backgroundColor: selectedDeck.color || '#4A5568',
                        backfaceVisibility: 'hidden'
                      }}
                    >
                      {currentCard.img && (
                        <img 
                          src={currentCard.img} 
                          alt={currentCard.title}
                          className="w-32 h-32 object-cover rounded-full mb-6"
                        />
                      )}
                      <h3 className="text-2xl font-bold mb-4">
                        {currentCard.title}
                      </h3>
                      <p className="text-lg leading-relaxed">
                        {currentCard.content}
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 rounded-2xl border-2 border-dashed border-gray-600 flex items-center justify-center"
                  >
                    <div className="text-gray-400">
                      {isDrawing ? (
                        <div className="flex flex-col items-center">
                          <RefreshCw className="w-16 h-16 animate-spin mb-4" />
                          <p className="text-lg">Kartınız hazırlanıyor...</p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Sparkles className="w-16 h-16 mx-auto mb-4 opacity-50" />
                          <p className="text-lg">
                            Günlük kartınızı çekmek için aşağıdaki butona tıklayın
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center gap-4">
              <Button
                onClick={handleDrawCard}
                disabled={isDrawing || drawCardMutation.isPending}
                size="lg"
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white"
              >
                {isDrawing ? (
                  <>
                    <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                    Çekiliyor...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    {currentCard ? 'Yeni Kart Çek' : 'Kart Çek'}
                  </>
                )}
              </Button>

              {currentCard && (
                <>
                  <Button
                    onClick={handleShare}
                    variant="outline"
                    size="lg"
                    className="border-gray-600 text-gray-300 hover:bg-white/10"
                  >
                    <Share2 className="w-5 h-5 mr-2" />
                    Paylaş
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-gray-600 text-gray-300 hover:bg-white/10"
                  >
                    <Heart className="w-5 h-5 mr-2" />
                    Favorile
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-48 -left-48 w-96 h-96 bg-red-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-48 -right-48 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
      </div>
    </div>
  );
}