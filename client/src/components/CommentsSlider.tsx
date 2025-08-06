import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star, User, Quote, Briefcase, MessageSquare, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface UserComment {
  id: number;
  adSoyadMaskeli: string;
  meslek: string;
  yorum: string;
  rating?: number;
  eklemeTarihi?: string;
  onayTarihi?: string;
}

export default function CommentsSlider() {
  const { data: apiData, isLoading, error } = useQuery<{success: boolean, data: UserComment[]}>({
    queryKey: ['/api/comments'],
  });

  const comments = apiData?.data || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Show 3 comments at a time on desktop, 1 on mobile
  const commentsPerView = 3;
  const totalSlides = Math.max(1, Math.ceil(comments.length / commentsPerView));

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  // Auto-play functionality
  useEffect(() => {
    if (comments.length > commentsPerView) {
      const interval = setInterval(nextSlide, 5000);
      return () => clearInterval(interval);
    }
  }, [comments.length, commentsPerView]);

  const getVisibleComments = () => {
    const start = currentIndex * commentsPerView;
    return comments.slice(start, start + commentsPerView);
  };

  if (isLoading) {
    return (
      <div className="bg-gray-900 py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="text-white text-lg">Yorumlar yükleniyor...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-900 py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="text-red-400 text-lg">Yorumlar yüklenirken bir hata oluştu.</div>
        </div>
      </div>
    );
  }

  if (comments.length === 0) {
    return (
      <div className="bg-gray-900 py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="text-gray-400 text-lg">Henüz onaylanmış yorum bulunmuyor.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 py-12 md:py-20 comments-slider-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12 md:mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6">
            Kullanıcı Yorumları
          </h2>
          <p className="text-lg md:text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
            Platformumuzu kullanan binlerce kişiden gelen samimi yorumlar
          </p>
        </div>

        {/* Comments Slider */}
        <div className="relative">
          {/* Navigation Buttons */}
          {comments.length > commentsPerView && (
            <>
              <button
                onClick={prevSlide}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 bg-red-600 hover:bg-red-700 text-white rounded-full p-3 shadow-lg transition-all duration-300 hover:scale-110"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={nextSlide}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 bg-red-600 hover:bg-red-700 text-white rounded-full p-3 shadow-lg transition-all duration-300 hover:scale-110"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Comments Container */}
          <div className="overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8 mb-12">
              {getVisibleComments().map((comment: UserComment) => (
                <div
                  key={comment.id}
                  className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:bg-gray-800/70 transition-all duration-300 hover:shadow-xl hover:shadow-red-500/10"
                >
                  <div className="flex flex-col items-center text-center space-y-4">
                    {/* User Avatar & Info */}
                    <div className="flex-shrink-0">
                      <div className="w-16 h-16 bg-gradient-to-br from-red-600 to-red-800 rounded-full flex items-center justify-center mb-3">
                        <User className="w-8 h-8 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white mb-1">
                          {comment.adSoyadMaskeli}
                        </h3>
                        <div className="flex items-center justify-center gap-2 text-gray-400 mb-3">
                          <Briefcase className="w-4 h-4" />
                          <span className="text-sm">{comment.meslek}</span>
                        </div>
                        {/* Rating Stars */}
                        {comment.rating && (
                          <div className="flex items-center justify-center gap-1 mb-4">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < comment.rating! 
                                    ? 'text-yellow-400 fill-current' 
                                    : 'text-gray-600'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Comment Content */}
                    <div className="flex-1">
                      <div className="relative">
                        <Quote className="absolute -top-2 -left-2 w-6 h-6 text-red-600 opacity-30" />
                        <blockquote className="text-sm text-gray-300 leading-relaxed italic px-4">
                          {comment.yorum}
                        </blockquote>
                        <Quote className="absolute -bottom-2 -right-2 w-6 h-6 text-red-600 opacity-30 transform rotate-180" />
                      </div>
                      
                      <div className="mt-4 text-xs text-gray-500">
                        <span>
                          {(() => {
                            const dateString = comment.onayTarihi || comment.eklemeTarihi;
                            if (!dateString) return 'Tarih bilinmiyor';
                            
                            const date = new Date(dateString);
                            if (isNaN(date.getTime())) return 'Tarih bilinmiyor';
                            
                            return date.toLocaleDateString('tr-TR', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            });
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Slide Indicators */}
          {comments.length > commentsPerView && (
            <div className="flex justify-center space-x-2 mb-8">
              {Array.from({ length: totalSlides }).map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    index === currentIndex 
                      ? 'bg-red-600 scale-125' 
                      : 'bg-gray-600 hover:bg-gray-500'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Stats Bar */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-4 md:gap-8 bg-gray-800 rounded-full px-4 py-3 md:px-8 md:py-4">
            <div className="text-center">
              <div className="text-xl md:text-2xl font-bold text-white">{comments.length}</div>
              <div className="text-xs md:text-sm text-gray-400">Onaylı Yorum</div>
            </div>
            
            {comments.length > 0 && (
              <>
                <div className="w-px h-6 md:h-8 bg-gray-600"></div>
                <div className="text-center">
                  <div className="text-xl md:text-2xl font-bold text-white">
                    {(comments.reduce((sum: number, c: UserComment) => sum + (c.rating || 5), 0) / comments.length).toFixed(1)}
                  </div>
                  <div className="text-xs md:text-sm text-gray-400">Ortalama Puan</div>
                </div>
                
                <div className="w-px h-6 md:h-8 bg-gray-600"></div>
                <div className="text-center">
                  <div className="text-xl md:text-2xl font-bold text-white">%98</div>
                  <div className="text-xs md:text-sm text-gray-400">Memnuniyet</div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* CTA Button */}
        <div className="text-center">
          <Button 
            className="bg-red-600 hover:bg-red-700 font-semibold text-base md:text-lg px-6 md:px-8 py-2 md:py-3 h-auto"
            onClick={() => {
              window.location.href = '/comments';
            }}
          >
            <MessageSquare className="w-4 h-4 md:w-5 md:h-5 mr-2" />
            Tüm Yorumları Gör
          </Button>
        </div>
      </div>
    </div>
  );
}