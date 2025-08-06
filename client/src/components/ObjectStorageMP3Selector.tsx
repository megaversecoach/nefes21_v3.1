import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
// ScrollArea bileşeni yoksa temel div kullanacağız
import { Music, Search, FileAudio, Clock, HardDrive } from 'lucide-react';

interface MP3File {
  key: string;
  name: string;
  path: string;
  size: number;
  sizeFormatted: string;
  lastModified: string;
  streamingUrl: string;
}

interface ObjectStorageMP3SelectorProps {
  currentFileUrl?: string;
  onFileSelect: (file: MP3File) => void;
}

export const ObjectStorageMP3Selector: React.FC<ObjectStorageMP3SelectorProps> = ({
  currentFileUrl,
  onFileSelect
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { authToken } = useAuth();

  const { data: mp3Files = [], isLoading, error } = useQuery({
    queryKey: ['/api/object-storage/mp3-files'],
    queryFn: async () => {
      const response = await fetch('/api/object-storage/mp3-files', {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      const result = await response.json();
      return result.success ? result.data : [];
    },
    enabled: isOpen && !!authToken
  });

  const filteredFiles = mp3Files.filter((file: MP3File) =>
    file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    file.path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFileSelect = (file: MP3File) => {
    onFileSelect(file);
    setIsOpen(false);
  };

  const getCurrentFileName = () => {
    if (!currentFileUrl) return 'Dosya seçilmedi';
    
    try {
      const decodedUrl = decodeURIComponent(currentFileUrl);
      const fileName = decodedUrl.split('/').pop();
      return fileName || 'Bilinmeyen dosya';
    } catch {
      return 'Geçersiz dosya URL\'i';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start bg-gray-600 border-gray-500 text-white hover:bg-gray-500 text-xs mt-1"
        >
          <FileAudio className="mr-2 h-3 w-3" />
          {getCurrentFileName()}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[80vh] bg-gray-800 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center">
            <Music className="mr-2 h-5 w-5" />
            Object Storage MP3 Dosyaları
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Dosya adı veya yolu ile ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-gray-700 border-gray-600 text-white"
            />
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-4"></div>
              <p className="text-gray-400">MP3 dosyaları yükleniyor...</p>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-8">
              <p className="text-red-400">Dosyalar yüklenemedi</p>
            </div>
          )}

          {/* Files List */}
          {!isLoading && !error && (
            <div className="h-96 overflow-y-auto">
              <div className="space-y-2">
                {filteredFiles.length === 0 ? (
                  <div className="text-center py-8">
                    <FileAudio className="mx-auto h-12 w-12 text-gray-500 mb-4" />
                    <p className="text-gray-400">
                      {searchTerm ? 'Arama kriterine uygun dosya bulunamadı' : 'Henüz MP3 dosyası yüklenmemiş'}
                    </p>
                  </div>
                ) : (
                  filteredFiles.map((file: MP3File) => (
                    <div
                      key={file.key}
                      className={`bg-gray-700 rounded-lg p-4 hover:bg-gray-600 cursor-pointer transition-colors border ${
                        currentFileUrl === file.streamingUrl 
                          ? 'border-red-500 bg-red-900/20' 
                          : 'border-gray-600'
                      }`}
                      onClick={() => handleFileSelect(file)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Music className="h-4 w-4 text-red-400" />
                            <h4 className="text-white font-medium text-sm truncate">
                              {file.name}
                            </h4>
                            {currentFileUrl === file.streamingUrl && (
                              <span className="bg-red-600 text-white text-xs px-2 py-1 rounded">
                                Seçili
                              </span>
                            )}
                          </div>
                          
                          <p className="text-gray-400 text-xs mb-2 truncate">
                            Yol: {file.path}
                          </p>
                          
                          <div className="flex items-center gap-4 text-xs text-gray-400">
                            <div className="flex items-center gap-1">
                              <HardDrive className="h-3 w-3" />
                              {file.sizeFormatted}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(file.lastModified).toLocaleString('tr-TR')}
                            </div>
                          </div>
                        </div>
                        
                        <Button
                          size="sm"
                          variant={currentFileUrl === file.streamingUrl ? "destructive" : "outline"}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFileSelect(file);
                          }}
                          className="ml-4"
                        >
                          {currentFileUrl === file.streamingUrl ? 'Seçili' : 'Seç'}
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Summary */}
          {!isLoading && !error && filteredFiles.length > 0 && (
            <div className="border-t border-gray-700 pt-4">
              <p className="text-gray-400 text-sm">
                {searchTerm ? `${filteredFiles.length} sonuç bulundu` : `Toplam ${mp3Files.length} MP3 dosyası`}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};