import { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  User, 
  Phone, 
  MessageCircle, 
  Instagram, 
  Twitter, 
  Youtube, 
  Facebook, 
  Linkedin, 
  Globe,
  X 
} from "lucide-react";

interface AuthorProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  author: {
    id: number;
    fullName: string;
    bio?: string;
    profileImage?: string;
    phone?: string;
    whatsappNumber?: string;
    socialMediaLinks?: {
      instagram?: string;
      twitter?: string;
      youtube?: string;
      facebook?: string;
      linkedin?: string;
      website?: string;
    };
  };
}

export default function AuthorProfileModal({ isOpen, onClose, author }: AuthorProfileModalProps) {
  const handleWhatsAppContact = () => {
    if (author.whatsappNumber) {
      const message = encodeURIComponent(`Merhaba ${author.fullName}, etkinlikleriniz hakkında bilgi almak istiyorum.`);
      window.open(`https://wa.me/${author.whatsappNumber.replace(/\D/g, '')}?text=${message}`, '_blank');
    }
  };

  const handlePhoneCall = () => {
    if (author.phone) {
      window.open(`tel:${author.phone}`, '_self');
    }
  };

  const getSocialIcon = (platform: string) => {
    switch (platform) {
      case 'instagram':
        return <Instagram className="w-5 h-5" />;
      case 'twitter':
        return <Twitter className="w-5 h-5" />;
      case 'youtube':
        return <Youtube className="w-5 h-5" />;
      case 'facebook':
        return <Facebook className="w-5 h-5" />;
      case 'linkedin':
        return <Linkedin className="w-5 h-5" />;
      case 'website':
        return <Globe className="w-5 h-5" />;
      default:
        return <Globe className="w-5 h-5" />;
    }
  };

  const getSocialColor = (platform: string) => {
    switch (platform) {
      case 'instagram':
        return 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600';
      case 'twitter':
        return 'bg-blue-500 hover:bg-blue-600';
      case 'youtube':
        return 'bg-red-500 hover:bg-red-600';
      case 'facebook':
        return 'bg-blue-600 hover:bg-blue-700';
      case 'linkedin':
        return 'bg-blue-700 hover:bg-blue-800';
      case 'website':
        return 'bg-gray-600 hover:bg-gray-700';
      default:
        return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="relative">
          <button
            onClick={onClose}
            className="absolute right-0 top-0 p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <DialogTitle className="text-2xl font-bold text-slate-900 pr-8">
            Yazar Profili
          </DialogTitle>
          <DialogDescription className="text-slate-600">
            {author.fullName} hakkında detaylı bilgiler
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Author Header */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="relative">
              <img
                src={author.profileImage || '/api/placeholder/150/150'}
                alt={author.fullName}
                className="w-32 h-32 rounded-full object-cover border-4 border-blue-100"
              />
              <div className="absolute -bottom-2 -right-2 bg-blue-600 rounded-full p-2">
                <User className="w-4 h-4 text-white" />
              </div>
            </div>
            
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">
                {author.fullName}
              </h2>
              <div className="text-slate-600 mb-4">
                Kişisel Gelişim Uzmanı & Yazar
              </div>
              
              {/* Contact Buttons */}
              <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
                {author.whatsappNumber && (
                  <Button
                    onClick={handleWhatsAppContact}
                    className="bg-green-500 hover:bg-green-600 text-white"
                    size="sm"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    WhatsApp İletişim
                  </Button>
                )}
                
                {author.phone && (
                  <Button
                    onClick={handlePhoneCall}
                    variant="outline"
                    size="sm"
                  >
                    <Phone className="w-4 h-4 mr-2" />
                    Telefon
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Bio Section */}
          {author.bio && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">Hakkında</h3>
              <div 
                className="text-slate-700 leading-relaxed prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: author.bio }}
              />
            </div>
          )}

          {/* Social Media Links */}
          {author.socialMediaLinks && Object.keys(author.socialMediaLinks).length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">Sosyal Medya</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(author.socialMediaLinks).map(([platform, url]) => {
                  if (!url) return null;
                  
                  return (
                    <a
                      key={platform}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center space-x-2 text-white px-4 py-2 rounded-lg transition-all duration-200 ${getSocialColor(platform)}`}
                    >
                      {getSocialIcon(platform)}
                      <span className="text-sm font-medium capitalize">
                        {platform === 'website' ? 'Web Site' : platform}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Contact Information */}
          <div className="bg-blue-50 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold text-slate-900">İletişim Bilgileri</h4>
            {author.whatsappNumber && (
              <div className="flex items-center space-x-2 text-slate-700">
                <MessageCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">WhatsApp: {author.whatsappNumber}</span>
              </div>
            )}
            {author.phone && (
              <div className="flex items-center space-x-2 text-slate-700">
                <Phone className="w-4 h-4 text-blue-500" />
                <span className="text-sm">Telefon: {author.phone}</span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}