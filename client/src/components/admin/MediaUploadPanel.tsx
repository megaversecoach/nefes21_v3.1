// NEFES21 Admin Panel - Media Upload Component
import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Upload, 
  Image, 
  Music, 
  Video, 
  FileText, 
  X, 
  Play, 
  Pause,
  Volume2,
  Download,
  Trash2,
  ExternalLink,
  Link as LinkIcon,
  Check,
  AlertCircle,
  Loader2
} from "lucide-react";

interface MediaFile {
  id: number;
  fileName: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  url: string;
}

interface MediaUploadPanelProps {
  onUploadComplete?: (files: MediaFile[]) => void;
  contentType: 'text' | 'audio' | 'video' | 'image' | 'document';
  maxFiles?: number;
}

export default function MediaUploadPanel({ 
  onUploadComplete, 
  contentType, 
  maxFiles = 5 
}: MediaUploadPanelProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<MediaFile[]>([]);
  const [externalUrl, setExternalUrl] = useState('');
  const [uploadType, setUploadType] = useState<'file' | 'url'>('file');
  const [isPlaying, setIsPlaying] = useState<{ [key: string]: boolean }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement }>({});
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Bulk file upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return await apiRequest("POST", "/api/media/bulk-upload", formData);
    },
    onSuccess: (data) => {
      setUploadedFiles(prev => [...prev, ...data.data]);
      setSelectedFiles([]);
      onUploadComplete?.(data.data);
      toast({
        title: "Upload Successful",
        description: `${data.data.length} files uploaded successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Dosya yüklenemedi",
        variant: "destructive",
      });
    }
  });

  // External URL validation mutation
  const validateUrlMutation = useMutation({
    mutationFn: async (url: string) => {
      // Basic URL validation
      if (!url.match(/^https?:\/\/.+/)) {
        throw new Error('Geçerli bir URL girin');
      }
      return { url, type: contentType };
    },
    onSuccess: (data) => {
      setUploadedFiles(prev => [...prev, {
        id: Date.now(),
        fileName: data.url,
        originalName: data.url.split('/').pop() || 'External Link',
        fileSize: 0,
        mimeType: `${contentType}/*`,
        url: data.url
      }]);
      setExternalUrl('');
      toast({
        title: "Başarılı",
        description: "Harici link eklendi",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Hata",
        description: error.message || "Geçersiz URL",
        variant: "destructive",
      });
    }
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const isValidType = file.type.startsWith(contentType + '/') || 
                         (contentType === 'document' && file.type.includes('pdf'));
      const isValidSize = file.size <= 100 * 1024 * 1024; // 100MB limit
      
      if (!isValidType) {
        toast({
          title: "Geçersiz dosya türü",
          description: `Sadece ${contentType} dosyaları yüklenebilir`,
          variant: "destructive",
        });
        return false;
      }
      
      if (!isValidSize) {
        toast({
          title: "Dosya çok büyük",
          description: "Maksimum dosya boyutu 100MB",
          variant: "destructive",
        });
        return false;
      }
      
      return true;
    });

    if (selectedFiles.length + validFiles.length > maxFiles) {
      toast({
        title: "Çok fazla dosya",
        description: `Maksimum ${maxFiles} dosya seçebilirsiniz`,
        variant: "destructive",
      });
      return;
    }

    setSelectedFiles(prev => [...prev, ...validFiles]);
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeUploadedFile = (id: number) => {
    setUploadedFiles(prev => prev.filter(file => file.id !== id));
  };

  const handleUpload = () => {
    if (selectedFiles.length === 0) {
      toast({
        title: "Error",
        description: "Please select files to upload",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    selectedFiles.forEach(file => {
      formData.append('files', file);
    });
    formData.append('uploadType', contentType);
    formData.append('category', '1'); // Default category

    uploadMutation.mutate(formData);
  };

  const handleExternalUrlAdd = () => {
    if (!externalUrl.trim()) return;
    validateUrlMutation.mutate(externalUrl.trim());
  };

  const togglePlay = (fileId: string, url: string) => {
    if (contentType === 'audio') {
      const audio = audioRefs.current[fileId];
      if (audio) {
        if (isPlaying[fileId]) {
          audio.pause();
        } else {
          audio.play();
        }
        setIsPlaying(prev => ({ ...prev, [fileId]: !prev[fileId] }));
      }
    } else if (contentType === 'video') {
      const video = videoRefs.current[fileId];
      if (video) {
        if (isPlaying[fileId]) {
          video.pause();
        } else {
          video.play();
        }
        setIsPlaying(prev => ({ ...prev, [fileId]: !prev[fileId] }));
      }
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (mimeType.startsWith('audio/')) return <Music className="w-4 h-4" />;
    if (mimeType.startsWith('video/')) return <Video className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getAcceptTypes = () => {
    switch (contentType) {
      case 'image': return 'image/*';
      case 'audio': return 'audio/*';
      case 'video': return 'video/*';
      case 'document': return '.pdf,.doc,.docx,.txt';
      default: return '*/*';
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getFileIcon(contentType + '/*')}
          {contentType === 'image' && 'Resim Yükleme'}
          {contentType === 'audio' && 'Ses Dosyası Yükleme'}
          {contentType === 'video' && 'Video Yükleme'}
          {contentType === 'document' && 'Doküman Yükleme'}
        </CardTitle>
        <CardDescription>
          {contentType === 'image' && 'JPG, PNG, WebP formatlarında resim yükleyin'}
          {contentType === 'audio' && 'MP3, WAV formatlarında ses dosyası yükleyin'}
          {contentType === 'video' && 'MP4, MOV formatlarında video yükleyin'}
          {contentType === 'document' && 'PDF, DOC formatlarında doküman yükleyin'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={uploadType} onValueChange={(value) => setUploadType(value as 'file' | 'url')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="file">Dosya Yükle</TabsTrigger>
            <TabsTrigger value="url">Harici Link</TabsTrigger>
          </TabsList>

          <TabsContent value="file" className="space-y-4">
            {/* File Upload Area */}
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-2">
                Dosyaları buraya sürükleyip bırakın veya tıklayarak seçin
              </p>
              <p className="text-sm text-gray-400">
                Maksimum {maxFiles} dosya, her biri 100MB'ye kadar
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={getAcceptTypes()}
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Selected Files Preview */}
            {selectedFiles.length > 0 && (
              <div className="space-y-2">
                <Label>Seçilen Dosyalar ({selectedFiles.length})</Label>
                <div className="grid gap-2">
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {getFileIcon(file.type)}
                        <div>
                          <p className="font-medium">{file.name}</p>
                          <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSelectedFile(index)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <Button 
                  onClick={handleUpload} 
                  disabled={uploadMutation.isPending}
                  className="w-full"
                >
                  {uploadMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Yükleniyor...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      {selectedFiles.length} Dosyayı Yükle
                    </>
                  )}
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="url" className="space-y-4">
            <div className="space-y-2">
              <Label>Harici Link URL</Label>
              <div className="flex gap-2">
                <Input
                  placeholder={
                    contentType === 'video' ? 'https://www.youtube.com/watch?v=...' :
                    contentType === 'audio' ? 'https://soundcloud.com/...' :
                    contentType === 'image' ? 'https://example.com/image.jpg' :
                    'https://example.com/document.pdf'
                  }
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                />
                <Button 
                  onClick={handleExternalUrlAdd}
                  disabled={!externalUrl.trim() || validateUrlMutation.isPending}
                >
                  {validateUrlMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LinkIcon className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Uploaded Files */}
        {uploadedFiles.length > 0 && (
          <div className="mt-6 space-y-2">
            <Label>Yüklenen Dosyalar ({uploadedFiles.length})</Label>
            <div className="grid gap-3">
              {uploadedFiles.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getFileIcon(file.mimeType)}
                    <div className="flex-1">
                      <p className="font-medium">{file.originalName}</p>
                      <p className="text-sm text-gray-500">
                        {file.fileSize > 0 ? formatFileSize(file.fileSize) : 'Harici Link'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Media Preview/Player */}
                    {contentType === 'audio' && (
                      <>
                        <audio
                          ref={(el) => {
                            if (el) audioRefs.current[file.id.toString()] = el;
                          }}
                          src={file.url}
                          onEnded={() => setIsPlaying(prev => ({ ...prev, [file.id]: false }))}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePlay(file.id.toString(), file.url)}
                        >
                          {isPlaying[file.id] ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </Button>
                      </>
                    )}

                    {contentType === 'video' && (
                      <>
                        <video
                          ref={(el) => {
                            if (el) videoRefs.current[file.id.toString()] = el;
                          }}
                          src={file.url}
                          className="hidden"
                          onEnded={() => setIsPlaying(prev => ({ ...prev, [file.id]: false }))}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePlay(file.id.toString(), file.url)}
                        >
                          {isPlaying[file.id] ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </Button>
                      </>
                    )}

                    {contentType === 'image' && (
                      <div className="w-8 h-8 rounded overflow-hidden">
                        <img 
                          src={file.url} 
                          alt={file.originalName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(file.url, '_blank')}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeUploadedFile(file.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary */}
        {uploadedFiles.length > 0 && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 text-green-800">
              <Check className="w-4 h-4" />
              <span className="font-medium">
                {uploadedFiles.length} dosya hazır
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}