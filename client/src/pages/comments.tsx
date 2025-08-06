import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  MessageSquare,
  Star,
  Send,
  Heart,
  X
} from "lucide-react";
import PageNavigation from "@/components/PageNavigation";
import heroImage from '@assets/generated_images/Zen_stream_nature_background_176442c1.png';




interface CommentFormData {
  firstName: string;
  lastName: string;
  profession: string;
  commentText: string;
  rating: number;
}

export default function Comments() {
  const [formData, setFormData] = useState<CommentFormData>({
    firstName: '',
    lastName: '',
    profession: '',
    commentText: '',
    rating: 5
  });
  const [showForm, setShowForm] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Tasavvuf sözleri koleksiyonu
  const sufiQuotes = [
    "Her kalbin sözü ayrı bir hazinedir; dinleyen kulak, bu hazineleri birer birer keşfeder.",
    "Yorum eden değil, yorumlanan daha çoktur; sözler kalplerde farklı manalar bulur.",
    "Tecrübe paylaşan, kendi nurunu çoğaltır; dinleyen de o nurdan nasibini alır.",
    "Güzel söz, kalbi aydınlatan mum gibidir; bir kez yakıldı mı etrafı nurlandırır.",
    "Her hikâye bir kapıdır gerçeğe; o kapıyı aralamak dinleyenin elindedir."
  ];

  // Rastgele tasavvuf sözü seçimi
  const [selectedQuote] = useState(() => {
    return sufiQuotes[Math.floor(Math.random() * sufiQuotes.length)];
  });



  // Submit comment mutation
  const submitCommentMutation = useMutation({
    mutationFn: async (data: CommentFormData) => {
      return await apiRequest("POST", "/api/comments", data);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Teşekkürler!",
        description: data.message || "Yorumunuz alındı ve onay bekliyor.",
      });
      setFormData({ firstName: '', lastName: '', profession: '', commentText: '', rating: 5 });
      setShowForm(false);
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Yorum gönderilirken bir hata oluştu.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName || !formData.profession || !formData.commentText) {
      toast({
        title: "Eksik Bilgiler",
        description: "Lütfen tüm alanları doldurun.",
        variant: "destructive"
      });
      return;
    }
    submitCommentMutation.mutate(formData);
  };





  return (
    <div className="min-h-screen bg-black text-white">
      {/* Page Navigation */}
      <PageNavigation />
      
      {/* Netflix-Style Hero Section */}
      <div className="relative h-[70vh] overflow-hidden">
        <div 
          className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent z-10"
          style={{
            backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.5) 50%, rgba(0,0,0,0.2) 100%)'
          }}
        />
        <img 
          src={heroImage}
          alt="Zen Doğa Akarsı - Yorumlar"
          className="absolute inset-0 w-full h-full object-cover"
        />
        
        {/* Hero Content */}
        <div className="relative z-20 flex items-center h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Yorumlar
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 mb-8 leading-relaxed">
              Platformumuzu deneyimleyen kullanıcılarımızın samimi paylaşımları
            </p>
            
            {/* Tasavvuf Sözü */}
            <div className="mb-8 p-4 bg-black/40 backdrop-blur-sm rounded-lg border-l-4 border-red-600">
              <p className="text-yellow-400 italic text-lg font-medium">
                "{selectedQuote}"
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                onClick={() => setShowForm(true)}
                className="bg-red-600 hover:bg-red-700 font-semibold text-lg px-8 py-3 h-auto"
              >
                <MessageSquare className="w-6 h-6 mr-3" />
                Yorum Yaz
              </Button>
              
              <Button 
                size="lg" 
                variant="outline" 
                onClick={() => {
                  window.location.href = '/';
                  setTimeout(() => {
                    const commentsSection = document.querySelector('.comments-slider-section');
                    commentsSection?.scrollIntoView({ behavior: 'smooth' });
                  }, 500);
                }}
                className="border-2 border-gray-400 text-white hover:bg-white hover:text-black font-semibold text-lg px-8 py-3 h-auto bg-transparent"
              >
                <Heart className="w-6 h-6 mr-3" />
                Ana Sayfada Yorumları Gör
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Comment Form Modal */}
      {showForm && (
        <div id="comment-form-section" className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Yorum Ekle</h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Ad *
                  </label>
                  <Input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-white"
                    placeholder="Adınız"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Soyad *
                  </label>
                  <Input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="bg-gray-800 border-gray-700 text-white"
                    placeholder="Soyadınız"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Meslek *
                </label>
                <Input
                  type="text"
                  value={formData.profession}
                  onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white"
                  placeholder="Mesleğiniz"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Değerlendirme
                </label>
                <div className="flex items-center gap-2 mb-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormData({ ...formData, rating: star })}
                      className={`w-8 h-8 ${
                        star <= formData.rating ? 'text-yellow-400' : 'text-gray-600'
                      } hover:text-yellow-400 transition-colors`}
                    >
                      <Star className="w-full h-full fill-current" />
                    </button>
                  ))}
                  <span className="text-gray-400 ml-2">({formData.rating}/5)</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Yorumunuz *
                </label>
                <Textarea
                  value={formData.commentText}
                  onChange={(e) => setFormData({ ...formData, commentText: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white min-h-32"
                  placeholder="Deneyiminizi bizimle paylaşın..."
                  required
                />
              </div>

              <div className="text-sm text-gray-400 bg-gray-800 p-4 rounded-lg">
                <p className="font-medium mb-2">ℹ️ Bilgilendirme:</p>
                <ul className="space-y-1 text-xs">
                  <li>• Yorumunuz admin onayından sonra yayınlanacaktır</li>
                  <li>• Adınız ve soyadınız "Ad S." şeklinde gizlenerek gösterilecektir</li>
                  <li>• Meslek bilginiz tam olarak görüntülenecektir</li>
                </ul>
              </div>

              <div className="flex gap-4">
                <Button
                  type="submit"
                  disabled={submitCommentMutation.isPending}
                  className="bg-red-600 hover:bg-red-700 flex-1"
                >
                  {submitCommentMutation.isPending ? (
                    <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                  ) : (
                    <Send className="w-4 h-4 mr-2" />
                  )}
                  {submitCommentMutation.isPending ? 'Gönderiliyor...' : 'Gönder'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  İptal
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* Add Comment CTA Section */}
      <div className="bg-gradient-to-r from-red-900/20 to-black py-16">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Siz de deneyiminizi paylaşın
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            Yorumunuz diğer kullanıcılara rehberlik edecek ve platformumuzun gelişimine katkı sağlayacak
          </p>
          <Button 
            size="lg"
            onClick={() => setShowForm(true)}
            className="bg-red-600 hover:bg-red-700 font-semibold text-lg px-8 py-3 h-auto"
          >
            <Heart className="w-6 h-6 mr-3" />
            Yorum Bırak
          </Button>
        </div>
      </div>
    </div>
  );
}