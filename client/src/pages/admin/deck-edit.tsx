import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  ArrowLeft,
  Upload,
  Image,
  CheckCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function DeckEditPage() {
  const { id } = useParams<{ id: string }>();
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Form state
  const [deckTitle, setDeckTitle] = useState("");
  const [dailyTag, setDailyTag] = useState("");
  const [cardOrder, setCardOrder] = useState("1");
  const [primaryColor, setPrimaryColor] = useState("#166534");
  const [isActive, setIsActive] = useState(true);
  const [isValid, setIsValid] = useState(true);

  // Fetch deck data
  const { data: deckData, isLoading: deckLoading } = useQuery({
    queryKey: ['/api/decks', id],
    retry: false,
  });

  if (deckLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Deste bilgileri yükleniyor...</p>
        </div>
      </div>
    );
  }

  const deck = deckData?.data?.[0] || { 
    id: parseInt(id || '1'), 
    title: 'Olumlama Kartları',
    card_count: 77,
    description: 'Günlük olumlamalar için özel kartlar'
  };

  const handleSave = () => {
    toast({
      title: "Deste Güncellendi",
      description: "Deste ayarları başarıyla kaydedildi.",
    });
  };

  const handleImageUpload = (imageType: string) => {
    toast({
      title: "Görsel Yükleme",
      description: `${imageType} görseli yükleme işlemi başlatılıyor...`,
    });
  };

  const handleBackClick = () => {
    setLocation('/admin');
  };

  const handleUpdateCard = () => {
    toast({
      title: "Kart Güncelleme",
      description: "Kart bilgileri güncelleniyor...",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
          </div>
          
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{deck.title}</h1>
              <p className="text-slate-600 mt-1">Deste tasarımı ve ayarları</p>
            </div>
            <div className="flex space-x-2">
              <Button 
                variant="outline"
                onClick={handleBackClick}
              >
                Back
              </Button>
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleUpdateCard}
              >
                Update Card
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow-sm border p-8">
          {/* Deck Settings Form */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
                  value={deckTitle || deck.title}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  placeholder="Deste başlığını girin..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Daily Tag
                </label>
                <Input 
                  value={dailyTag || "Günlük Olumlama"}
                  onChange={(e) => setDailyTag(e.target.value)}
                  placeholder="Günlük etiket..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Card Order
                </label>
                <Input 
                  value={cardOrder}
                  onChange={(e) => setCardOrder(e.target.value)}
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
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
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
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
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
                      checked={isValid}
                      onChange={(e) => setIsValid(e.target.checked)}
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
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mb-2"
                      onClick={() => handleImageUpload("Card Front Image")}
                    >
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
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mb-2"
                      onClick={() => handleImageUpload("Card Back Image")}
                    >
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
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mb-2"
                      onClick={() => handleImageUpload("Background Image")}
                    >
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
          <div className="flex justify-end pt-8 border-t mt-8">
            <Button 
              className="bg-green-600 hover:bg-green-700"
              onClick={handleSave}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Deste Ayarlarını Kaydet
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}