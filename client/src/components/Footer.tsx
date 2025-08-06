import { Link } from 'wouter';
import { LanguageSelector } from '@/components/LanguageSelector';
import { Facebook, Twitter, Instagram, Youtube } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <h3 className="text-white font-semibold mb-4">NEFES21</h3>
            <p className="text-sm text-gray-400">
              Kişisel gelişim ve farkındalık yolculuğunuzda yanınızdayız.
            </p>
            <div className="flex space-x-4 mt-4">
              <Facebook className="w-5 h-5 cursor-pointer hover:text-white transition-colors" />
              <Twitter className="w-5 h-5 cursor-pointer hover:text-white transition-colors" />
              <Instagram className="w-5 h-5 cursor-pointer hover:text-white transition-colors" />
              <Youtube className="w-5 h-5 cursor-pointer hover:text-white transition-colors" />
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Hızlı Bağlantılar</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/courses" className="text-sm hover:text-white transition-colors">
                  Kurslar
                </Link>
              </li>
              <li>
                <Link to="/events" className="text-sm hover:text-white transition-colors">
                  Etkinlikler
                </Link>
              </li>
              <li>
                <Link to="/blogs" className="text-sm hover:text-white transition-colors">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/store" className="text-sm hover:text-white transition-colors">
                  Mağaza
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-white font-semibold mb-4">Destek</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/help" className="text-sm hover:text-white transition-colors">
                  Yardım Merkezi
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-sm hover:text-white transition-colors">
                  İletişim
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-sm hover:text-white transition-colors">
                  Gizlilik Politikası
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-sm hover:text-white transition-colors">
                  Kullanım Koşulları
                </Link>
              </li>
            </ul>
          </div>

          {/* Language & Newsletter */}
          <div>
            <h3 className="text-white font-semibold mb-4">Dil Seçimi</h3>
            <div className="mb-6">
              <LanguageSelector />
            </div>
            
            <h3 className="text-white font-semibold mb-4">Bülten</h3>
            <p className="text-sm text-gray-400 mb-3">
              Yeni içeriklerden haberdar olun.
            </p>
            <div className="flex">
              <input
                type="email"
                placeholder="E-posta adresiniz"
                className="bg-gray-800 border border-gray-700 rounded-l px-3 py-2 text-sm flex-1 focus:outline-none focus:border-gray-600"
              />
              <button className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-r text-sm font-medium transition-colors">
                Abone Ol
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-gray-800 flex flex-col sm:flex-row justify-between items-center">
          <p className="text-sm text-gray-400">
            © 2025 NEFES21. Tüm hakları saklıdır.<br />
            Voipmax Production Ltd.<br />
            Freeport Gazimağusa KKTC
          </p>
          <div className="mt-4 sm:mt-0">
            <LanguageSelector variant="compact" />
          </div>
        </div>
      </div>
    </footer>
  );
}