import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Home, Clock, User, Eye, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FontSizeControls } from '@/components/FontSizeControls';

interface BlogPost {
  id: number;
  title: string;
  content: string;
  excerpt: string;
  author: string;
  category: string;
  subcategory: string;
  readTime: string;
  publishDate: string;
  views: number;
  likes: number;
  coverImage: string;
  featured: boolean;
}

export default function BlogDetail() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  // Check if user is logged in
  const isLoggedIn = !!localStorage.getItem('authToken');

  // Blog yazısını getir
  const { data: blogResponse, isLoading } = useQuery({
    queryKey: ['/api/blogs', id],
    queryFn: async () => {
      const response = await fetch(`/api/blogs/${id}`);
      if (!response.ok) throw new Error('Blog yazısı yüklenemedi');
      return response.json();
    }
  });

  // Benzer yazıları getir
  const { data: similarBlogsResponse } = useQuery({
    queryKey: ['/api/blogs', 'similar', blogResponse?.data?.category],
    queryFn: async () => {
      if (!blogResponse?.data?.category) return { data: [] };
      const response = await fetch(`/api/blogs?category=${blogResponse.data.category}`);
      if (!response.ok) return { data: [] };
      return response.json();
    },
    enabled: !!blogResponse?.data?.category
  });

  const blog = blogResponse?.data;
  const similarBlogs = similarBlogsResponse?.data?.filter((b: BlogPost) => b.id !== blog?.id).slice(0, 4) || [];

  // Check if current blog is favorited
  const { data: favoriteStatus } = useQuery({
    queryKey: ['favorite-status', 'blog', blog?.id],
    queryFn: async () => {
      if (!blog?.id || !isLoggedIn) return { isFavorited: false };
      
      const response = await fetch(`/api/favorites/check/blog/${blog.id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });
      
      if (!response.ok) return { isFavorited: false };
      const result = await response.json();
      return result.data;
    },
    enabled: !!blog?.id && isLoggedIn
  });

  // Add to favorites mutation
  const addToFavoritesMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/favorites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          contentType: 'blog',
          contentId: blog?.id
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Favorilere eklenemedi');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-status', 'blog', blog?.id] });
    }
  });

  // Remove from favorites mutation
  const removeFromFavoritesMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/favorites/blog/${blog?.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Favorilerden çıkarılamadı');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-status', 'blog', blog?.id] });
    }
  });

  const handleToggleFavorite = () => {
    if (!isLoggedIn) {
      alert('Favorilere eklemek için giriş yapmanız gerekiyor.');
      return;
    }
    
    if (favoriteStatus?.isFavorited) {
      removeFromFavoritesMutation.mutate();
    } else {
      addToFavoritesMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-800 rounded w-1/4"></div>
            <div className="h-64 bg-gray-800 rounded"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-800 rounded"></div>
              <div className="h-4 bg-gray-800 rounded w-3/4"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Blog yazısı bulunamadı</h1>
          <Button onClick={() => navigate('/blogs')} className="bg-red-600 hover:bg-red-700 text-white">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Blog Sayfasına Dön
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Navigation Header */}
      <div className="bg-gray-900 border-b border-gray-800">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Sol taraf - Navigasyon butonları */}
            <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate('/blogs')}
              className="text-white hover:bg-gray-800 hover:text-red-400"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Geri
            </Button>
            <Button
              variant="ghost"
              onClick={() => navigate('/')}
              className="text-white hover:bg-gray-800 hover:text-red-400"
            >
              <Home className="w-4 h-4 mr-2" />
              Ana Sayfa
            </Button>
            </div>
            
            {/* Sağ taraf - Font kontrolü */}
            <div className="flex items-center">
              <FontSizeControls variant="compact" />
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Blog Header */}
        <div className="mb-8">
          <div className="mb-4">
            <Badge variant="secondary" className="bg-red-600 text-white hover:bg-red-700">
              {blog.subcategory}
            </Badge>
          </div>
          
          <div className="flex items-start justify-between mb-6">
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight flex-1 pr-4">
              {blog.title}
            </h1>
            
            {/* Favorite Button */}
            {isLoggedIn && (
              <Button
                onClick={handleToggleFavorite}
                size="lg"
                variant="ghost"
                className={`shrink-0 hover:bg-gray-800 ${
                  favoriteStatus?.isFavorited 
                    ? 'text-red-500 hover:text-red-400' 
                    : 'text-white hover:text-red-300'
                }`}
                title={favoriteStatus?.isFavorited ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                disabled={addToFavoritesMutation.isPending || removeFromFavoritesMutation.isPending}
              >
                <Heart 
                  className={`w-8 h-8 ${favoriteStatus?.isFavorited ? 'fill-current' : ''}`} 
                />
              </Button>
            )}
          </div>
          
          <div className="flex flex-wrap items-center gap-6 text-gray-300 mb-6">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-red-400" />
              <span className="text-white font-medium">{blog.author}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-red-400" />
              <span>{blog.readTime}</span>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-red-400" />
              <span>{blog.views.toLocaleString('tr-TR')} görüntülenme</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-400" />
              <span>{blog.likes} beğeni</span>
            </div>
          </div>
        </div>

        {/* Cover Image */}
        {blog.coverImage ? (
          <div className="mb-8 rounded-lg overflow-hidden shadow-2xl">
            <img
              src={blog.coverImage.startsWith('/') ? blog.coverImage : `/${blog.coverImage}`}
              alt={blog.title}
              className="w-full h-64 md:h-96 object-cover hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                console.log('Image failed to load:', blog.coverImage);
                const target = e.target as HTMLImageElement;
                target.src = '/uploads/images/default-blog.jpg';
              }}
              onLoad={() => {
                console.log('Image loaded successfully:', blog.coverImage);
              }}
            />
          </div>
        ) : (
          <div className="mb-8 rounded-lg overflow-hidden shadow-2xl bg-gradient-to-br from-gray-800 to-gray-900">
            <div className="w-full h-64 md:h-96 flex items-center justify-center">
              <div className="text-center text-gray-400">
                <div className="w-16 h-16 mx-auto mb-4 bg-gray-700 rounded-full flex items-center justify-center">
                  <Eye className="w-8 h-8" />
                </div>
                <p className="text-lg font-medium">Görsel yükleniyor...</p>
              </div>
            </div>
          </div>
        )}

        {/* Blog Content */}
        <div className="max-w-4xl">
          <div 
            className="prose prose-invert prose-lg max-w-none text-gray-100 leading-relaxed"
            style={{
              '--tw-prose-body': '#f3f4f6',
              '--tw-prose-headings': '#ffffff',
              '--tw-prose-lead': '#d1d5db',
              '--tw-prose-links': '#ef4444',
              '--tw-prose-bold': '#ffffff',
              '--tw-prose-counters': '#9ca3af',
              '--tw-prose-bullets': '#6b7280',
              '--tw-prose-hr': '#374151',
              '--tw-prose-quotes': '#d1d5db',
              '--tw-prose-quote-borders': '#ef4444',
              '--tw-prose-captions': '#9ca3af',
              '--tw-prose-code': '#ffffff',
              '--tw-prose-pre-code': '#d1d5db',
              '--tw-prose-pre-bg': '#1f2937',
              '--tw-prose-th-borders': '#374151',
              '--tw-prose-td-borders': '#374151',
            } as any}
            dangerouslySetInnerHTML={{ 
              __html: blog.content.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') 
            }}
          />
        </div>

        {/* Similar Posts Section */}
        {similarBlogs.length > 0 && (
          <div className="mt-16 border-t border-gray-800 pt-12">
            <h2 className="text-3xl font-bold mb-8 text-white">Benzer Yazılar</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarBlogs.map((similarBlog: BlogPost) => (
                <div key={similarBlog.id} className="group cursor-pointer">
                  <Link to={`/blog/${similarBlog.id}`}>
                    <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-800 hover:border-red-600 transition-all duration-300 group-hover:scale-105">
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={similarBlog.coverImage ? 
                            (similarBlog.coverImage.startsWith('/') ? similarBlog.coverImage : `/${similarBlog.coverImage}`) : 
                            '/uploads/images/default-blog.jpg'}
                          alt={similarBlog.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4">
                        <Badge variant="secondary" className="bg-red-600 text-white text-xs mb-2">
                          {similarBlog.subcategory}
                        </Badge>
                        <h3 className="font-semibold text-white line-clamp-2 group-hover:text-red-400 transition-colors">
                          {similarBlog.title}
                        </h3>
                        <p className="text-gray-400 text-sm mt-2 line-clamp-2">
                          {similarBlog.excerpt}
                        </p>
                        <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
                          <span className="text-white">{similarBlog.author}</span>
                          <span>{similarBlog.readTime}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => navigate('/blogs')}
              className="bg-gray-800 hover:bg-gray-700 text-white border border-gray-600"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Blog Sayfasına Dön
            </Button>
            <Button
              onClick={() => navigate('/')}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Home className="w-4 h-4 mr-2" />
              Ana Sayfa
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}