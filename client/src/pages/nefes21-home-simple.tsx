import { useState } from "react";
import { Link } from "wouter";

export default function Nefes21HomeSimple() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Simple Header */}
      <header className="fixed top-0 w-full z-50 bg-black">
        <nav className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-center py-4">
            {/* Logo */}
            <Link to="/">
              <div className="font-bold tracking-wider">
                <div className="text-base sm:text-xl lg:text-2xl text-red-600">NEFES21</div>
                <div className="text-[9px] sm:text-[11px] lg:text-xs -mt-1 text-white whitespace-nowrap">Kişisel Gelişim TV</div>
              </div>
            </Link>
            
            {/* Navigation */}
            <div className="hidden lg:flex space-x-6">
              <Link to="/courses" className="text-white hover:text-gray-300">Akademi</Link>
              <Link to="/events" className="text-white hover:text-gray-300">Etkinlikler</Link>
              <Link to="/blogs" className="text-white hover:text-gray-300">Blog</Link>
              <Link to="/comments" className="text-white hover:text-gray-300">Yorumlar</Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative h-screen flex items-center">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900 to-blue-900"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-4">
          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Kişisel Gelişim ve Farkındalık Portalı
            </h1>
            <p className="text-xl mb-8 text-gray-300">
              Milyonlarca etkileşimimiz ile 16. yılımızı kutluyoruz. 
              İç dünyarıızı keşfetmenin en derin yolculuğuna hazır mısınız?
            </p>
            <div className="flex space-x-4">
              <Link to="/courses">
                <button className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded text-lg font-semibold">
                  Akademiye Başla
                </button>
              </Link>
              <Link to="/blogs">
                <button className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded text-lg font-semibold">
                  Blog'u Keşfet
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-900">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Öne Çıkan Özellikler</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-red-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                <span className="text-2xl">📚</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Akademi</h3>
              <p className="text-gray-300">Uzman eğitmenler eşliğinde kişisel gelişim yolculuğunuza başlayın</p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-blue-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                <span className="text-2xl">📝</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Blog</h3>
              <p className="text-gray-300">İlham veren makaleler ve derinlemesine analizlerle bilginizi artırın</p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-purple-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                <span className="text-2xl">🎯</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Etkinlikler</h3>
              <p className="text-gray-300">Canlı seminerler ve workshop'larla pratik deneyim kazanın</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}