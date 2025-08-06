import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Music, Image, Folder, FileText, X } from 'lucide-react';

interface FolderPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  files: File[];
  folderName?: string;
  onConfirm?: (files: File[]) => void;
}

export function FolderPreview({ isOpen, onClose, files, folderName, onConfirm }: FolderPreviewProps) {
  console.log('🔍 FolderPreview rendered:', { isOpen, filesLength: files.length, hasOnConfirm: !!onConfirm });
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileType = (file: File): 'audio' | 'image' | 'folder' | 'other' => {
    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg'].includes(ext)) return 'audio';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) return 'image';
    if (file.type.startsWith('audio/')) return 'audio';
    if (file.type.startsWith('image/')) return 'image';
    return 'other';
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'audio':
        return <Music className="w-5 h-5 text-blue-500" />;
      case 'image':
        return <Image className="w-5 h-5 text-green-500" />;
      case 'folder':
        return <Folder className="w-5 h-5 text-yellow-500" />;
      default:
        return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  const audioFiles = files.filter(f => getFileType(f) === 'audio');
  const imageFiles = files.filter(f => getFileType(f) === 'image');
  const otherFiles = files.filter(f => getFileType(f) === 'other');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] bg-gray-800 border-gray-700 text-white flex flex-col">
        <DialogHeader className="pb-4 border-b border-gray-600">
          <DialogTitle className="text-xl flex items-center gap-2 text-white">
            <Folder className="w-6 h-6 text-yellow-500" />
            {folderName || 'Klasör İçeriği'}
          </DialogTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>
        
        <div className="flex-1 mt-4 overflow-y-auto">
          <div className="bg-gray-700 p-4 rounded-lg mb-4">
            <div className="text-sm text-gray-300 mb-3">📊 İçerik Özeti</div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-gray-600 p-3 rounded-lg">
                <Music className="w-6 h-6 text-blue-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-blue-400">{audioFiles.length}</div>
                <div className="text-xs text-gray-400">Ses Dosyası</div>
              </div>
              <div className="bg-gray-600 p-3 rounded-lg">
                <Image className="w-6 h-6 text-green-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-green-400">{imageFiles.length}</div>
                <div className="text-xs text-gray-400">Görsel</div>
              </div>
              <div className="bg-gray-600 p-3 rounded-lg">
                <FileText className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-gray-300">{otherFiles.length}</div>
                <div className="text-xs text-gray-400">Diğer</div>
              </div>
            </div>
          </div>

          {audioFiles.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-200 mb-3 flex items-center gap-2">
                <Music className="w-4 h-4" />
                Ses Dosyaları ({audioFiles.length})
              </h3>
              <div className="space-y-2">
                {audioFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors">
                    <div className="flex items-center gap-3">
                      {getFileIcon(getFileType(file))}
                      <span className="text-sm font-medium text-gray-200">{file.name}</span>
                    </div>
                    <span className="text-xs text-gray-400">{formatFileSize(file.size)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {imageFiles.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-200 mb-3 flex items-center gap-2">
                <Image className="w-4 h-4" />
                Görseller ({imageFiles.length})
              </h3>
              <div className="space-y-2">
                {imageFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors">
                    <div className="flex items-center gap-3">
                      {getFileIcon(getFileType(file))}
                      <span className="text-sm font-medium text-gray-200">{file.name}</span>
                    </div>
                    <span className="text-xs text-gray-400">{formatFileSize(file.size)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {otherFiles.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-200 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Diğer Dosyalar ({otherFiles.length})
              </h3>
              <div className="space-y-2">
                {otherFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors">
                    <div className="flex items-center gap-3">
                      {getFileIcon(getFileType(file))}
                      <span className="text-sm font-medium text-gray-200">{file.name}</span>
                    </div>
                    <span className="text-xs text-gray-400">{formatFileSize(file.size)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {files.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Folder className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Klasör boş</p>
            </div>
          )}
        </div>
        
        {/* Butonlar her zaman görünür */}
        <div className="mt-4 flex justify-end gap-3 pt-4 border-t border-gray-700">
          <Button 
            variant="outline" 
            onClick={onClose} 
            className="text-gray-300 border-gray-600 hover:bg-gray-700"
          >
            İptal
          </Button>
          {files.length > 0 && onConfirm && (
            <Button 
              onClick={() => {
                console.log('📤 FolderPreview - Yükle clicked, files:', files.length);
                onConfirm(files);
                onClose();
              }}
              className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2"
            >
              Dosyaları Yükle ({files.length} dosya)
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}