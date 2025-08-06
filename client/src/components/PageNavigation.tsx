import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft } from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";

export default function PageNavigation() {
  const [location] = useLocation();
  const { selectedLanguage } = useLanguage();

  const handleGoBack = () => {
    window.history.back();
  };

  return (
    <div className="bg-black/50 backdrop-blur-sm border-b border-gray-800">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
          {/* Ana Sayfaya Dön Butonu */}
          <Link to="/">
            <Button
              variant="outline"
              size="sm"
              className="border-gray-600 text-gray-300 hover:border-red-500 hover:text-red-400 hover:bg-red-950/20"
            >
              <Home className="w-4 h-4 mr-2" />
              Ana Sayfa
            </Button>
          </Link>

          {/* Geri Dön Butonu */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleGoBack}
            className="border-gray-600 text-gray-300 hover:border-red-500 hover:text-red-400 hover:bg-red-950/20"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Geri Dön
          </Button>

          {/* Breadcrumb */}
          <div className="text-gray-400 text-sm">
            <span className="text-red-400">NEFES21</span>
            <span className="mx-2">/</span>
            <span className="capitalize">
              {location === '/courses' && 'Kurslar'}
              {location === '/events' && 'Etkinlikler'}
              {location === '/blogs' && 'Blog'}
              {location === '/comments' && 'Yorumlar'}
              {location === '/store' && 'Mağaza'}
              {location === '/media' && 'Podcast Hub'}
              {location === '/ai-consultant' && 'AI Danışman'}
              {location === '/admin/ai-code-assistant' && 'Admin - AI Kodlama'}
              {location === '/dashboard' && 'Kontrol Paneli'}
              {location === '/admin' && 'Admin Paneli'}
              {location === '/author-panel' && 'Yazar Paneli'}
              {location === '/auth' && 'Giriş Yap'}
              {location.startsWith('/courses/') && 'Kurs Detayı'}
              {location.startsWith('/events/') && 'Etkinlik Detayı'}
            </span>
          </div>
          </div>
          
          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">
              {selectedLanguage.flag} {selectedLanguage.nativeName}
            </span>
            <LanguageSelector variant="compact" />
          </div>
        </div>
      </div>
    </div>
  );
}